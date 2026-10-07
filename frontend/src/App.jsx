import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './paginas/Landing';
import Login from './paginas/Login';
import Registro from './paginas/Registro';
import LayoutCliente from './componentes/estructura/LayoutCliente';
import PanelCliente from './paginas/PanelCliente';
import FormularioPedido from './paginas/FormularioPedido';
import HistorialPedidos from './paginas/HistorialPedidos';
import LayoutPlanta from './componentes/estructura/LayoutPlanta';
import InventarioPlanta from './paginas/InventarioPlanta';
import CajaPlanta from './paginas/CajaPlanta';
import EstadisticasPlanta from './paginas/EstadisticasPlanta';
import LayoutRepartidor from './componentes/estructura/LayoutRepartidor';
import RepartidorRuta from './paginas/RepartidorRuta';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Rutas Públicas */}
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/registro" element={<Registro />} />

                {/* Módulo Privado del Cliente B2B */}
                <Route path="/cliente" element={<LayoutCliente />}>
                    <Route index element={<PanelCliente />} />
                    <Route path="nuevo-pedido" element={<FormularioPedido />} />
                    <Route path="historial" element={<HistorialPedidos />} />
                </Route>

                {/* Módulo Planta / Operaciones */}
                <Route path="/planta" element={<LayoutPlanta />}>
                    <Route index element={<CajaPlanta />} />
                    <Route path="caja" element={<CajaPlanta />} />
                    <Route path="inventario" element={<InventarioPlanta />} />
                    <Route path="estadisticas" element={<EstadisticasPlanta />} />
                </Route>

                {/* Módulo Repartidor / Hoja de Ruta Móvil */}
                <Route path="/reparto" element={<LayoutRepartidor />}>
                    <Route index element={<RepartidorRuta />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}