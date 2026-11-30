/**
 * Lógica pura de sincronización y manejo de errores / incertidumbre de red para Reparto.
 * No usa localStorage ni depende de React para permitir pruebas unitarias deterministas sin BD.
 */

export function crearEstadoErrorVacio() {
    return null;
}

/**
 * Ejecuta una lectura real contra el backend y actualiza el estado de incertidumbre si corresponde.
 */
export async function ejecutarConsultaEstadoReal({ fnObtenerEstadoReal, estadoErrorPrevio = null }) {
    try {
        const response = await fnObtenerEstadoReal();
        const lista = Array.isArray(response?.data?.rutas) ? response.data.rutas : [];
        const rutaActivaId = response?.data?.rutaActivaId || lista[0]?.idHojaRuta || null;

        const veniaDeIncertidumbre = estadoErrorPrevio?.tipo === 'INCERTIDUMBRE_PENDIENTE';
        return {
            ok: true,
            rutas: lista,
            rutaActivaId,
            errorOperacion: veniaDeIncertidumbre
                ? {
                      tipo: 'INCERTIDUMBRE_VERIFICADA',
                      bloqueoEscritura: false,
                      mensaje:
                          'Ya consultamos el estado real en el servidor. Verifica en pantalla si tu operación anterior se aplicó antes de volver a intentarlo.',
                      accionInfo: estadoErrorPrevio?.accionInfo || null,
                  }
                : null,
        };
    } catch (err) {
        const bloqueoActivo = estadoErrorPrevio?.tipo === 'INCERTIDUMBRE_PENDIENTE';
        return {
            ok: false,
            errorOperacion: {
                tipo: bloqueoActivo ? 'INCERTIDUMBRE_PENDIENTE' : 'CARGA',
                bloqueoEscritura: bloqueoActivo,
                mensaje: bloqueoActivo
                    ? `Seguimos sin poder consultar el estado real en el servidor (${err?.message || 'sin conexión'}). No repitas la operación hasta verificarlo.`
                    : err?.message || 'No se pudo consultar tu hoja de ruta en el servidor.',
                accionInfo: estadoErrorPrevio?.accionInfo || null,
            },
        };
    }
}

/**
 * Clasifica el fallo de una mutación (PATCH iniciar/resultado/completar):
 * - Si el error es ambiguo (estadoIncierto), consulta inmediatamente el estado real en el servidor.
 *   - Si la consulta responde: refresca rutas y exige revisar antes de reenviar (SIN decir que se guardó).
 *   - Si la consulta también falla: bloquea repeticiones hasta que consultarEstadoReal() tenga éxito.
 * - Si el error es determinista (4xx), muestra el error exacto y permite reintentar.
 */
export async function resolverFalloMutacionLogistica({
    error,
    fnObtenerEstadoReal,
    etiquetaOperacion = 'la operación',
    accionInfo = null,
}) {
    if (error?.estadoIncierto) {
        try {
            const response = await fnObtenerEstadoReal();
            const lista = Array.isArray(response?.data?.rutas) ? response.data.rutas : [];
            const rutaActivaId = response?.data?.rutaActivaId || lista[0]?.idHojaRuta || null;

            return {
                sincronizado: true,
                rutas: lista,
                rutaActivaId,
                errorOperacion: {
                    tipo: 'INCERTIDUMBRE_VERIFICADA',
                    bloqueoEscritura: false,
                    mensaje: `No recibimos confirmación al intentar ${etiquetaOperacion}, pero ya consultamos el estado real en el servidor. Revisa los datos actualizados arriba antes de repetir la operación si sigue pendiente.`,
                    accionInfo,
                },
            };
        } catch (errSync) {
            return {
                sincronizado: false,
                errorOperacion: {
                    tipo: 'INCERTIDUMBRE_PENDIENTE',
                    bloqueoEscritura: true,
                    mensaje: `No se sabe si el servidor alcanzó a guardar "${etiquetaOperacion}" y falló la consulta de verificación (${errSync?.message || 'sin conexión'}). Consulta el estado real antes de repetir la operación.`,
                    accionInfo,
                },
            };
        }
    }

    return {
        sincronizado: false,
        errorOperacion: {
            tipo: 'MUTACION',
            bloqueoEscritura: false,
            mensaje: error?.message || `No se pudo completar ${etiquetaOperacion}.`,
            accionInfo,
        },
    };
}
