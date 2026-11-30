import { calcularDiferenciaCanje } from './rutaHelpers.js';

const STORAGE_PREVIEW_KEY = 'starlife_reparto_preview_ruta';

function getPeruTimeNow() {
    return new Intl.DateTimeFormat('es-PE', {
        timeZone: 'America/Lima',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).format(new Date());
}

export function crearRutasPreviewInicial() {
    const fechaHoy = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Lima',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());

    return [
        {
            idHojaRuta: 1,
            codigoRuta: 'HR-PREVIEW-01',
            fechaDespacho: fechaHoy,
            turnoDespacho: 'Mañana',
            estadoRuta: 'En Despacho',
            bidonesCargadosSalida: 30,
            bidonesRetornadosVacios: 10,
            totalEfectivoRendido: 120.0,
            zonaDistritos: 'Chimbote · Nuevo Chimbote',
            vehiculo: {
                idVehiculo: 1,
                placaRodaje: 'H1-902',
                marcaModelo: 'Camioneta de Reparto StarLife',
                capacidadBidones: 40,
                estadoOperativo: 'En Ruta',
            },
            chofer: {
                idUsuario: 4,
                nombreCompleto: 'Chofer de Reparto Móvil',
                telefono: '943000003',
            },
            paradas: [
                {
                    idParada: 101,
                    idHojaRuta: 1,
                    numeroOrdenVisita: 1,
                    horaEstimadaLlegada: '08:45',
                    horaVisitaReal: '08:52',
                    estadoVisita: 'Visitado y Entregado',
                    cobranzaRealizada: 120.0,
                    pedido: {
                        idPedido: 1001,
                        codigoPedido: '#SL-1001',
                        montoTotal: 120.0,
                        estadoPedido: 'Entregado',
                        turnoEntrega: 'Mañana, 8:00 a 13:00',
                        observaciones: 'Tocar portón de almacén lateral.',
                        llenosRecargas: 10,
                        envasesNuevosComprados: 0,
                        items: [
                            {
                                idDetalle: 1,
                                codigoProducto: 'BID-20L-PUR',
                                nombreProducto: 'Bidón 20L Agua Purificada StarLife',
                                esRetornable: true,
                                cantidad: 10,
                                precioUnitario: 12.0,
                                subtotal: 120.0,
                            },
                        ],
                    },
                    cliente: {
                        idCliente: 1,
                        razonSocial: 'BODEGA SAN MARTÍN S.A.C.',
                        tipoDocumento: 'RUC',
                        numeroDocumento: '20608912345',
                        contactoEncargado: 'Juan Carlos Pérez',
                        saldoEnvasesCustodia: 0,
                        telefono: '943000000',
                    },
                    direccion: {
                        idDireccion: 1,
                        direccionTexto: 'Av. José Pardo 450, Centro',
                        referencia: 'A media cuadra del Mercado Central',
                        distrito: 'Chimbote',
                        coordenadasGps: '-9.0745,-78.5936',
                    },
                    pago: {
                        idPago: 1,
                        metodoPago: 'Efectivo',
                        estadoPago: 'Pendiente',
                        codigoOperacion: null,
                        montoPagado: 120.0,
                    },
                    intercambioEnvases: {
                        bidonesEntregadosLlenos: 10,
                        bidonesRecibidosVacios: 10,
                        bidonesNuevosComprados: 0,
                        diferenciaCanje: 0,
                    },
                    mermas: [],
                },
                {
                    idParada: 102,
                    idHojaRuta: 1,
                    numeroOrdenVisita: 2,
                    horaEstimadaLlegada: '09:30',
                    horaVisitaReal: null,
                    estadoVisita: 'Pendiente',
                    cobranzaRealizada: 0,
                    pedido: {
                        idPedido: 1002,
                        codigoPedido: '#SL-1002',
                        montoTotal: 96.0,
                        estadoPedido: 'En Ruta',
                        turnoEntrega: 'Mañana, 8:00 a 13:00',
                        observaciones: '',
                        llenosRecargas: 8,
                        envasesNuevosComprados: 0,
                        items: [
                            {
                                idDetalle: 2,
                                codigoProducto: 'BID-20L-PUR',
                                nombreProducto: 'Bidón 20L Agua Purificada StarLife',
                                esRetornable: true,
                                cantidad: 8,
                                precioUnitario: 12.0,
                                subtotal: 96.0,
                            },
                        ],
                    },
                    cliente: {
                        idCliente: 2,
                        razonSocial: 'RESTAURANTE PUERTO AZUL E.I.R.L.',
                        tipoDocumento: 'RUC',
                        numeroDocumento: '20541239871',
                        contactoEncargado: 'Elena Morales',
                        saldoEnvasesCustodia: 2,
                        telefono: '943111222',
                    },
                    direccion: {
                        idDireccion: 2,
                        direccionTexto: 'Malecón Grau 320',
                        referencia: 'Frente a la plaza Grau',
                        distrito: 'Chimbote',
                        coordenadasGps: null,
                    },
                    pago: {
                        idPago: 2,
                        metodoPago: 'Efectivo',
                        estadoPago: 'Pendiente',
                        codigoOperacion: null,
                        montoPagado: 96.0,
                    },
                    intercambioEnvases: null,
                    mermas: [],
                },
                {
                    idParada: 103,
                    idHojaRuta: 1,
                    numeroOrdenVisita: 3,
                    horaEstimadaLlegada: '10:15',
                    horaVisitaReal: null,
                    estadoVisita: 'Pendiente',
                    cobranzaRealizada: 0,
                    pedido: {
                        idPedido: 1003,
                        codigoPedido: '#SL-1003',
                        montoTotal: 194.0,
                        estadoPedido: 'En Ruta',
                        turnoEntrega: 'Mañana, 8:00 a 13:00',
                        observaciones: 'Incluye 2 envases nuevos de policarbonato.',
                        llenosRecargas: 12,
                        envasesNuevosComprados: 2,
                        items: [
                            {
                                idDetalle: 3,
                                codigoProducto: 'BID-20L-PUR',
                                nombreProducto: 'Bidón 20L Agua Purificada StarLife',
                                esRetornable: true,
                                cantidad: 12,
                                precioUnitario: 12.0,
                                subtotal: 144.0,
                            },
                            {
                                idDetalle: 4,
                                codigoProducto: 'ENV-20L-VACIO',
                                nombreProducto: 'Bidón 20L Vacío Policarbonato',
                                esRetornable: false,
                                cantidad: 2,
                                precioUnitario: 25.0,
                                subtotal: 50.0,
                            },
                        ],
                    },
                    cliente: {
                        idCliente: 3,
                        razonSocial: 'CENTRO MÉDICO PACÍFICO S.A.C.',
                        tipoDocumento: 'RUC',
                        numeroDocumento: '20601982341',
                        contactoEncargado: 'Carlos Salinas',
                        saldoEnvasesCustodia: 0,
                        telefono: '943222333',
                    },
                    direccion: {
                        idDireccion: 3,
                        direccionTexto: 'Av. Pacífico Mz. B Lt. 14',
                        referencia: 'Al costado de clínica local',
                        distrito: 'Nuevo Chimbote',
                        coordenadasGps: null,
                    },
                    pago: {
                        idPago: 3,
                        metodoPago: 'Yape',
                        estadoPago: 'Validado',
                        codigoOperacion: 'YP-894120',
                        montoPagado: 194.0,
                    },
                    intercambioEnvases: null,
                    mermas: [],
                },
            ],
            resumen: {},
        },
    ].map(recalcularResumenPreview);
}

export function recalcularResumenPreview(ruta) {
    let paradasPendientes = 0;
    let paradasEntregadas = 0;
    let paradasIncidencia = 0;
    let llenosEntregados = 0;
    let vaciosRecogidos = 0;
    let nuevosEntregados = 0;
    let mermasTotal = 0;
    let efectivoRecaudado = 0;
    let ventasDigitales = 0;
    let ventasCredito = 0;

    for (const p of ruta.paradas || []) {
        if (p.estadoVisita === 'Pendiente') {
            paradasPendientes += 1;
        } else if (p.estadoVisita === 'Visitado y Entregado') {
            paradasEntregadas += 1;
            llenosEntregados += p.pedido?.llenosRecargas || 0;
            nuevosEntregados += p.pedido?.envasesNuevosComprados || 0;
            vaciosRecogidos += p.intercambioEnvases?.bidonesRecibidosVacios ?? 0;
            efectivoRecaudado += Number(p.cobranzaRealizada || 0);

            const m = (p.pago?.metodoPago || '').trim().toLowerCase();
            if (m === 'crédito' || m === 'credito') ventasCredito += Number(p.pedido?.montoTotal || 0);
            else if (m !== 'efectivo') ventasDigitales += Number(p.pedido?.montoTotal || 0);
        } else {
            paradasIncidencia += 1;
        }

        for (const merma of p.mermas || []) {
            mermasTotal += Number(merma.cantidadDeteriorada || 0);
        }
    }

    const salida = Number(ruta.bidonesCargadosSalida || 0);
    return {
        ...ruta,
        bidonesRetornadosVacios: vaciosRecogidos,
        totalEfectivoRendido: Math.round(efectivoRecaudado * 100) / 100,
        resumen: {
            totalParadas: ruta.paradas.length,
            paradasPendientes,
            paradasEntregadas,
            paradasIncidencia,
            bidonesCargadosSalida: salida,
            llenosEntregados,
            llenosSobrantes: Math.max(0, salida - llenosEntregados),
            vaciosRecogidos,
            nuevosEntregados,
            mermasTotal,
            efectivoRecaudado: Math.round(efectivoRecaudado * 100) / 100,
            ventasDigitales: Math.round(ventasDigitales * 100) / 100,
            ventasCredito: Math.round(ventasCredito * 100) / 100,
        },
    };
}

export function cargarRutasPreview() {
    try {
        const raw = localStorage.getItem(STORAGE_PREVIEW_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.map(recalcularResumenPreview);
            }
        }
    } catch {
        // Ignore storage read error
    }
    const iniciales = crearRutasPreviewInicial();
    guardarRutasPreview(iniciales);
    return iniciales;
}

