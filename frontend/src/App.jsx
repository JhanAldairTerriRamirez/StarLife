import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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

                    {/* Módulo Planta / Operaciones (6 Secciones Canónicas con control de rol) */}
                    <Route element={<RequirePlanta />}>
                        <Route path="/planta" element={<LayoutPlanta />}>
                            {/* Redirección Canónica */}
                            <Route index element={<Navigate to="/planta/caja" replace />} />

                            {/* 1. Caja y Finanzas */}
                            <Route path="caja" element={<CajaPage />} />

                            {/* 2. Despacho y Logística (ADMIN / SUPERVISOR / CAJERO) */}
                            <Route
                                element={
                                    <RequireRole
                                        roles={['ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO']}
                                        mensajeRestringido="Despacho de rutas está restringido al personal de Planta."
                                    />
                                }
                            >
                                <Route
                                    path="despacho"
                                    element={
                                        <Suspense fallback={<SkeletonSeccionPlanta seccion="despacho" />}>
                                            <DespachoPage />
                                        </Suspense>
                                    }
                                />
                            </Route>

                            {/* 3. Control de Inventario (ADMIN / SUPERVISOR / CAJERO) */}
                            <Route
                                element={
                                    <RequireRole
                                        roles={['ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO']}
                                        mensajeRestringido="Control de Inventario está restringido al personal autorizado de Planta."
                                    />
                                }
                            >
                                <Route
                                    path="inventario"
                                    element={
                                        <Suspense fallback={<SkeletonSeccionPlanta seccion="inventario" />}>
                                            <InventarioPage />
                                        </Suspense>
                                    }
                                />
                            </Route>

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
                            <Route index element={<RutaActivaPage />} />
                            <Route path="rendicion" element={<RendicionTurnoPage />} />
                            <Route path="*" element={<Navigate to="/reparto" replace />} />
                        </Route>
                    </Route>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
