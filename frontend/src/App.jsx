import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RutaProtegida from './components/auth/RutaProtegida';
import LandingPage from './modules/landing/LandingPage';
import AuthPage from './modules/auth/AuthPage';
import LayoutCliente from './modules/cliente/LayoutCliente';
import PanelClientePage from './modules/cliente/PanelClientePage';
import FormularioPedidoPage from './modules/cliente/FormularioPedidoPage';
import HistorialPedidosPage from './modules/cliente/HistorialPedidosPage';
import LayoutPlanta from './modules/planta/LayoutPlanta';
import LayoutRepartidor from './modules/repartidor/LayoutRepartidor';
import RutaActivaPage from './modules/repartidor/pages/RutaActivaPage';
import RendicionTurnoPage from './modules/repartidor/pages/RendicionTurnoPage';
import SkeletonSeccionPlanta from './modules/planta/components/SkeletonSeccionPlanta';

// Carga directa para el flujo crítico de Caja
import CajaPage from './modules/planta/caja/CajaPlantaView';

// Carga perezosa (Code-Splitting) para las demás secciones de Planta
const DespachoPage = lazy(() => import('./modules/planta/despacho/DespachoPage'));
const InventarioPage = lazy(() => import('./modules/planta/inventario/InventarioPage'));
const ClientesPage = lazy(() => import('./modules/planta/clientes/ClientesPage'));
const ReportesPage = lazy(() => import('./modules/planta/reportes/ReportesPage'));
import ConfiguracionPage from './modules/planta/configuracion/ConfiguracionPage';
const CatalogoKpiShowcase = lazy(() => import('./modules/planta/catalogo-kpi/CatalogoKpiShowcase'));

export default function App() {
    return (
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
                <Routes>
                    {/* Rutas Públicas */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<AuthPage modoInicial="login" />} />
                    <Route path="/registro" element={<AuthPage modoInicial="registro" />} />

                    {/* Módulo Privado del Cliente B2B */}
                    <Route path="/cliente" element={<LayoutCliente />}>
                        <Route index element={<PanelClientePage />} />
                        <Route path="nuevo-pedido" element={<FormularioPedidoPage />} />
                        <Route path="historial" element={<HistorialPedidosPage />} />
                    </Route>

                    {/* Módulo Planta / Operaciones */}
                    <Route
                        path="/planta"
                        element={
                            <RutaProtegida rolesPermitidos={['ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO']}>
                                <LayoutPlanta />
                            </RutaProtegida>
                        }
                    >
                        {/* Redirección Canónica por defecto */}
                        <Route index element={<Navigate to="/planta/caja" replace />} />

                        {/* 1. Caja y Finanzas */}
                        <Route path="caja" element={<CajaPage />} />

                        {/* 2. Despacho y Logística */}
                        <Route
                            path="despacho"
                            element={
                                <RutaProtegida rolesPermitidos={['ADMINISTRADOR', 'SUPERVISOR_PLANTA']}>
                                    <Suspense fallback={<SkeletonSeccionPlanta seccion="despacho" />}>
                                        <DespachoPage />
                                    </Suspense>
                                </RutaProtegida>
                            }
                        />

                        {/* 3. Control de Inventario */}
                        <Route
                            path="inventario"
                            element={
                                <RutaProtegida rolesPermitidos={['ADMINISTRADOR', 'SUPERVISOR_PLANTA']}>
                                    <Suspense fallback={<SkeletonSeccionPlanta seccion="inventario" />}>
                                        <InventarioPage />
                                    </Suspense>
                                </RutaProtegida>
                            }
                        />

                        {/* 4. Clientes B2B */}
                        <Route
                            path="clientes"
                            element={
                                <Suspense fallback={<SkeletonSeccionPlanta seccion="clientes" />}>
                                    <ClientesPage />
                                </Suspense>
                            }
                        />

                        {/* 5. Reportes y Métricas */}
                        <Route
                            path="reportes"
                            element={
                                <Suspense fallback={<SkeletonSeccionPlanta seccion="reportes" />}>
                                    <ReportesPage />
                                </Suspense>
                            }
                        />
                        {/* Alias retrocompatible */}
                        <Route path="estadisticas" element={<Navigate to="/planta/reportes" replace />} />

                        {/* 6. Configuración */}
                        <Route
                            path="configuracion"
                            element={
                                <Suspense fallback={<SkeletonSeccionPlanta seccion="configuracion" />}>
                                    <ConfiguracionPage />
                                </Suspense>
                            }
                        />

                        {/* Catálogo de Modelos de Fondo para KPIs */}
                        <Route
                            path="catalogo-kpi"
                            element={
                                <Suspense fallback={<SkeletonSeccionPlanta seccion="reportes" />}>
                                    <CatalogoKpiShowcase />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* Módulo Repartidor / Hoja de Ruta Móvil */}
                    <Route
                        path="/reparto"
                        element={
                            <RutaProtegida rolesPermitidos={['CHOFER', 'ADMINISTRADOR']}>
                                <LayoutRepartidor />
                            </RutaProtegida>
                        }
                    >
                        <Route index element={<RutaActivaPage />} />
                        <Route path="rendicion" element={<RendicionTurnoPage />} />
                        <Route path="*" element={<Navigate to="/reparto" replace />} />
                    </Route>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