export function guardarRutasPreview(rutas) {
    try {
        localStorage.setItem(STORAGE_PREVIEW_KEY, JSON.stringify(rutas));
    } catch {
        // Ignore storage write error
    }
}

export function reiniciarRutasPreview() {
    const iniciales = crearRutasPreviewInicial();
    guardarRutasPreview(iniciales);
    return iniciales;
}

export function iniciarRutaPreview(rutas, idHojaRuta) {
    const actualizadas = rutas.map((r) =>
        r.idHojaRuta === idHojaRuta
            ? recalcularResumenPreview({
                  ...r,
                  estadoRuta: 'En Despacho',
                  vehiculo: r.vehiculo ? { ...r.vehiculo, estadoOperativo: 'En Ruta' } : null,
              })
            : r
    );
    guardarRutasPreview(actualizadas);
    return actualizadas;
}

export function registrarResultadoParadaPreview(rutas, idParada, payload) {
    const hora = getPeruTimeNow();
    const actualizadas = rutas.map((r) => {
        if (!r.paradas.some((p) => p.idParada === idParada)) return r;
        const paradas = r.paradas.map((p) => {
            if (p.idParada !== idParada) return p;

            const mermasPrevias = Array.isArray(p.mermas) ? p.mermas : [];
            const tieneMultiplesMermas = mermasPrevias.length > 1;
            if (tieneMultiplesMermas && payload.merma !== null && payload.merma !== undefined) {
                throw new Error(
                    `Esta parada ya tiene ${mermasPrevias.length} mermas registradas en modo de conservación y no permite enviar ni modificar una merma.`
                );
            }

            const aplicadaPrevia =
                p.estadoVisita === 'Visitado y Entregado'
                    ? p.intercambioEnvases?.diferenciaCanje ?? 0
                    : 0;
            const llenos = p.pedido?.llenosRecargas || 0;
            const nuevos = p.pedido?.envasesNuevosComprados || 0;

            if (payload.estadoVisita === 'Visitado y Entregado') {
                const vacios = Number(payload.vaciosRecibidos || 0);
                const dif = calcularDiferenciaCanje({
                    llenosEntregados: llenos,
                    vaciosRecibidos: vacios,
                    nuevosComprados: nuevos,
                });
                const nuevaCustodia = Math.max(0, p.cliente.saldoEnvasesCustodia + (dif - aplicadaPrevia));
                const metodo = (p.pago?.metodoPago || 'Efectivo').toLowerCase();
                const cobro = metodo === 'efectivo' ? Number(payload.cobranzaRealizada || 0) : 0;

                const mermasSiguientes = tieneMultiplesMermas
                    ? mermasPrevias
                    : payload.merma
                    ? [
                          {
                              idMerma: Date.now(),
                              origenMerma: 'Ruta Reparto',
                              cantidadDeteriorada: payload.merma.cantidadDeteriorada,
                              tipoFallaRotura: payload.merma.tipoFallaRotura,
                              motivoBaja: payload.merma.motivoBaja,
                              fechaRegistro: new Date().toISOString(),
                          },
                      ]
                    : [];

                return {
                    ...p,
                    estadoVisita: 'Visitado y Entregado',
                    horaVisitaReal: hora,
                    cobranzaRealizada: cobro,
                    pedido: { ...p.pedido, estadoPedido: 'Entregado' },
                    cliente: { ...p.cliente, saldoEnvasesCustodia: nuevaCustodia },
                    intercambioEnvases: {
                        bidonesEntregadosLlenos: llenos,
                        bidonesRecibidosVacios: vacios,
                        bidonesNuevosComprados: nuevos,
                        diferenciaCanje: dif,
                    },
                    mermas: mermasSiguientes,
                };
            }

            const custodiaRestaurada = Math.max(0, p.cliente.saldoEnvasesCustodia - aplicadaPrevia);
            return {
                ...p,
                estadoVisita: payload.estadoVisita,
                horaVisitaReal: hora,
                cobranzaRealizada: 0,
                pedido: {
                    ...p.pedido,
                    estadoPedido: payload.estadoVisita === 'Cancelado' ? 'Cancelado' : 'Aprobado',
                },
                cliente: { ...p.cliente, saldoEnvasesCustodia: custodiaRestaurada },
                intercambioEnvases: null,
                mermas: tieneMultiplesMermas ? mermasPrevias : [],
            };
        });

        return recalcularResumenPreview({ ...r, paradas });
    });

    guardarRutasPreview(actualizadas);
    return actualizadas;
}

export function completarRutaPreview(rutas, idHojaRuta) {
    const actualizadas = rutas.map((r) =>
        r.idHojaRuta === idHojaRuta
            ? recalcularResumenPreview({
                  ...r,
                  estadoRuta: 'Completada',
                  vehiculo: r.vehiculo ? { ...r.vehiculo, estadoOperativo: 'Disponible' } : null,
              })
            : r
    );
    guardarRutasPreview(actualizadas);
    return actualizadas;
}
