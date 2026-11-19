const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
export async function obtenerResumenReportesApi(token, periodo, signal) {
    const response = await fetch(`${API_BASE}/reportes/resumen?periodo=${encodeURIComponent(periodo)}`, {
        headers: { Authorization: `Bearer ${token}` }, signal, cache: 'no-store',
    });
    const payload = await response.json();
    if (!response.ok || !payload.success) throw new Error(payload.message || 'No se pudo consultar el reporte');
    return payload.data;
}
