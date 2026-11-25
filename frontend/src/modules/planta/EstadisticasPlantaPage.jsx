import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, RefreshCw, Printer, Wallet, Receipt, Package, Users, TrendingUp, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, Legend, BarChart, Bar } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { obtenerResumenReportesApi } from '../../api/reportes.api';

const periodos = [{ id: 'hoy', nombre: 'Hoy' }, { id: 'semana', nombre: 'Semana' }, { id: 'mes', nombre: 'Mes' }, { id: 'ano', nombre: 'Año' }];
const moneda = valor => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor || 0);
const entero = valor => new Intl.NumberFormat('es-PE').format(valor || 0);
const indicadores = [
  ['ingresosValidados', 'Cobros validados', 'S/', Wallet, 'emerald'],
  ['egresosCaja', 'Egresos registrados', 'S/', Receipt, 'rose'],
  ['saldoOperativoParcial', 'Saldo operativo parcial', 'S/', TrendingUp, 'sky'],
  ['bidonesEntregadosRegistrados', 'Bidones entregados registrados', 'u', Package, 'indigo'],
  ['pedidosEmitidos', 'Pedidos emitidos', 'u', BarChart3, 'amber'],
  ['clientesConPedidos', 'Clientes con pedidos', 'u', Users, 'violet'],
];
const colores = { ingresos: '#059669', gastos: '#f43f5e', bidones: '#0284c7', pedidos: '#7c3aed' };

function Tarjeta({ item, data }) {
  const [clave, titulo, unidad, Icono] = item;
  const cifra = data?.[clave];
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{titulo}</span>
        <Icono className="w-5 h-5 text-sky-600 shrink-0" />
      </div>
      <p className="text-2xl font-black text-slate-900 mt-3 break-words">{unidad === 'S/' ? moneda(cifra) : entero(cifra)}</p>
    </div>
  );
}
function Grafico({ titulo, data, keys }) {
  return <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm min-w-0">
    <h2 className="font-black text-slate-800 mb-5">{titulo}</h2>
    {data.length === 0 ? <p className="text-sm text-slate-500 py-12 text-center">Sin operaciones registradas en este periodo.</p> :
      <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="fecha" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 11 }} width={55} />
          <Tooltip formatter={(value, name) => [name === 'Ingresos' || name === 'Gastos' ? moneda(value) : entero(value), name]} />
          <Legend />
          {keys.map(({ key, nombre }) => <Bar key={key} name={nombre} dataKey={key} fill={colores[key]} radius={[4, 4, 0, 0]} />)}
        </BarChart>
      </ResponsiveContainer></div>}
  </section>;
}

export default function EstadisticasPlantaPage() {
  const { token } = useAuth();
  const [periodo, setPeriodo] = useState('mes');
  const [recarga, setRecarga] = useState(0);
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const abort = new AbortController();
    if (!token) { setError('Inicia sesión para ver reportes.'); setCargando(false); setData(null); return () => abort.abort(); }
    setCargando(true); setError(''); setData(null);
    obtenerResumenReportesApi(token, periodo, abort.signal)
      .then(res => { if (!abort.signal.aborted) setData(res); })
      .catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setCargando(false); });
    return () => abort.abort();
  }, [token, periodo, recarga]);
  const series = useMemo(() => data?.serie || [], [data]);
  return (
    <div className="max-w-7xl mx-auto p-5 md:p-8 space-y-6 print:p-0">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div><h1 className="text-2xl md:text-3xl font-black text-slate-900">Estadísticas y Reportes</h1>
          <p className="text-sm text-slate-500 mt-1">Indicadores de StarLife consultados desde PostgreSQL · información de solo lectura</p></div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select aria-label="Periodo del reporte" value={periodo} onChange={e => setPeriodo(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl py-2 px-3 text-sm font-bold">
            {periodos.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
          <button onClick={() => setRecarga(x => x + 1)} className="flex gap-2 items-center bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"><RefreshCw className="w-4 h-4"/> Actualizar</button>
          <button disabled={!data || cargando} onClick={() => window.print()} className="flex gap-2 items-center bg-sky-600 text-white rounded-xl px-3 py-2 text-sm font-bold disabled:opacity-50"><Printer className="w-4 h-4"/> Imprimir</button>
        </div>
      </header>
      {cargando && <p role="status" className="bg-white border border-slate-200 rounded-xl p-4 text-slate-600">Consultando indicadores reales...</p>}
      {error && <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 flex gap-3 items-start"><AlertTriangle className="w-5 h-5"/><div><strong>No se pudo cargar el reporte.</strong><p>{error}</p></div></div>}
      {data && !cargando && !error && <>
        <p className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl px-4 py-3">Periodo: {data.desde} a {data.hastaExclusivo} (fin exclusivo). Datos de PostgreSQL, sin cifras simuladas.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{indicadores.map(x => <Tarjeta key={x[0]} item={x} data={data.indicadores}/>)}</div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Grafico titulo="Cobros validados y gastos de caja (S/)" data={series} keys={[{key:'ingresos',nombre:'Ingresos'},{key:'gastos',nombre:'Gastos'}]}/>
          <Grafico titulo="Bidones y pedidos registrados" data={series} keys={[{key:'bidones',nombre:'Bidones'},{key:'pedidos',nombre:'Pedidos'}]}/>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h2 className="font-black text-slate-800">Inventario actual</h2>
            <p className="text-sm text-slate-600 mt-2">Parque de bidones: <strong>{data.indicadores.parqueBidones == null ? 'Sin registro' : entero(data.indicadores.parqueBidones)}</strong> · Vacíos en planta: <strong>{data.indicadores.stockVacios == null ? '—' : entero(data.indicadores.stockVacios)}</strong> · Llenos en planta: <strong>{data.indicadores.stockLlenos == null ? '—' : entero(data.indicadores.stockLlenos)}</strong></p>
          </section>
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h2 className="font-black text-slate-800">Liquidaciones y caja del periodo</h2>
            <p className="text-sm text-slate-600 mt-2">Turnos abiertos/cerrados: <strong>{entero(data.indicadores.turnosCaja)}</strong> · Rutas liquidadas: <strong>{entero(data.indicadores.liquidacionesRegistradas)}</strong> · Efectivo rendido en rutas: <strong>{moneda(data.indicadores.efectivoLiquidadoRutas)}</strong></p>
          </section>
        </div>
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-950">
          <h2 className="font-black mb-2">Alcance de los indicadores</h2>
          <ul className="list-disc pl-5 space-y-1">{data.notas.map(n => <li key={n}>{n}</li>)}</ul>
          <p className="mt-2">No se realizan escrituras ni se calcula utilidad neta contable.</p>
        </section>
      </>}
    </div>
  );
}
