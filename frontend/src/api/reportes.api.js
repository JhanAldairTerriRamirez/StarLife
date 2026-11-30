import { apiRequest } from './apiClient';

export async function getResumenReportesApi(token, periodo = 'mes') {
    if (!token) throw new Error('Se requiere sesión para consultar reportes.');
    const json = await apiRequest(`/reportes/resumen?periodo=${encodeURIComponent(periodo)}`, {
        token,
        cache: 'no-store',
        errorMessage: 'No se pudo cargar el reporte desde el servidor.',
    });
    return json?.data ?? json;
}
