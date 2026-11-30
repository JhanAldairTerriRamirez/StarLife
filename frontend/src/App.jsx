import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import LandingPage from './modules/landing/LandingPage';
import AuthPage from './modules/auth/AuthPage';
import LayoutCliente from './modules/cliente/LayoutCliente';
import PanelClientePage from './modules/cliente/PanelClientePage';
import FormularioPedidoPage from './modules/cliente/FormularioPedidoPage';
import HistorialPedidosPage from './modules/cliente/HistorialPedidosPage';
import LayoutPlanta from './modules/planta/LayoutPlanta';
import RequirePlanta from './components/RequirePlanta';
import RequireRole from './components/RequireRole';
import InventarioPlantaPage from './modules/planta/InventarioPlantaPage';
import CajaPlantaPage from './modules/planta/CajaPlantaPage';
import EstadisticasPlantaPage from './modules/planta/EstadisticasPlantaPage';
import LayoutRepartidor from './modules/repartidor/LayoutRepartidor';
import RepartidorRutaPage from './modules/repartidor/RepartidorRutaPage';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Rutas Públicas */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<AuthPage modoInicial="login" />} />
                    <Route path="/registro" element={<AuthPage modoInicial="registro" />} />

                    {/* Módulo Privado del Cliente B2B */}
                    <Route
                        element={
                            <RequireRole
                                roles={['CLIENTE_B2B', 'ADMINISTRADOR']}
                                mensajeRestringido="Acceso restringido al portal de clientes B2B. Tu usuario no tiene permisos para este módulo."
                            />
                        }
                    >
                        <Route path="/cliente" element={<LayoutCliente />}>
                            <Route index element={<PanelClientePage />} />
                            <Route path="nuevo-pedido" element={<FormularioPedidoPage />} />
                            <Route path="historial" element={<HistorialPedidosPage />} />
                        </Route>
                    </Route>

                    {/* Planta: requiere autenticación y rol autorizado */}
                    <Route element={<RequirePlanta />}>
                        <Route path="/planta" element={<LayoutPlanta />}>
                            <Route index element={<CajaPlantaPage />} />
                            <Route path="caja" element={<CajaPlantaPage />} />
                            <Route path="inventario" element={<InventarioPlantaPage />} />
                            <Route path="estadisticas" element={<EstadisticasPlantaPage />} />
                        </Route>
                    </Route>

                    {/* Módulo Repartidor / Hoja de Ruta Móvil */}
                    <Route
                        element={
                            <RequireRole
                                roles={['CHOFER', 'ADMINISTRADOR']}
                                mensajeRestringido="Acceso restringido al módulo de reparto. Tu usuario no tiene permisos para operar rutas."
                            />
                        }
                    >
                        <Route path="/reparto" element={<LayoutRepartidor />}>
                            <Route index element={<RepartidorRutaPage />} />
                        </Route>
                    </Route>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
