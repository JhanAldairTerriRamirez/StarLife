const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
async function call(token, endpoint, options={}) {
  const res = await fetch(`${API}/inventario${endpoint}`, {
    ...options,
    cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,...options.headers}
  });
  const json = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(json.message || `Error HTTP ${res.status}`);
  return json.data;
}
export const obtenerInventarioApi = token => call(token,'/estado');
export const registrarLlenadoApi = (token,cantidad) => call(token,'/llenado',{method:'POST',body:JSON.stringify({cantidad})});

export const registrarCuadreApi = (token,datos) => call(token,'/cuadres',{method:'POST',body:JSON.stringify(datos)});

export const registrarAjusteParqueApi = (token,datos) => call(token,'/ajustes-parque',{method:'POST',body:JSON.stringify(datos)});
