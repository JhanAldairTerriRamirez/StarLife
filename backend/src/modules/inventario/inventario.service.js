import { prisma } from '../../config/prisma.js';
import { validarCuadre, ventanaDiaPeru } from './inventario.cuadre.js';
import { validarAjusteParque } from './inventario.ajuste.js';

export function validarCantidadBidones(valor) {
    if (typeof valor !== 'number' || !Number.isSafeInteger(valor) || valor <= 0 || valor > 100000) {
        const e = new Error('La cantidad debe ser un entero positivo válido (máximo 100000).');
        e.statusCode = 400;
        throw e;
    }
    return valor;
}

function dtoInventario(r) {
    if (!r) return null;
    return {
        id: r.id_inventario,
        llenos: r.stock_llenos_planta,
        vacios: r.stock_vacios_planta,
        enCustodia: r.stock_clientes_custodia,
        mermas: r.stock_mermas_bajas,
        total: r.total_parque_empresa,
        fechaBalance: r.fecha_balance,
    };
}

export async function consultarInventario() {
    const [actual, rutas, movimientos, cuadres] = await Promise.all([
        prisma.inventario_bidon.findFirst({orderBy:{id_inventario:'desc'}}),
        prisma.hoja_ruta.findMany({
            where:{estado_ruta:{in:['Planificada','En Despacho','Completada']}},
            orderBy:{fecha_creacion:'desc'}, take:15,
            include:{usuario:{select:{nombre_completo:true,telefono:true}},vehiculo:{select:{placa_rodaje:true,marca_modelo:true,capacidad_bidones:true}},parada_ruta:{select:{estado_visita:true,pedido:{select:{codigo_pedido:true}}}}}
        }),
        prisma.movimiento_inventario.findMany({orderBy:{fecha_movimiento:'desc'},take:30}),
        prisma.cuadre_diario_inventario.findMany({orderBy:{fecha_auditoria:'desc'},take:30,include:{usuario:{select:{nombre_completo:true}}}}),
    ]);
    let ajustesParque = [];
    if (prisma.ajuste_parque_bidon) {
        try {
            const lista = await prisma.ajuste_parque_bidon.findMany({
                orderBy: { fecha_ajuste: 'desc' },
                take: 20,
                include: { usuario: { select: { nombre_completo: true } } },
            });
            ajustesParque = lista.map(a => ({
                id: Number(a.id_ajuste),
                tipo: a.tipo_ajuste,
                cantidad: a.cantidad,
                vaciosAntes: a.vacios_antes,
                vaciosDespues: a.vacios_despues,
                parqueAntes: a.parque_antes,
                parqueDespues: a.parque_despues,
                motivo: a.motivo,
                fecha: a.fecha_ajuste,
                responsable: a.usuario?.nombre_completo || 'Administrador',
            }));
        } catch (err) {
            if (err.code !== 'P2021') throw err;
        }
    }
    return {
        inventario: dtoInventario(actual),
        rutas: rutas.map(r=>({id:r.id_hoja_ruta,codigo:r.codigo_ruta,estado:r.estado_ruta,chofer:r.usuario?.nombre_completo || 'Sin chofer',telefono:r.usuario?.telefono || '',placa:r.vehiculo?.placa_rodaje || '—',unidad:r.vehiculo?.marca_modelo || 'Unidad asignada',capacidad:r.vehiculo?.capacidad_bidones || 0,bidonesSalida:r.bidones_cargados_salida,bidonesRetorno:r.bidones_retornados_vacios,pedidos:r.parada_ruta.map(p=>({codigo:p.pedido.codigo_pedido,estado:p.estado_visita}))})),
        movimientos: movimientos.map(m=>({id:m.id_movimiento,tipo:m.tipo_movimiento,cantidad:m.cantidad_bidones,fecha:m.fecha_movimiento,origen:m.origen_ubicacion,destino:m.destino_ubicacion})),
        cuadres: cuadres.map(c=>({id:c.id_cuadre_inv,fecha:c.fecha_auditoria,turno:c.turno_auditoria,totalCalculado:c.conteo_fisico_total,parqueTotal:c.saldo_teorico_esperado,diferencia:c.diferencia_balance,resultado:c.resultado_evaluacion,motivo:c.motivo_descuadre,responsable:c.usuario?.nombre_completo || 'Usuario'})),
        ajustesParque,
    };
}

