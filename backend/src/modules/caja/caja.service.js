import { prisma } from '../../config/prisma.js';
import { validarApertura, validarGasto, validarLiquidacion, validarCierre, calcularArqueo, centimos, formatoDinero, descomponerDescripcion } from './caja.validation.js';

const TZ = 'America/Lima';
const fmt = (d, opts={}) => new Intl.DateTimeFormat('es-PE', {timeZone:TZ,...opts}).format(d);
const fmtHora = d => fmt(d, {hour:'2-digit',minute:'2-digit',hour12:true});

function errorHTTP(mensaje, codigo = 409) {
    const e = new Error(mensaje); e.statusCode = codigo; return e;
}

// ─── Transformadores ─────────────────────────────────────────────────────────
function transformarTurno(t, gastos = [], rutas = []) {
    if (!t) return null;
    const egresos = gastos.reduce((s, g) => s + centimos(g.monto_gasto), 0);
    const efectivoChoferes = centimos(t.total_efectivo_caja);
    // Teórico = apertura + cobros_choferes - gastos
    const teoricoCtm = centimos(t.monto_apertura) + efectivoChoferes - egresos;
    return {
        id: t.id_caja_turno,
        estado: t.estado_caja === 'Abierta' ? 'ABIERTO' : 'CERRADO',
        turno: t.turno,
        cajero: t.usuario?.nombre_completo || 'Cajero',
        fechaApertura: fmt(t.fecha_apertura),
        horaApertura: fmtHora(t.fecha_apertura),
        montoApertura: Number(t.monto_apertura),
        totalGastos: egresos / 100,
        totalEfectivoChoferes: efectivoChoferes / 100,
        totalDigitalValidado: Number(t.total_digital_validado),
        efectivoTeorico: teoricoCtm / 100,
        montoCierreReal: t.monto_cierre_real != null ? Number(t.monto_cierre_real) : null,
        fechaCierre: t.fecha_cierre ? fmt(t.fecha_cierre) : null,
    };
}
function transformarGasto(g) {
    const { descripcion, comprobante } = descomponerDescripcion(g.descripcion_motivo);
    return {
        id: g.id_gasto, categoriaId: g.categoria_gasto, descripcion, comprobante,
        monto: Number(g.monto_gasto),
        fecha: new Date(g.fecha_registro).toLocaleDateString('es-PE'),
    };
}
function transformarRuta(r) {
    const paradas = r.parada_ruta || [];
    // Suma de cobranza en efectivo únicamente de paradas efectivamente entregadas
    const paradasEntregadas = paradas.filter(
        p => p.estado_visita === 'Visitado y Entregado' || p.estado_visita === 'Entregado'
    );
    const cobranzaElegibleCentimos = paradasEntregadas.reduce(
        (s, p) => s + centimos(p.cobranza_realizada), 0
    );
    const efectivoRendido = centimos(r.total_efectivo_rendido);
    const esLiquidada = r.estado_ruta === 'Liquidada';
    const efectivoCentimos = esLiquidada
        ? efectivoRendido
        : (cobranzaElegibleCentimos > 0 ? cobranzaElegibleCentimos : efectivoRendido);

    const entregados = paradasEntregadas.length;

    const envasesEntregados = r.bidones_cargados_salida || 0;
    const envasesRecogidos = r.bidones_retornados_vacios || 0;
    const envasesPendientes = Math.max(0, envasesEntregados - envasesRecogidos);

    return {
        id: r.id_hoja_ruta,
        id_hoja_ruta: r.id_hoja_ruta,
        codigoRuta: r.codigo_ruta,
        nombre: r.usuario?.nombre_completo || 'Chofer',
        chofer: r.usuario?.nombre_completo || 'Chofer',
        unidad: r.vehiculo ? `${r.vehiculo.placa_rodaje} · ${r.vehiculo.marca_modelo}` : 'Vehículo no asignado',
        ruta: `${r.codigo_ruta} · Turno ${r.turno_despacho}`,
        turno: r.turno_despacho,
        fecha: fmt(new Date(r.fecha_despacho)),
        estado: esLiquidada ? 'LIQUIDADO' : 'EN_RUTA',
        estadoRuta: r.estado_ruta,
        puedeLiquidar: r.estado_ruta === 'Completada',
        liquidado: esLiquidada,
        pedidosTotal: paradas.length,
        pedidosEntregados: entregados,
        envasesEntregados,
        envasesRecogidos,
        envasesPendientes,
        efectivoRecaudado: efectivoCentimos / 100,
    };
}

