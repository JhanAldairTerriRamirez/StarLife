const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export async function getResumenReportesApi(token, periodo = 'mes') {
    if (!token) throw new Error('Se requiere sesión para consultar reportes.');
    const response = await fetch(`${API_BASE}/reportes/resumen?periodo=${encodeURIComponent(periodo)}`, {
        cache: 'no-store',
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(json.message || 'No se pudo cargar el reporte desde el servidor.');
    }
    return json.data;
}