export async function llenarBidones(cantidad) {
    const n = validarCantidadBidones(cantidad);
    return prisma.$transaction(async tx=>{
        // Actualización condicional atómica: nunca produce vacíos negativos.
        const actual = await tx.inventario_bidon.findFirst({orderBy:{id_inventario:'desc'},select:{id_inventario:true}});
        if (!actual) { const e = new Error('No hay inventario registrado; solicite la carga inicial al administrador.');e.statusCode=409;throw e; }
        const resultado = await tx.inventario_bidon.updateMany({
            where:{id_inventario:actual.id_inventario, stock_vacios_planta:{gte:n}},
            data:{stock_vacios_planta:{decrement:n},stock_llenos_planta:{increment:n},fecha_balance:new Date()}
        });
        if (resultado.count !== 1) {const e = new Error('No existen suficientes bidones vacíos disponibles. Actualice el inventario.');e.statusCode=409;throw e;}
        await tx.movimiento_inventario.create({data:{id_inventario:actual.id_inventario,tipo_movimiento:'Ingreso por Llenado/Producción',cantidad_bidones:n,origen_ubicacion:'Vacíos en planta',destino_ubicacion:'Llenos en planta'}});
        return {cantidad:n};
    });
}


export async function registrarCuadre(idUsuarioAuditor, body) {
    if (!Number.isSafeInteger(idUsuarioAuditor) || idUsuarioAuditor <= 0) {
        const e = new Error('Auditor no autenticado.'); e.statusCode = 401; throw e;
    }
    const datos = validarCuadre(body);
    return prisma.$transaction(async tx => {
        // Serializa cuadres, incluso si son registrados por dos supervisores simultáneamente.
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 18701)::text AS bloqueo`;
        const inventario = await tx.inventario_bidon.findFirst({orderBy:{id_inventario:'desc'}});
        if (!inventario) {
            const e = new Error('No existe inventario inicial para auditar.'); e.statusCode = 409; throw e;
        }
        // Evita que un llenado concurrente cambie el inventario durante la captura del corte.
        await tx.$queryRaw`SELECT id_inventario FROM inventario_bidon WHERE id_inventario = ${inventario.id_inventario} FOR UPDATE`;
        const diferencia = datos.total - inventario.total_parque_empresa;
        if (diferencia !== 0 && (!datos.motivo || datos.observacion.length < 5)) {
            const e = new Error('Todo descuadre requiere motivo y observación de al menos 5 caracteres.'); e.statusCode = 400; throw e;
        }
        const { inicio, fin } = ventanaDiaPeru();
        const previo = await tx.cuadre_diario_inventario.findFirst({
            where:{ turno_auditoria:datos.turno, fecha_auditoria:{gte:inicio,lt:fin} },
            select:{id_cuadre_inv:true}
        });
        if (previo) {
            const e = new Error('Ya existe un cuadre registrado para este turno y día.'); e.statusCode = 409; throw e;
        }
        // El esquema actual almacena únicamente el total, no el desglose por categoría.
        // El conteo NO modifica automáticamente las existencias; descuadres requieren conciliación independiente.
        const razon = diferencia === 0 ? (datos.observacion || null) : `${datos.motivo}: ${datos.observacion}`;
        if (razon && razon.length > 100) {
            const e = new Error('La justificación supera 100 caracteres.'); e.statusCode = 400; throw e;
        }
        const creado = await tx.cuadre_diario_inventario.create({data:{
            id_usuario_auditor:idUsuarioAuditor,
            turno_auditoria:datos.turno,
            conteo_fisico_total:datos.total,
            saldo_teorico_esperado:inventario.total_parque_empresa,
            diferencia_balance:diferencia,
            resultado_evaluacion:diferencia === 0 ? 'Cuadrado Exacto' : (diferencia < 0 ? 'Faltante de Envases' : 'Sobrante no Registrado'),
            motivo_descuadre:razon
        }});
        return {id:creado.id_cuadre_inv,turno:creado.turno_auditoria,totalContado:creado.conteo_fisico_total,
            totalEsperado:creado.saldo_teorico_esperado,diferencia:creado.diferencia_balance,
            resultado:creado.resultado_evaluacion,detallePorCategoriaPersistido:false};
    });
}


// Altas/bajas del parque: solo bidones vacíos físicamente en planta.
// No redistribuir automáticamente categorías, ni regularizar discrepancias mediante esta operación.
export async function ajustarParque(idUsuario, body) {
    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
        const err = new Error('Usuario no autenticado.'); err.statusCode = 401; throw err;
    }
    const { tipo, cantidad, motivo } = validarAjusteParque(body);
    // Fallar cerrado antes de hacer cualquier escritura si no se aprobó la migración.
    const existe = await prisma.$queryRaw`SELECT to_regclass('public.ajuste_parque_bidon') IS NOT NULL AS disponible`;
    if (!existe?.[0]?.disponible) {
        const err = new Error('Auditoría de ajustes aún no habilitada: falta la migración aprobada.');
        err.statusCode = 503; throw err;
    }
    return prisma.$transaction(async tx => {
        const inventario = await tx.inventario_bidon.findFirst({orderBy:{id_inventario:'desc'}});
        if (!inventario) { const err = new Error('No existe inventario inicial.'); err.statusCode = 409; throw err; }
        await tx.$queryRaw`SELECT id_inventario FROM inventario_bidon WHERE id_inventario = ${inventario.id_inventario} FOR UPDATE`;
        // Leer otra vez dentro del candado: el snapshot inicial podría haber cambiado.
        const actual = await tx.inventario_bidon.findUnique({where:{id_inventario:inventario.id_inventario}});
        const delta = tipo === 'Alta' ? cantidad : -cantidad;
        const vaciosNuevo = actual.stock_vacios_planta + delta;
        const totalNuevo = actual.total_parque_empresa + delta;
        if (vaciosNuevo < 0 || totalNuevo < 0 || totalNuevo > 100000000) {
            const err = new Error('No hay bidones vacíos suficientes o el total supera el máximo permitido.');
            err.statusCode = 409; throw err;
        }
        const sumaActual = actual.stock_llenos_planta + actual.stock_vacios_planta + actual.stock_clientes_custodia + actual.stock_mermas_bajas;
        if (sumaActual !== actual.total_parque_empresa) {
            const err = new Error('El inventario presenta un descuadre previo; debe conciliarse antes de ajustar el parque.');
            err.statusCode = 409; throw err;
        }
        // El comprobante es obligatorio y se inserta en la misma transacción que el saldo.
        const registros = await tx.$queryRaw`
            INSERT INTO ajuste_parque_bidon
              (id_inventario, id_usuario_responsable, tipo_ajuste, cantidad,
               vacios_antes, vacios_despues, parque_antes, parque_despues, motivo)
            VALUES (${actual.id_inventario}, ${idUsuario}, ${tipo}, ${cantidad},
                    ${actual.stock_vacios_planta}, ${vaciosNuevo}, ${actual.total_parque_empresa}, ${totalNuevo}, ${motivo})
            RETURNING id_ajuste
        `;
        await tx.inventario_bidon.update({where:{id_inventario:actual.id_inventario},data:{
            stock_vacios_planta:vaciosNuevo,total_parque_empresa:totalNuevo,fecha_balance:new Date()
        }});
        await tx.movimiento_inventario.create({data:{
            id_inventario:actual.id_inventario, tipo_movimiento:tipo === 'Alta' ? 'Compra y Alta de Bidones Nuevos' : 'Baja Definitiva por Merma',
            cantidad_bidones:cantidad,origen_ubicacion:tipo === 'Alta' ? 'Alta autorizada' : 'Vacíos en planta',
            destino_ubicacion:tipo === 'Alta' ? 'Vacíos en planta' : 'Baja autorizada'
        }});
        return {id:Number(registros[0].id_ajuste),tipo,cantidad,motivo,totalAnterior:actual.total_parque_empresa,totalActual:totalNuevo,vaciosActual:vaciosNuevo};
    });
}