const turnoInclude = {
    usuario: { select: { id_usuario: true, nombre_completo: true } },
    gasto_operativo: { orderBy: { fecha_registro: 'desc' } },
};
const rutaInclude = {
    usuario: { select: { id_usuario: true, nombre_completo: true } },
    vehiculo: { select: { placa_rodaje: true, marca_modelo: true } },
    parada_ruta: {
        include: {
            pedido: {
                include: {
                    pago: true
                }
            }
        }
    },
};

// ─── Consultas ───────────────────────────────────────────────────────────────
export async function obtenerTurno(idUsuario) {
    const turno = await prisma.caja_turno.findFirst({
        where: { id_usuario_cajero: idUsuario, estado_caja: 'Abierta' },
        orderBy: { fecha_apertura: 'desc' },
        include: turnoInclude,
    });
    return {
        turno: transformarTurno(turno, turno?.gasto_operativo || []),
        gastos: (turno?.gasto_operativo || []).map(transformarGasto),
    };
}

// ─── Apertura de turno ───────────────────────────────────────────────────────
export async function abrirTurno(idUsuario, body) {
    const datos = validarApertura(body);
    const nuevo = await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 1701)::text AS locked`;
        const vigente = await tx.caja_turno.findFirst({
            where: { id_usuario_cajero: idUsuario, estado_caja: 'Abierta' },
        });
        if (vigente) throw errorHTTP('Ya tienes un turno de caja abierto.');
        return tx.caja_turno.create({
            data: {
                id_usuario_cajero: idUsuario,
                turno: datos.turno,
                monto_apertura: formatoDinero(datos.monto),
                estado_caja: 'Abierta',
            },
            include: turnoInclude,
        });
    }, { maxWait: 10000, timeout: 25000 });
    return transformarTurno(nuevo, []);
}

// ─── Registro de gasto ───────────────────────────────────────────────────────
export async function registrarGasto(idUsuario, body) {
    const datos = validarGasto(body);
    return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 1701)::text AS locked`;
        const turno = await tx.caja_turno.findFirst({
            where: { id_usuario_cajero: idUsuario, estado_caja: 'Abierta' },
        });
        if (!turno) throw errorHTTP('Debes abrir un turno propio antes de registrar egresos.');
        const sumaGastos = await tx.gasto_operativo.aggregate({
            where: { id_caja_turno: turno.id_caja_turno },
            _sum: { monto_gasto: true },
        });
        const disponible = centimos(turno.monto_apertura)
            + centimos(turno.total_efectivo_caja)
            - centimos(sumaGastos._sum.monto_gasto);
        if (datos.monto > disponible) {
            throw errorHTTP('El gasto supera el efectivo disponible en caja (apertura + cobros de choferes).');
        }
        const creado = await tx.gasto_operativo.create({
            data: {
                id_caja_turno: turno.id_caja_turno,
                categoria_gasto: datos.categoria,
                descripcion_motivo: datos.descripcionBD,
                monto_gasto: formatoDinero(datos.monto),
            },
        });
        return transformarGasto(creado);
    }, { maxWait: 10000, timeout: 25000 });
}

// ─── FASE B: Rutas de despacho y liquidación ────────────────────────────────
export async function obtenerRutasPendientes(idUsuario) {
    const turno = await prisma.caja_turno.findFirst({
        where: { id_usuario_cajero: idUsuario, estado_caja: 'Abierta' },
    });

    // Bandeja: solo rutas listas para liquidarse. Las liquidadas se consultan
    // en el historial de su turno mediante liquidacion_ruta, nunca por fecha.
    const rutas = await prisma.hoja_ruta.findMany({
        where: { estado_ruta: 'Completada' },
        include: rutaInclude,
        orderBy: [
            { estado_ruta: 'asc' },
            { fecha_despacho: 'desc' },
            { fecha_creacion: 'desc' },
        ],
    });
    return { turnoId: turno?.id_caja_turno || null, rutas: rutas.map(transformarRuta) };
}

