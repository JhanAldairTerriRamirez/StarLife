import { prisma } from '../../config/prisma.js';
import {
    validarApertura,
    validarGasto,
    validarLiquidacion,
    validarCierre,
    validarAnulacionGasto,
    validarConciliacionLiquidacion,
    calcularArqueo,
    centimos,
    formatoDinero,
    descomponerDescripcion,
} from './caja.validation.js';

const TZ = 'America/Lima';
const fmt = (d, opts = {}) => new Intl.DateTimeFormat('es-PE', { timeZone: TZ, ...opts }).format(d);
const fmtFechaHora = d => fmt(d, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
const fmtHora = d => fmt(d, { hour: '2-digit', minute: '2-digit', hour12: true });
const fmtSoloFechaUTC = d => new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC' }).format(d);
const limaDay = (date) => new Date(new Date(date).getTime() - 5 * 3600000).toISOString().slice(0, 10);

function errorHTTP(mensaje, codigo = 409) {
    const e = new Error(mensaje); e.statusCode = codigo; return e;
}

function esParadaEfectivo(parada) {
    const pagos = parada?.pedido?.pago;
    if (!Array.isArray(pagos) || pagos.length === 0) return true;
    return pagos.some(p => p.metodo_pago === 'Efectivo');
}

// ─── Transformadores ─────────────────────────────────────────────────────────
function transformarTurno(t, gastos = []) {
    if (!t) return null;
    const gastosActivos = gastos.filter(g => !g.anulado);
    const egresos = gastosActivos.reduce((s, g) => s + centimos(g.monto_gasto), 0);
    const efectivoChoferes = centimos(t.total_efectivo_caja);
    // Teórico = apertura + cobros_choferes - gastos_vigentes
    const teoricoCtm = centimos(t.monto_apertura) + efectivoChoferes - egresos;
    return {
        id: t.id_caja_turno,
        estado: t.estado_caja === 'Abierta' ? 'ABIERTO' : 'CERRADO',
        estadoCajaDb: t.estado_caja,
        turno: t.turno,
        cajero: t.usuario?.nombre_completo || 'Cajero',
        fechaApertura: fmt(t.fecha_apertura),
        horaApertura: fmtHora(t.fecha_apertura),
        esDeDiaAnterior: t.estado_caja === 'Abierta' && limaDay(t.fecha_apertura) !== limaDay(new Date()),
        montoApertura: Number(t.monto_apertura),
        totalGastos: egresos / 100,
        totalEfectivoChoferes: efectivoChoferes / 100,
        totalDigitalValidado: Number(t.total_digital_validado),
        efectivoTeorico: teoricoCtm / 100,
        montoCierreReal: t.monto_cierre_real != null ? Number(t.monto_cierre_real) : null,
        diferenciaCierre: t.diferencia_cierre != null ? Number(t.diferencia_cierre) : null,
        observacionesCierre: t.observaciones_cierre || null,
        fechaCierre: t.fecha_cierre ? fmtFechaHora(t.fecha_cierre) : null,
    };
}

function transformarGasto(g) {
    const { descripcion, comprobante } = descomponerDescripcion(g.descripcion_motivo);
    return {
        id: g.id_gasto,
        categoriaId: g.categoria_gasto,
        descripcion,
        comprobante,
        monto: Number(g.monto_gasto),
        fecha: fmt(new Date(g.fecha_registro)),
        anulado: Boolean(g.anulado),
        motivoAnulacion: g.motivo_anulacion || null,
    };
}

function transformarRuta(r) {
    const paradas = r.parada_ruta || [];
    // Suma de cobranza en efectivo únicamente de paradas efectivamente entregadas cuyo pago sea Efectivo
    const paradasEntregadas = paradas.filter(
        p => (p.estado_visita === 'Visitado y Entregado' || p.estado_visita === 'Entregado') && esParadaEfectivo(p)
    );
    const cobranzaElegibleCentimos = paradasEntregadas.reduce(
        (s, p) => s + centimos(p.cobranza_realizada), 0
    );
    const efectivoRendido = centimos(r.total_efectivo_rendido);
    const esLiquidada = r.estado_ruta === 'Liquidada';
    const efectivoCentimos = esLiquidada
        ? efectivoRendido
        : (cobranzaElegibleCentimos > 0 ? cobranzaElegibleCentimos : efectivoRendido);

    const entregados = paradas.filter(
        p => p.estado_visita === 'Visitado y Entregado' || p.estado_visita === 'Entregado'
    ).length;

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
        fecha: fmtSoloFechaUTC(new Date(r.fecha_despacho)),
        estado: esLiquidada ? 'LIQUIDADO' : 'EN_RUTA',
        estadoRuta: r.estado_ruta,
        puedeLiquidar: r.estado_ruta === 'Completada',
        liquidado: esLiquidada,
        pedidosTotal: paradas.length,
        pedidosEntregados: entregados,
        pedidosEfectivoEntregados: paradasEntregadas.length,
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
    const gastos = turno?.gasto_operativo || [];
    return {
        turno: transformarTurno(turno, gastos),
        gastos: gastos.filter(g => !g.anulado).map(transformarGasto),
    };
}

export async function obtenerHistorialTurnos(idUsuario, rolUsuario) {
    const esAdminOSupervisor = ['ADMINISTRADOR', 'SUPERVISOR_PLANTA'].includes(rolUsuario);
    const turnos = await prisma.caja_turno.findMany({
        where: esAdminOSupervisor ? {} : { id_usuario_cajero: idUsuario },
        include: turnoInclude,
        orderBy: { fecha_apertura: 'desc' },
        take: 30,
    });
    return {
        turnos: turnos.map(t => transformarTurno(t, t.gasto_operativo || [])),
    };
}

// ─── Apertura de turno ───────────────────────────────────────────────────────
export async function abrirTurno(idUsuario, body) {
    const datos = validarApertura(body);
    try {
        const nuevo = await prisma.$transaction(async tx => {
            await tx.$queryRaw`SELECT pg_advisory_xact_lock(202601, ${idUsuario}::integer)::text AS locked`;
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
    } catch (err) {
        if (err?.code === 'P2002') throw errorHTTP('Ya tienes un turno de caja abierto.', 409);
        throw err;
    }
}

// ─── Registro y anulación de gasto ───────────────────────────────────────────
export async function registrarGasto(idUsuario, body) {
    const datos = validarGasto(body);
    return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(202601, ${idUsuario}::integer)::text AS locked`;
        const turnos = await tx.$queryRaw`
            SELECT id_caja_turno, monto_apertura, total_efectivo_caja
            FROM caja_turno
            WHERE id_usuario_cajero = ${idUsuario} AND estado_caja = 'Abierta'
            ORDER BY fecha_apertura DESC
            FOR UPDATE
        `;
        const turno = turnos[0];
        if (!turno) throw errorHTTP('Debes abrir un turno propio antes de registrar egresos.');
        const sumaGastos = await tx.gasto_operativo.aggregate({
            where: { id_caja_turno: turno.id_caja_turno, anulado: false },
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

export async function anularGasto(idUsuario, idGastoParam, body) {
    const idGasto = parseInt(idGastoParam, 10);
    if (!Number.isInteger(idGasto) || idGasto <= 0) throw errorHTTP('ID de gasto inválido.', 400);
    const { motivo } = validarAnulacionGasto(body);

    return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(202601, ${idUsuario}::integer)::text AS locked`;
        const gasto = await tx.gasto_operativo.findUnique({
            where: { id_gasto: idGasto },
            include: { caja_turno: true },
        });
        if (!gasto) throw errorHTTP('Gasto operativo no encontrado.', 404);
        if (!gasto.caja_turno || gasto.caja_turno.id_usuario_cajero !== idUsuario) {
            throw errorHTTP('Solo el cajero titular del turno puede anular este egreso.', 403);
        }
        if (gasto.caja_turno.estado_caja !== 'Abierta') {
            throw errorHTTP('No se puede anular un gasto de un turno que ya fue cerrado.', 409);
        }
        const res = await tx.gasto_operativo.updateMany({
            where: { id_gasto: idGasto, anulado: false },
            data: {
                anulado: true,
                motivo_anulacion: motivo,
                fecha_anulacion: new Date(),
                id_usuario_anulador: idUsuario,
            },
        });
        if (res.count !== 1) throw errorHTTP('Este gasto ya fue anulado previamente.', 409);
        const actualizado = await tx.gasto_operativo.findUnique({ where: { id_gasto: idGasto } });
        return transformarGasto(actualizado);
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

        // 4. Calcular cobranzas elegibles (exclusivamente paradas entregadas con pago en Efectivo)
        const paradas = ruta.parada_ruta || [];
        const paradasEntregadasEfectivo = paradas.filter(
            p => (p.estado_visita === 'Visitado y Entregado' || p.estado_visita === 'Entregado') && esParadaEfectivo(p)
        );
        const cobranzaElegibleCentimos = paradasEntregadasEfectivo.reduce(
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
                }
            }
        }

        // 9. Registrar formalmente la auditoría en la tabla liquidacion_ruta (Ledger Inmutable)
        const salidaEnvases = ruta.bidones_cargados_salida || 0;
        const retornoEnvases = ruta.bidones_retornados_vacios || 0;
        const difEnvases = retornoEnvases - salidaEnvases;
        const estadoLiq = diferenciaCentimos === 0 ? 'Conforme' : 'Observada';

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

export async function conciliarLiquidacion(idUsuario, idLiquidacionParam, body) {
    const idLiquidacion = parseInt(idLiquidacionParam, 10);
    if (!Number.isInteger(idLiquidacion) || idLiquidacion <= 0) {
        throw errorHTTP('ID de liquidación inválido.', 400);
    }
    const { observaciones, validarPagosObservados } = validarConciliacionLiquidacion(body);

    return prisma.$transaction(async tx => {
        const liq = await tx.liquidacion_ruta.findUnique({
            where: { id_liquidacion: idLiquidacion },
            include: {
                hoja_ruta: {
                    include: {
                        parada_ruta: {
                            include: { pedido: { include: { pago: true } } }
                        }
                    }
                }
            }
        });
        if (!liq) throw errorHTTP('Liquidación de ruta no encontrada.', 404);
        if (liq.estado_liquidacion !== 'Observada') {
            throw errorHTTP(`La liquidación #${idLiquidacion} ya está en estado '${liq.estado_liquidacion}'.`, 409);
        }

        const nota = `[Conciliación: ${observaciones}]`;
        const obsFinal = liq.observaciones
            ? `${liq.observaciones} | ${nota}`.slice(0, 255)
            : nota.slice(0, 255);

        const liqActualizada = await tx.liquidacion_ruta.update({
            where: { id_liquidacion: idLiquidacion },
            data: {
                estado_liquidacion: 'Ajustada',
                observaciones: obsFinal,
            },
        });

        let pagosRegularizados = 0;
        if (validarPagosObservados && liq.hoja_ruta?.parada_ruta) {
            const idsPagosObservados = liq.hoja_ruta.parada_ruta
                .flatMap(pr => pr.pedido?.pago || [])
                .filter(p => p.metodo_pago === 'Efectivo' && p.estado_pago === 'Observado')
                .map(p => p.id_pago);

            if (idsPagosObservados.length > 0) {
                const upd = await tx.pago.updateMany({
                    where: { id_pago: { in: idsPagosObservados }, estado_pago: 'Observado' },
                    data: {
                        estado_pago: 'Validado',
                        id_usuario_validador: idUsuario,
                    },
                });
                pagosRegularizados = upd.count;
            }
        }

        return {
            idLiquidacion: liqActualizada.id_liquidacion,
            estadoLiquidacion: liqActualizada.estado_liquidacion,
            observaciones: liqActualizada.observaciones,
            pagosRegularizados,
        };
    }, { maxWait: 10000, timeout: 25000 });
}

// ─── FASE C: Cierre de turno con arqueo auditable ────────────────────────────
export async function cerrarTurno(idUsuario, body) {
    const datos = validarCierre(body);
    return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(202601, ${idUsuario}::integer)::text AS locked`;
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
            where: { id_caja_turno: turno.id_caja_turno, anulado: false },
            _sum: { monto_gasto: true },
        });
        const arqueo = calcularArqueo({
            montoApertura: String(turno.monto_apertura),
            totalEfectivoCaja: String(turno.total_efectivo_caja),
            egresos: String(agregados._sum.monto_gasto ?? '0'),
            montoContado: formatoDinero(datos.montoContado),
        });

        const hayDescuadre = arqueo.diferenciaCentimos !== 0;
        if (hayDescuadre && (!datos.observaciones || datos.observaciones.length < 5)) {
            const difFmt = formatoDinero(Math.abs(arqueo.diferenciaCentimos));
            const tipo = arqueo.diferenciaCentimos < 0 ? 'faltante' : 'sobrante';
            throw errorHTTP(
                `Se detectó un ${tipo} de S/ ${difFmt}. Ingresa una observación obligatoria (mínimo 5 caracteres) para registrar el cierre auditado.`,
                400
            );
        }

        const estadoCajaFinal = hayDescuadre ? 'Descuadrada' : 'Cuadrada';
        const cierre = await tx.caja_turno.updateMany({
            where: { id_caja_turno: turno.id_caja_turno, estado_caja: 'Abierta' },
            data: {
                estado_caja: estadoCajaFinal,
                monto_cierre_real: formatoDinero(datos.montoContado),
                diferencia_cierre: formatoDinero(arqueo.diferenciaCentimos),
                observaciones_cierre: datos.observaciones || null,
                fecha_cierre: new Date(),
            },
        });
        if (cierre.count !== 1) throw errorHTTP('El turno cambió de estado. Vuelve a consultar.', 409);
        const cerrado = await tx.caja_turno.findUnique({ where: { id_caja_turno: turno.id_caja_turno } });
        return {
            idCajaTurno: cerrado.id_caja_turno,
            estado: 'CERRADO',
            estadoCajaDb: cerrado.estado_caja,
            efectivoTeorico: arqueo.teoricoCentimos / 100,
            montoContado: arqueo.contadoCentimos / 100,
            diferencia: arqueo.diferenciaCentimos / 100,
            observaciones: cerrado.observaciones_cierre || null,
            fechaCierre: fmtFechaHora(cerrado.fecha_cierre),
        };
    }, { maxWait: 10000, timeout: 25000 });
}

// ─── FASE D: Movimientos del turno activo ────────────────────────────────────
export async function obtenerMovimientos(idUsuario) {
    const turno = await prisma.caja_turno.findFirst({
        where: { id_usuario_cajero: idUsuario, estado_caja: 'Abierta' },
    });
    if (!turno) {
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
            if (err.code !== 'P2021') throw err;
        }
    }

    const movimientos = [
        ...pagos.map(p => ({
            id: `pago-${p.id_pago}`,
            tipo: 'digital',
            titulo: `Cobro Digital · ${p.pedido?.codigo_pedido || `Pedido #${p.id_pedido}`}`,
            subtitulo: `${p.metodo_pago} · OP #${p.codigo_operacion || 'S/N'} · Validado por ${p.usuario?.nombre_completo || 'Cajero'}`,
            fecha: fmtFechaHora(new Date(p.fecha_pago)),
            ordenTimestamp: new Date(p.fecha_pago).getTime(),
            monto: Number(p.monto_pagado),
            esIngreso: true,
        })),
        ...liquidaciones.map(l => ({
            id: `ruta-${l.id_liquidacion}`,
            tipo: 'efectivo',
            titulo: `Liquidación Chofer · ${l.hoja_ruta?.usuario?.nombre_completo || 'Chofer'}`,
            subtitulo: `${l.hoja_ruta?.vehiculo?.placa_rodaje || ''} · Ruta ${l.hoja_ruta?.codigo_ruta || l.id_hoja_ruta} · ${l.estado_liquidacion}`,
            fecha: fmtFechaHora(new Date(l.fecha_liquidacion)),
            ordenTimestamp: new Date(l.fecha_liquidacion).getTime(),
            monto: Number(l.total_efectivo_rendido),
            esIngreso: true,
        })),
        ...gastos.map(g => {
            const { descripcion, comprobante } = descomponerDescripcion(g.descripcion_motivo);
            return {
                id: `gasto-${g.id_gasto}`,
                tipo: 'egreso',
                anulado: Boolean(g.anulado),
                titulo: g.anulado ? `Egreso ANULADO · ${descripcion}` : `Egreso · ${descripcion}`,
                subtitulo: g.anulado
                    ? `Anulado (${g.motivo_anulacion || 'Sin motivo'})`
                    : (comprobante ? `Comprobante: ${comprobante}` : 'Vale Interno'),
                fecha: fmtFechaHora(new Date(g.fecha_registro)),
                ordenTimestamp: new Date(g.fecha_registro).getTime(),
                monto: Number(g.monto_gasto),
                esIngreso: false,
            };
        }),
    ].sort((a, b) => b.ordenTimestamp - a.ordenTimestamp).map(({ ordenTimestamp, ...resto }) => resto);

    return { movimientos };
}
