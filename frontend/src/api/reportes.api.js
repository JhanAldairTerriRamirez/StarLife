import { apiRequest, getAccessToken } from './apiClient';

export async function obtenerResumenReportesApi(token, periodo, signal) {
    const payload = await apiRequest(`/reportes/resumen?periodo=${encodeURIComponent(periodo)}`, {
        token: token ?? getAccessToken(),
        signal,
        cache: 'no-store',
        errorMessage: 'No se pudo consultar el reporte',
    });
    if (!payload?.success) {
        throw new Error(payload?.message || 'No se pudo consultar el reporte');
    }
    return payload.data;
}