// ─── FASE B: Liquidar ruta de chofer ─────────────────────────────────────────
export async function liquidarRuta(idUsuario, idHojaRuta, body) {
    const idRuta = parseInt(idHojaRuta, 10);
    if (!Number.isInteger(idRuta) || idRuta <= 0) throw errorHTTP('ID de ruta inválido.', 400);

    const { efectivoRendido, observaciones } = validarLiquidacion(body);

    // Nunca liquidar dinero sin un asiento auditable.
    // schema.prisma puede haberse actualizado sin regenerar Prisma Client.
    if (!prisma.liquidacion_ruta) {
        throw errorHTTP('Liquidaciones temporalmente deshabilitadas: falta generar el cliente Prisma para la tabla de auditoría.', 503);
    }

    return prisma.$transaction(async tx => {
        // 1. Bloqueo exclusivo a nivel de transacción por ruta para evitar carreras concurrentes
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, ${idRuta}::integer)::text AS locked`;

        // 2. Bloqueo de fila exclusivo sobre el turno de caja abierto (evita pérdida de saldo por liquidaciones simultáneas)
        const turnos = await tx.$queryRaw`
            SELECT id_caja_turno, id_usuario_cajero, total_efectivo_caja, estado_caja
            FROM caja_turno
            WHERE id_usuario_cajero = ${idUsuario} AND estado_caja = 'Abierta'
            FOR UPDATE
        `;
        const turno = turnos[0];
        if (!turno) throw errorHTTP('No tienes un turno de caja abierto. Abre el turno antes de liquidar rutas.', 403);

        // 3. Verificar existencia y estado de la ruta
        const ruta = await tx.hoja_ruta.findUnique({
            where: { id_hoja_ruta: idRuta },
            include: rutaInclude,
        });
        if (!ruta) throw errorHTTP(`Ruta con ID ${idRuta} no encontrada.`, 404);
        if (ruta.estado_ruta === 'Liquidada') {
            throw errorHTTP(`Liquidación duplicada: La ruta #${ruta.codigo_ruta} ya fue liquidada previamente.`, 409);
        }
        if (ruta.estado_ruta !== 'Completada') {
            throw errorHTTP('La ruta debe estar Completada antes de liquidarla. No se puede liquidar una ruta planificada o en despacho.', 409);
        }

        // 4. Calcular cobranzas elegibles (exclusivamente paradas con entrega confirmada)
        const paradas = ruta.parada_ruta || [];
        const paradasEntregadas = paradas.filter(
            p => p.estado_visita === 'Visitado y Entregado' || p.estado_visita === 'Entregado'
        );
        const cobranzaElegibleCentimos = paradasEntregadas.reduce(
            (s, p) => s + centimos(p.cobranza_realizada), 0
        );

        // 5. Comparar efectivo rendido contra cobranzas elegibles
        const efectivoFinalCentimos = efectivoRendido !== null ? efectivoRendido : cobranzaElegibleCentimos;
        const diferenciaCentimos = efectivoFinalCentimos - cobranzaElegibleCentimos;

        // Si hay discrepancia entre lo rendido y lo esperado, es obligatorio registrar la observación/justificación
        if (diferenciaCentimos !== 0) {
            if (!observaciones || observaciones.length < 5) {
                const difFmt = formatoDinero(Math.abs(diferenciaCentimos));
                const tipo = diferenciaCentimos > 0 ? 'sobrante' : 'faltante';
                throw errorHTTP(
                    `Existe un ${tipo} de S/ ${difFmt} respecto a las cobranzas de la ruta (Esperado: S/ ${formatoDinero(cobranzaElegibleCentimos)}, Rendido: S/ ${formatoDinero(efectivoFinalCentimos)}). Ingresa una observación obligatoria que justifique la diferencia.`,
                    400
                );
            }
        }

        // 6. Actualizar estado de la hoja de ruta a 'Liquidada' y monto total rendido
        await tx.hoja_ruta.update({
            where: { id_hoja_ruta: idRuta },
            data: {
                estado_ruta: 'Liquidada',
                total_efectivo_rendido: formatoDinero(efectivoFinalCentimos),
            },
        });

        // 7. Acumular el efectivo en el turno de caja abierto (garantizado libre de condiciones de carrera)
        const nuevoTotal = centimos(turno.total_efectivo_caja) + efectivoFinalCentimos;
        await tx.caja_turno.update({
            where: { id_caja_turno: turno.id_caja_turno },
            data: { total_efectivo_caja: formatoDinero(nuevoTotal) },
        });

        // 8. Asociar y auditar los pagos de los pedidos de las paradas
        // REGLA CRÍTICA: NO marcar como 'Validado' si los importes no coinciden o la entrega no se realizó.
        const ahora = new Date();
        const pagosValidados = [];
        const pagosObservados = [];

        for (const parada of paradas) {
            const esEntregada = ['Visitado y Entregado', 'Entregado'].includes(parada.estado_visita);
            const montoCobrado = centimos(parada.cobranza_realizada);

            if (parada.pedido?.pago) {
                const pagosEfectivo = parada.pedido.pago.filter(
                    p => p.metodo_pago === 'Efectivo' && p.estado_pago === 'Pendiente'
                );

                for (const p of pagosEfectivo) {
                    const montoPago = centimos(p.monto_pagado);

                    // Solo marcar como 'Validado' si:
                    // 1. La visita fue efectivamente entregada
                    // 2. Hubo cobranza > 0
                    // 3. El monto cobrado coincide exactamente con el monto del pago
                    if (esEntregada && montoCobrado > 0 && montoCobrado === montoPago) {
                        await tx.pago.update({
                            where: { id_pago: p.id_pago },
                            data: {
                                estado_pago: 'Validado',
                                id_caja_turno: turno.id_caja_turno,
                                id_usuario_validador: idUsuario,
                                fecha_pago: ahora,
                            }
                        });
                        pagosValidados.push(p.id_pago);
                    } else if (esEntregada && montoCobrado > 0 && montoCobrado !== montoPago) {
                        // Pago parcial o descuadre: NO validar en su totalidad.
                        // Se marca como 'Observado' para requerir conciliación administrativa posterior.
                        await tx.pago.update({
                            where: { id_pago: p.id_pago },
                            data: {
                                estado_pago: 'Observado',
                                id_caja_turno: turno.id_caja_turno,
                                id_usuario_validador: idUsuario,
                                fecha_pago: ahora,
                            }
                        });
                        pagosObservados.push({
                            idPago: p.id_pago,
                            montoPago: montoPago / 100,
                            cobranzaParada: montoCobrado / 100,
                            motivo: 'Discrepancia entre cobranza de parada y monto de pedido'
                        });
                    }
                    // Si la visita no fue entregada (e.g. Cliente Ausente), el pago queda 'Pendiente'.
                }
            }
        }

        // 9. Registrar formalmente la auditoría en la tabla liquidacion_ruta (Ledger Inmutable)
        const salidaEnvases = ruta.bidones_cargados_salida || 0;
        const retornoEnvases = ruta.bidones_retornados_vacios || 0;
        const difEnvases = retornoEnvases - salidaEnvases;
        // La conformidad de la liquidación mide el cuadre monetario; el balance de envases
        // puede diferir legítimamente por bidones en custodia o ventas de envase nuevo.
        const estadoLiq = diferenciaCentimos === 0 ? 'Conforme' : 'Observada';

        // Una falla de escritura o la ausencia de la tabla ABORTA toda la transacción.
        // Nunca mantener un saldo de caja sin su correspondiente comprobante.
        const liq = await tx.liquidacion_ruta.create({
            data: {
                id_hoja_ruta: idRuta,
                id_caja_turno: turno.id_caja_turno,
                id_usuario_cajero: idUsuario,
                fecha_liquidacion: ahora,
                total_cobranza_esperada: formatoDinero(cobranzaElegibleCentimos),
                total_efectivo_rendido: formatoDinero(efectivoFinalCentimos),
                diferencia_efectivo: formatoDinero(diferenciaCentimos),
                bidones_salida: salidaEnvases,
                bidones_retorno: retornoEnvases,
                diferencia_envases: difEnvases,
                observaciones: observaciones || null,
                estado_liquidacion: estadoLiq,
            },
        });
        const idLiquidacionRegistrada = liq.id_liquidacion;

        return {
            idHojaRuta: idRuta,
            codigoRuta: ruta.codigo_ruta,
            idLiquidacion: idLiquidacionRegistrada,
            efectivoIngresado: efectivoFinalCentimos / 100,
            cobranzaEsperada: cobranzaElegibleCentimos / 100,
            diferencia: diferenciaCentimos / 100,
            balanceEnvases: {
                salida: salidaEnvases,
                retorno: retornoEnvases,
                diferencia: difEnvases,
            },
            observaciones: observaciones || null,
            estadoLiquidacion: estadoLiq,
            turnoId: turno.id_caja_turno,
            pagosValidadosCount: pagosValidados.length,
            pagosObservados,
        };
    }, { maxWait: 10000, timeout: 25000 });
}

// ─── FASE C: Cierre de turno con arqueo ──────────────────────────────────────
export async function cerrarTurno(idUsuario, body) {
    const datos = validarCierre(body);
    return prisma.$transaction(async tx => {
        // Mismo cerrojo usado por registrarGasto/abrirTurno: evita cierres concurrentes
        // con gastos; el bloqueo de fila protege el saldo frente a liquidaciones.
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 1701)::text AS locked`;
        const turnos = await tx.$queryRaw`
            SELECT id_caja_turno FROM caja_turno
            WHERE id_usuario_cajero = ${idUsuario} AND estado_caja = 'Abierta'
            ORDER BY fecha_apertura DESC
            FOR UPDATE
        `;
        if (turnos.length === 0) throw errorHTTP('No tienes un turno de caja abierto.', 409);
        if (turnos.length > 1) throw errorHTTP('Existen varios turnos abiertos; solicita conciliación administrativa.', 409);

        const turno = await tx.caja_turno.findUnique({
            where: { id_caja_turno: turnos[0].id_caja_turno },
        });
        const agregados = await tx.gasto_operativo.aggregate({
            where: { id_caja_turno: turno.id_caja_turno },
            _sum: { monto_gasto: true },
        });
        const arqueo = calcularArqueo({
            montoApertura: String(turno.monto_apertura),
            totalEfectivoCaja: String(turno.total_efectivo_caja),
            egresos: String(agregados._sum.monto_gasto ?? '0'),
            montoContado: formatoDinero(datos.montoContado),
        });

        // El esquema actual carece de un campo/tabla para conservar el motivo
        // de descuadre. No cerrar una caja descuadrada perdiendo su auditoría.
        if (arqueo.diferenciaCentimos !== 0) {
            throw errorHTTP('Se detectó un descuadre. El cierre queda bloqueado hasta habilitar el registro auditable de observaciones de arqueo.', 409);
        }
        const cierre = await tx.caja_turno.updateMany({
            where: { id_caja_turno: turno.id_caja_turno, estado_caja: 'Abierta' },
            data: {
                estado_caja: 'Cerrada',
                monto_cierre_real: formatoDinero(datos.montoContado),
                fecha_cierre: new Date(),
            },
        });
        if (cierre.count !== 1) throw errorHTTP('El turno cambió de estado. Vuelve a consultar.', 409);
        const cerrado = await tx.caja_turno.findUnique({ where: { id_caja_turno: turno.id_caja_turno } });
        return {
            idCajaTurno: cerrado.id_caja_turno,
            estado: 'CERRADO',
            efectivoTeorico: arqueo.teoricoCentimos / 100,
            montoContado: arqueo.contadoCentimos / 100,
            diferencia: 0,
            fechaCierre: fmt(cerrado.fecha_cierre),
        };
    }, { maxWait: 10000, timeout: 25000 });
}

// ─── FASE D: Movimientos del turno activo ────────────────────────────────────
export async function obtenerMovimientos(idUsuario) {
    const turno = await prisma.caja_turno.findFirst({
        where: { id_usuario_cajero: idUsuario, estado_caja: 'Abierta' },
    });
    if (!turno) {
        // Si no hay turno abierto, intentar el último turno del día para historial
        const ultimo = await prisma.caja_turno.findFirst({
            where: { id_usuario_cajero: idUsuario },
            orderBy: { fecha_apertura: 'desc' },
        });
        if (!ultimo) return { movimientos: [] };
        return obtenerMovimientosDeTurno(ultimo.id_caja_turno);
    }
    return obtenerMovimientosDeTurno(turno.id_caja_turno);
}

async function obtenerMovimientosDeTurno(idCajaTurno) {
    // No inferir relación con el turno a partir de fechas de rutas.
    // La auditoría requiere una relación explícita con liquidacion_ruta.
    const [gastos, pagos] = await Promise.all([
        prisma.gasto_operativo.findMany({
            where: { id_caja_turno: idCajaTurno },
            orderBy: { fecha_registro: 'desc' },
        }),
        prisma.pago.findMany({
            where: { id_caja_turno: idCajaTurno, estado_pago: 'Validado', metodo_pago: { not: 'Efectivo' } },
            include: {
                pedido: { select: { codigo_pedido: true } },
                usuario: { select: { nombre_completo: true } },
            },
            orderBy: { fecha_pago: 'desc' },
        }),
    ]);
    let liquidaciones = [];
    if (prisma.liquidacion_ruta) {
        try {
            liquidaciones = await prisma.liquidacion_ruta.findMany({
                where: { id_caja_turno: idCajaTurno },
                include: { hoja_ruta: { include: {
                    usuario: { select: { nombre_completo: true } },
                    vehiculo: { select: { placa_rodaje: true } },
                } } },
                orderBy: { fecha_liquidacion: 'desc' },
                take: 100,
            });
        } catch (err) {
            // Antes de aplicar la migración, ofrecer historial parcial sin atribuir rutas ajenas.
            if (err.code !== 'P2021') throw err;
        }
    }

    const movimientos = [
        ...pagos.map(p => ({
            id: `pago-${p.id_pago}`,
            tipo: 'digital',
            titulo: `Cobro Digital · ${p.pedido?.codigo_pedido || `Pedido #${p.id_pedido}`}`,
            subtitulo: `${p.metodo_pago} · OP #${p.codigo_operacion || 'S/N'} · Validado por ${p.usuario?.nombre_completo || 'Cajero'}`,
            fecha: fmt(new Date(p.fecha_pago)),
            ordenTimestamp: new Date(p.fecha_pago).getTime(),
            monto: Number(p.monto_pagado),
            esIngreso: true,
        })),
        ...liquidaciones.map(l => ({
            id: `ruta-${l.id_liquidacion}`,
            tipo: 'efectivo',
            titulo: `Liquidación Chofer · ${l.hoja_ruta?.usuario?.nombre_completo || 'Chofer'}`,
            subtitulo: `${l.hoja_ruta?.vehiculo?.placa_rodaje || ''} · Ruta ${l.hoja_ruta?.codigo_ruta || l.id_hoja_ruta}`,
            fecha: fmt(new Date(l.fecha_liquidacion)),
            ordenTimestamp: new Date(l.fecha_liquidacion).getTime(),
            monto: Number(l.total_efectivo_rendido),
            esIngreso: true,
        })),
        ...gastos.map(g => {
            const { descripcion, comprobante } = descomponerDescripcion(g.descripcion_motivo);
            return {
                id: `gasto-${g.id_gasto}`,
                tipo: 'egreso',
                titulo: `Egreso · ${descripcion}`,
                subtitulo: comprobante ? `Comprobante: ${comprobante}` : 'Vale Interno',
                fecha: fmt(new Date(g.fecha_registro)),
                ordenTimestamp: new Date(g.fecha_registro).getTime(),
                monto: Number(g.monto_gasto),
                esIngreso: false,
            };
        }),
    ].sort((a, b) => b.ordenTimestamp - a.ordenTimestamp).map(({ ordenTimestamp, ...resto }) => resto);

    return { movimientos };
}
