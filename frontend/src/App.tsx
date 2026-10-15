import { useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Briefcase,
  ChevronRight,
  Plus,
  ShieldCheck
} from 'lucide-react';

import { AppProvider, useAppContext } from './context/AppContext';
import LoginView from './views/LoginView';
import BuscadorView from './views/BuscadorView';
import EmpresaView from './views/EmpresaView';
import OfertasView from './views/OfertasView';
import ConsejeroView from './views/ConsejeroView';
import LandingView from './views/LandingView';
import { ConsejeroDashboard } from './components/ConsejeroDashboard';
import EstadisticaView from './views/EstadisticaView';
import AdminView from './views/AdminView';
import EventosView from './views/EventosView';
import ReportesView from './views/ReportesView';
import TalonControlPrintView from './views/TalonControlPrintView';
import BuzonBueView from './views/BuzonBueView';
import { AtencionCiudadanaView } from './views/AtencionCiudadanaView';
import { BuscadorOtpLoginForm } from './components/BuscadorOtpLoginForm';
import { AdminOtpLoginForm } from './components/AdminOtpLoginForm';
import { api } from './services/api';
import { NotificacionesWidget } from './components/NotificacionesWidget';
import { BuscadorSearchSelector } from './components/BuscadorSearchSelector';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { NuevoBuscadorModal } from './components/NuevoBuscadorModal';
import { AyudaModal } from './components/AyudaModal';
import { PoliticasModal } from './components/PoliticasModal';

function AppContent() {
  const {
    token,
    userInfo,
    activeRole,
    handleRoleSwitch,
    showLoginModal,
    setShowLoginModal,
    loginForm,
    setLoginForm,
    loginError,
    setLoginError,
    loginLoading,
    handleLoginSubmit,
    handleBuscadorOtpSuccess,
    handleAdminOtpSuccess,
    handleLogout,
    showNewCitaModal,
    setShowNewCitaModal,
    citaForm,
    setCitaForm,
    buscadorSearch,
    setBuscadorSearch,
    availableCounselors,
    centrosAtencion,
    programasCitas,
    eventosCitas,
    origenesCitas,
    estatusCitas,
    handleSearchBuscadores,
    handleCreateCitaSubmit,
    currentSession,
    handleFinalizeAttention,
    seekerProfile,
    buscadorSearchResults,
    setBuscadorSearchResults,
    handleNavigateToManageBuscador,
    empresaTab,
    setEmpresaTab
  } = useAppContext();

  const [showNuevoBuscadorModal, setShowNuevoBuscadorModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showAyudaModal, setShowAyudaModal] = useState(false);
  const [showPoliticasModal, setShowPoliticasModal] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  // Sync activeRole changes with browser routes, but only on actual changes, not on mount
  const lastRole = useRef(activeRole);
  useEffect(() => {
    if (activeRole !== lastRole.current) {
      lastRole.current = activeRole;
      
      if (activeRole === 'VISITOR') {
        navigate('/');
        return;
      }

      // Solo redirigir automáticamente al dashboard del rol si el usuario está en la pantalla de login (/)
      // Esto evita que el usuario sea expulsado de otras pantallas válidas como /eventos si el contexto se actualiza
      if (location.pathname === '/' || location.pathname === '') {
        if (activeRole === 'BUSCADOR') {
          navigate('/buscador');
        } else if (activeRole === 'EMPRESA') {
          navigate('/empresa');
        } else if (activeRole === 'CONSEJERO') {
          navigate('/consejero');
        } else if (activeRole === 'ESTADISTICA') {
          navigate('/estadistica');
        } else if (activeRole === 'ADMIN') {
          navigate('/admin');
        } else if (activeRole === 'CALL_CENTER') {
          navigate('/callcenter');
        }
      }
    }
  }, [activeRole, navigate, location.pathname]);

  return (
    <div className="min-h-screen bg-white text-gob-text flex flex-col font-sans relative">

      {/* 1. CABECERA PREMIUM GOB.MX V3 (Rojo/Vino #6f1827) */}
      <div className="bg-[#6f1827] text-white px-6 py-3 flex flex-col md:flex-row justify-between items-center gap-4 relative z-50 shadow-md">

        {/* Left/Center: Logo and Nav Spacer */}
        <div className="flex-1 flex items-center justify-start gap-3">
          <nav className="flex flex-wrap items-center gap-1 bg-black/15 p-1 rounded-lg border border-white/10 backdrop-blur-sm shadow-lg">
            {/* Botón de INICIO explícito */}
            <button
              onClick={() => {
                if (!token) return; // Si no está logueado, está en login, no hace nada extra
                navigate('/');
              }}
              className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/' && activeRole !== 'VISITOR'
                ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
            >
              {(location.pathname === '/' && activeRole !== 'VISITOR') && (
                <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
              )}
              Inicio
            </button>

            {/* Botón de Buscador */}
            {!userInfo?.rol?.includes('CALL CENTER') && (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'BUSCADOR') && (
              <button
                onClick={() => {
                  if (activeRole !== 'BUSCADOR') {
                    handleRoleSwitch('BUSCADOR');
                  }
                  navigate('/buscador');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/buscador'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/buscador' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Buscador
              </button>
            )}

            {/* Botón de Empresa */}
            {!userInfo?.rol?.includes('CALL CENTER') && (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'EMPRESA') && (
              <button
                onClick={() => {
                  if (activeRole !== 'EMPRESA') {
                    handleRoleSwitch('EMPRESA');
                  }
                  navigate('/empresa');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/empresa'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/empresa' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Empresa
              </button>
            )}
            {/* Botón de Panel de Atención (Bandeja Consejero) */}
            {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || hasPermission('PANEL_ATENCION') || (userInfo?.rol?.includes('CONSEJERO') && !userInfo?.rol?.includes('CALL CENTER'))) && (
              <button
                onClick={() => {
                  if (activeRole !== 'CONSEJERO') {
                    handleRoleSwitch('CONSEJERO');
                  }
                  navigate('/consejero');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/consejero'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/consejero' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Panel de Atención
              </button>
            )}

            {/* Botón de Call Center */}
            {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || userInfo?.rol?.includes('CALL CENTER')) && (
              <button
                onClick={() => {
                  if (activeRole !== 'CALL_CENTER') {
                    handleRoleSwitch('CALL_CENTER');
                  }
                  navigate('/callcenter');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/callcenter'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/callcenter' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Call Center
              </button>
            )}

            {/* Botón de Panel Estadística */}
            {!userInfo?.rol?.includes('CALL CENTER') && (userInfo?.idRol === 1 || (userInfo?.idRol ?? 0) >= 2 || userInfo?.rol?.includes('CONSEJERO') || userInfo?.rol === 'OPERADOR OFICINA' || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'ESTADISTICA' || userInfo?.rol === 'CONSULTOR') && (
              <button
                onClick={() => {
                  if (activeRole !== 'ESTADISTICA') {
                    handleRoleSwitch('ESTADISTICA');
                  }
                  navigate('/estadistica');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/estadistica'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/estadistica' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Estadística
              </button>
            )}
            {/* Botón de Eventos (Visible para todos autenticados excepto Call Center) */}
            {!userInfo?.rol?.includes('CALL CENTER') && (
              <button
                onClick={() => {
                navigate('/eventos');
              }}
              className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/eventos'
                ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
            >
              {location.pathname === '/eventos' && (
                <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
              )}
              Eventos
              </button>
            )}

            {/* Botón de Reportes (Gama completa con exportación a Excel) */}
            {token && !userInfo?.rol?.includes('CALL CENTER') && (hasPermission('VER_REPORTES') || hasPermission('REPORTE_ATENCION')) && (
              <button
                onClick={() => {
                  navigate('/reportes');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/reportes'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/reportes' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Reportes
              </button>
            )}


            {/* Botón de Panel Admin (Solo Administradores) */}
            {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') && (
              <button
                onClick={() => {
                  if (activeRole !== 'ADMIN') {
                    handleRoleSwitch('ADMIN');
                  }
                  navigate('/admin');
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/admin'
                  ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
              >
                {location.pathname === '/admin' && (
                  <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                )}
                Panel Admin
              </button>
            )}
              {token && activeRole === 'ADMIN' && (
                <button
                  onClick={() => {
                    navigate('/buzonbue');
                  }}
                  className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname === '/buzonbue'
                    ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                >
                  Buzón BUE
                </button>
              )}
              {/* Botón de Atención Ciudadana */}
              {token && (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || hasPermission('ATENCION_CIUDADANA')) && (
                <button
                  onClick={() => {
                    navigate('/atencion-ciudadana');
                  }}
                  className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${location.pathname.includes('/atencion-ciudadana')
                    ? 'bg-white text-[#6f1827] shadow-md scale-[1.02]'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                >
                  {location.pathname.includes('/atencion-ciudadana') && (
                    <span className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-[#bc955c] rounded-t-sm" />
                  )}
                  Atención Ciudadana
                </button>
              )}
          </nav>
        </div>

        {/* Right: Operational controls and User Info */}
        <div className="w-full md:w-auto flex flex-wrap items-center justify-center md:justify-end gap-5 text-xs font-semibold">
          {/* Finalizar Atención */}
          <button
            disabled={!currentSession}
            onClick={() => {
              if (currentSession) {
                handleFinalizeAttention(currentSession.citaId);
              }
            }}
            className={`flex flex-col items-center justify-center transition-colors group cursor-pointer ${currentSession ? 'hover:text-white/80' : 'opacity-40 cursor-not-allowed'
              }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-[9px] font-bold tracking-tight uppercase">Finalizar atención</span>
          </button>

          {/* Vertical Divider */}
          <div className="hidden sm:block h-8 w-px bg-white/30 mx-1"></div>

          {/* Profile Section */}
          {token ? (
            <div className="flex items-center gap-3">
              {/* Avatar Icon */}
              <div className="h-9 w-9 rounded-full bg-[#bc955c]/20 flex items-center justify-center border border-[#bc955c]/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              {/* Notificaciones & Username / Logout */}
              <div className="flex items-center gap-4">
                <NotificacionesWidget />
                
                <div className="flex flex-col text-left">
                <span className="text-xs font-extrabold uppercase tracking-wide leading-none">{userInfo?.nombre || 'Operador'}</span>
                {userInfo?.rol && (
                  <span className="text-[9px] text-[#bc955c] font-bold uppercase tracking-wider mt-0.5 leading-none line-clamp-1 max-w-[200px]" title={userInfo.rol}>
                    {userInfo.rol}
                  </span>
                )}
                <button
                  onClick={() => handleRoleSwitch('VISITOR')}
                  className="text-[10px] text-white/80 hover:text-white underline font-semibold transition-colors mt-1.5 bg-transparent border-none p-0 cursor-pointer text-left"
                >
                  Cerrar sesión
                </button>
              </div>
            </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Franja Dorada Federal (#BC955C) */}
      <div className="gob-stripe"></div>

      {/* BREADCRUMBS OFICIALES (Migas de Pan) */}
      <div className="bg-[#f5f5f7] border-b border-gob-border px-6 py-2">
        <div className="w-full text-[10px] sm:text-xs text-slate-500 flex items-center gap-1.5 font-medium">
          <Link to="/" className="hover:text-gob-wine">Inicio</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to="/" className="hover:text-gob-wine">Trámites</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-800 font-semibold">SIVILAB - Bolsa de Trabajo</span>
        </div>
      </div>

      {/* 2. SUBHEADER DE LA APLICACIÓN SIVILAB */}
      <header className="bg-white border-b border-gob-border px-6 py-5 shadow-sm">
        <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#9d2449] p-2.5 rounded border border-[#bc955c]/20">
              <Briefcase className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-left">
                <span className="text-2xl font-extrabold tracking-tight text-[#611232]">
                  SIVILAB
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#bc955c]/15 text-[#a57f2c] border border-[#bc955c]/30 uppercase tracking-wider font-mono">
                  v3.0
                </span>
              </div>
              <span className="text-[10px] block text-slate-500 font-bold uppercase tracking-wider text-left">
                Sistema de Información de Vinculación Laboral
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-6 py-8 relative z-10">
        <Routes>
          <Route path="/" element={
            token ? <LandingView /> : <LoginView />
          } />
          <Route path="/atencion-ciudadana" element={
            token && (hasPermission('ATENCION_CIUDADANA') || userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') ? <AtencionCiudadanaView /> : <Navigate to="/" replace />
          } />
          <Route path="/buscador" element={token && activeRole === 'BUSCADOR' ? <BuscadorView /> : <Navigate to="/" replace />} />
          <Route path="/empresa" element={
            token && activeRole === 'EMPRESA' ? (
              <div className="space-y-6 animate-fade-in">
                {/* Institutional Recruiter Console Navigation Tabs */}
                <div className="flex border-b border-gob-border gap-2 pb-px bg-[#f5f5f7] p-2 rounded-t border-t border-x border-gob-border text-left">
                  <button
                    onClick={() => setEmpresaTab('ofertas')}
                    className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-md cursor-pointer relative ${empresaTab === 'ofertas'
                      ? 'bg-[#6f1827] text-white shadow-sm'
                      : 'text-slate-655 hover:bg-slate-200/60 hover:text-slate-800'
                      }`}
                  >
                    Mis Ofertas Laborales
                  </button>
                  <button
                    onClick={() => setEmpresaTab('perfil')}
                    className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-md cursor-pointer relative ${empresaTab === 'perfil'
                      ? 'bg-[#6f1827] text-white shadow-sm'
                      : 'text-slate-655 hover:bg-slate-200/60 hover:text-slate-800'
                      }`}
                  >
                    Datos de la Empresa
                  </button>
                </div>

                {/* Dynamically Switch Views */}
                {empresaTab === 'ofertas' ? <OfertasView /> : <EmpresaView />}
              </div>
            ) : (
              <Navigate to="/" replace />
            )
          } />
          <Route path="/consejero" element={token && (activeRole === 'CONSEJERO' || hasPermission('PANEL_ATENCION')) ? <ConsejeroView /> : <Navigate to="/" replace />} />
          <Route path="/callcenter" element={token && activeRole === 'CALL_CENTER' ? <ConsejeroView /> : <Navigate to="/" replace />} />
          <Route path="/estadistica" element={token && activeRole === 'ESTADISTICA' ? <EstadisticaView /> : <Navigate to="/" replace />} />
          <Route path="/eventos" element={token ? <EventosView /> : <Navigate to="/" replace />} />
          <Route path="/reportes" element={token && (hasPermission('VER_REPORTES') || hasPermission('REPORTE_ATENCION')) ? <ReportesView /> : <Navigate to="/" replace />} />
          <Route path="/admin" element={token && activeRole === 'ADMIN' ? <AdminView /> : <Navigate to="/" replace />} />
          <Route path="/buzonbue" element={token && activeRole === 'ADMIN' ? <BuzonBueView /> : <Navigate to="/" replace />} />
          <Route path="/imprimir-talon/:id" element={<TalonControlPrintView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>



      {/* MODAL AGENDAR CITA */}
      {showNewCitaModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in text-slate-800 text-left">
          <div className="bg-white rounded-xl shadow-2xl border-0 max-w-2xl w-full relative overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header con Gradiente Institucional */}
            <div className="bg-gradient-to-r from-[#611232] to-[#bc955c] p-5 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2.5">
                <div className="bg-white/20 p-1.5 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                {activeRole === 'BUSCADOR' ? 'Agendar Nueva Cita' : 'Registrar Cita Externa'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewCitaModal(false);
                  setBuscadorSearch('');
                  setBuscadorSearchResults([]);
                }}
                className="text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition-colors cursor-pointer"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Formulario scrolleable */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
              <form onSubmit={handleCreateCitaSubmit} className="space-y-5 text-xs font-semibold">

                {/* Vista Consejero o Call Center: Buscar y Seleccionar un Solicitante */}
                {(activeRole === 'CONSEJERO' || activeRole === 'CALL_CENTER') && (
                  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 block">Buscar Solicitante de Empleo</label>
                      <button
                        type="button"
                        onClick={() => setShowNuevoBuscadorModal(true)}
                        className="text-white bg-[#611232] hover:bg-[#7e1c3a] font-extrabold text-[9px] uppercase tracking-wider px-2.5 py-1 rounded cursor-pointer transition-all flex items-center gap-1 shadow-sm"
                      >
                        <Plus className="w-3 h-3" />
                        Nuevo Buscador
                      </button>
                    </div>
                    {citaForm.buscadorId === 0 ? (
                      <BuscadorSearchSelector
                        placeholder="Escriba Nombre(s), Apellidos, CURP o Folio para buscar..."
                        showRecent={true}
                        onSelect={(seeker) => {
                          setCitaForm({ ...citaForm, buscadorId: seeker.id || seeker.cveSolicitante });
                        }}
                      />
                    ) : null}
                    {citaForm.buscadorId > 0 && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-lg flex justify-between items-center text-xs font-bold shadow-2xs mt-2">
                        <div className="flex items-center gap-2.5">
                          <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span>Solicitante seleccionado correctamente.</span>
                          <button
                            type="button"
                            onClick={() => {
                              handleNavigateToManageBuscador(citaForm.buscadorId);
                              setShowNewCitaModal(false);
                            }}
                            className="bg-[#175247] hover:bg-[#0f3830] text-white text-[9px] uppercase tracking-wider px-3 py-1.5 rounded transition-all cursor-pointer shadow-sm ml-2"
                          >
                            Gestionar Perfil
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCitaForm({ ...citaForm, buscadorId: 0 });
                            setBuscadorSearch('');
                          }}
                          className="text-emerald-700 hover:text-emerald-950 font-extrabold underline cursor-pointer px-2"
                        >
                          Cambiar
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Vista Buscador: Mostrar información de su propio perfil pre-cargado */}
                {activeRole === 'BUSCADOR' && seekerProfile && (
                  <div className="bg-white p-4 border border-slate-200 rounded-xl shadow-sm flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cita para el Solicitante:</span>
                    <span className="font-extrabold text-slate-800 text-sm">
                      {seekerProfile.nombre} {seekerProfile.paterno} {seekerProfile.materno}
                    </span>
                    <span className="font-mono text-slate-500 text-xs">CURP: {seekerProfile.curp}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* 1. Centro de Atención */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Centro de Atención</label>
                    <select
                      value={citaForm.cveUnOperativa}
                      onChange={(e) => setCitaForm({ ...citaForm, cveUnOperativa: Number(e.target.value) })}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] bg-white text-slate-700 shadow-2xs transition-all"
                      required
                    >
                      {centrosAtencion.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.nombre}</option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Programa */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Programa</label>
                    <select
                      value={citaForm.cveTipoCita}
                      onChange={(e) => setCitaForm({ ...citaForm, cveTipoCita: Number(e.target.value) })}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] bg-white text-slate-700 shadow-2xs transition-all"
                      required
                    >
                      {programasCitas.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.descripcion}</option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Fecha Cita */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Fecha de la Cita</label>
                    <input
                      type="date"
                      value={citaForm.fecha}
                      onChange={(e) => setCitaForm({ ...citaForm, fecha: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] text-slate-700 bg-white font-sans shadow-2xs transition-all"
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  {/* 4. Consejero */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Consejero Asignado</label>
                    <select
                      value={citaForm.cveUserConsejero}
                      onChange={(e) => setCitaForm({ ...citaForm, cveUserConsejero: Number(e.target.value) })}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] bg-white text-slate-700 shadow-2xs transition-all"
                    >
                      {availableCounselors.length > 0 ? (
                        <>
                          <option value="0">-- Seleccione Consejero --</option>
                          {availableCounselors.map((c: any) => (
                            <option key={c.id} value={c.id}>{c.nombre}</option>
                          ))}
                        </>
                      ) : (
                        <option value="0">Sin consejeros disponibles</option>
                      )}
                    </select>
                  </div>

                  {/* 5. Origen Cita */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Modalidad u Origen</label>
                    <select
                      value={citaForm.cveOrigen}
                      onChange={(e) => setCitaForm({ ...citaForm, cveOrigen: Number(e.target.value) })}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] bg-white text-slate-700 shadow-2xs transition-all"
                      required
                    >
                      {origenesCitas.map((o: any) => (
                        <option key={o.id} value={o.id}>{o.descripcion}</option>
                      ))}
                    </select>
                  </div>

                  {/* 6. Estatus */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Estatus Inicial</label>
                    <select
                      value={citaForm.cveEstatus}
                      onChange={(e) => setCitaForm({ ...citaForm, cveEstatus: Number(e.target.value) })}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] bg-white text-slate-700 shadow-2xs transition-all"
                      required
                    >
                      {estatusCitas.map((es: any) => (
                        <option key={es.id} value={es.id}>{es.descripcion}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Zona de Eventos */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="modalChkEvento"
                      checked={citaForm.chkEvento === 1}
                      onChange={(e) => setCitaForm({ ...citaForm, chkEvento: e.target.checked ? 1 : 0, cveEvento: e.target.checked ? (eventosCitas[0]?.id || 0) : 0 })}
                      className="h-4 w-4 text-[#611232] border-slate-300 rounded focus:ring-[#611232] cursor-pointer"
                    />
                    <label htmlFor="modalChkEvento" className="text-slate-700 font-extrabold text-xs cursor-pointer select-none">La cita está vinculada a un evento especial</label>
                  </div>

                  <div className={`transition-all overflow-hidden ${citaForm.chkEvento === 1 ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0'}`}>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Seleccione el Evento</label>
                    <select
                      value={citaForm.cveEvento || 0}
                      onChange={(e) => setCitaForm({ ...citaForm, cveEvento: Number(e.target.value) })}
                      disabled={citaForm.chkEvento === 0}
                      className={`w-full p-2.5 border rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] text-slate-700 transition-all ${
                        citaForm.chkEvento === 0 ? 'bg-slate-50 border-dashed border-slate-200 text-slate-400' : 'bg-white border-slate-300 shadow-2xs'
                      }`}
                    >
                      <option value="0">-- Seleccione Evento --</option>
                      {eventosCitas.map((ev: any) => (
                        <option key={ev.id} value={ev.id}>{ev.descripcion}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 9. Seguimiento de Atención */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Observaciones o Seguimiento (Opcional)</label>
                    <div className="bg-white rounded-lg border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-1 focus-within:ring-[#bc955c] overflow-hidden shadow-2xs pb-2 [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:min-h-[120px] [&_.ql-editor]:text-xs [&_.ql-editor]:font-sans">
                      <textarea 
                          value={citaForm.observaciones}
                          onChange={(e) => setCitaForm({ ...citaForm, observaciones: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#bc955c] focus:border-[#bc955c]"
                          placeholder="Escriba aquí los comentarios adicionales para el consejero..."
                          rows={4}
                        />
                    </div>
                </div>

                {/* Botones de Acción */}
                <div className="flex justify-end gap-3 pt-5 border-t border-slate-200 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewCitaModal(false);
                      setBuscadorSearch('');
                      setBuscadorSearchResults([]);
                    }}
                    className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-800 font-extrabold text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg transition-all cursor-pointer shadow-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bg-[#611232] hover:bg-[#7e1c3a] text-white font-extrabold text-xs uppercase tracking-wider px-6 py-2.5 rounded-lg transition-all cursor-pointer shadow-md flex items-center gap-2"
                  >
                    <span>Confirmar Cita</span>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* LOGO BANNER (GOBIERNO DE MÉXICO, TRABAJO, SNE) */}
      <div className="bg-white py-6 border-t border-slate-200 mt-auto">
        <div className="w-full px-6 flex flex-col md:flex-row justify-center md:justify-between items-center gap-8">
          {/* Logo Izquierdo */}
          <div className="flex items-center">
            <img
              src={`${api.assetsUrl}/uploads/logos/logo_izq.png`}
              alt="Logo Institucional Izquierdo"
              className="h-16 md:h-20 object-contain"
            />
          </div>

          {/* Logo Derecho */}
          <div className="flex items-center">
            <img
              src={`${api.assetsUrl}/uploads/logos/logo_der.png`}
              alt="Logo Institucional Derecho"
              className="h-16 md:h-20 object-contain"
            />
          </div>
        </div>
      </div>

      {/* PIE DE PÁGINA PREMIUM (Rojo/Vino #6f1827) */}
      <footer className="bg-[#6f1827] text-white py-4 px-6 border-t border-white/10">
        <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold">
          {/* Links */}
          <div className="flex flex-wrap justify-center sm:justify-start gap-x-6 gap-y-2">
            <a href="#" className="hover:text-white/80 hover:underline transition-all">
              Servicio Nacional de Empleo
            </a>
            <button onClick={(e) => { e.preventDefault(); setShowPoliticasModal(true); }} className="hover:text-white/80 hover:underline transition-all outline-none">
              Políticas y condiciones
            </button>
            <button onClick={(e) => { e.preventDefault(); setShowPrivacyModal(true); }} className="hover:text-white/80 hover:underline transition-all outline-none">
              Aviso de privacidad
            </button>
          </div>

          {/* Help */}
          <div onClick={() => setShowAyudaModal(true)} className="flex items-center gap-1.5 hover:text-white/80 cursor-pointer transition-colors">
              <span>¿Necesitas ayuda?</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </footer>

      {showNuevoBuscadorModal && (
        <NuevoBuscadorModal
          onClose={() => setShowNuevoBuscadorModal(false)}
          onSuccess={(nuevoId) => {
            setShowNuevoBuscadorModal(false);
            // Optionally auto-select the new buscador for the cita form if needed:
            if (showNewCitaModal) {
              setCitaForm(prev => ({ ...prev, buscadorId: nuevoId }));
            }
          }}
        />
      )}

      {showAyudaModal && (
        <AyudaModal onClose={() => setShowAyudaModal(false)} />
      )}

      {showPoliticasModal && (
        <PoliticasModal onClose={() => setShowPoliticasModal(false)} />
      )}

      {showPrivacyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="bg-[#f5f5f7] rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col relative animate-fade-in">
            <div className="bg-gradient-to-r from-[#611232] to-[#7a163e] p-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-[#bc955c]" />
                <h2 className="text-2xl font-black text-white">Avisos de Privacidad</h2>
              </div>
              <button onClick={() => setShowPrivacyModal(false)} className="text-white/80 hover:text-white font-bold text-sm tracking-widest outline-none">
                CERRAR ✕
              </button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white border-l-4 border-[#611232] shadow-md hover:shadow-lg transition-all p-8 rounded-r-xl flex flex-col justify-between">
                  <div>
                    <p className="text-[#bc955c] text-xs font-bold uppercase tracking-widest mb-3">Aviso de Privacidad</p>
                    <h3 className="text-slate-800 font-extrabold text-sm mb-4 leading-relaxed">
                      PERSONAS BUSCADORAS DE TRABAJO EN EL SERVICIO NACIONAL DE EMPLEO
                    </h3>
                    <p className="text-slate-600 text-sm mb-8 leading-relaxed">
                      Si deseas conocer nuestros avisos de privacidad, simplificado e integral, los podrás consultar en el portal oficial.
                    </p>
                  </div>
                  <a 
                    href="https://www.gob.mx/stps/documentos/programa-de-apoyo-al-empleo" 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-[#611232] font-bold text-xs py-3 px-6 rounded-lg transition-colors border border-slate-200 w-full uppercase tracking-wider"
                  >
                    Consultar Aviso
                  </a>
                </div>

                <div className="bg-white border-l-4 border-[#bc955c] shadow-md hover:shadow-lg transition-all p-8 rounded-r-xl flex flex-col justify-between">
                  <div>
                    <p className="text-[#bc955c] text-xs font-bold uppercase tracking-widest mb-3">Aviso de Privacidad</p>
                    <h3 className="text-slate-800 font-extrabold text-sm mb-4 leading-relaxed">
                      PERSONAS EMPLEADORAS: FÍSICAS CON ACTIVIDAD EMPRESARIAL O MORALES EN EL SERVICIO NACIONAL DE EMPLEO
                    </h3>
                    <p className="text-slate-600 text-sm mb-8 leading-relaxed">
                      Si deseas conocer nuestros avisos de privacidad, simplificado e integral, los podrás consultar en el portal oficial.
                    </p>
                  </div>
                  <a 
                    href="https://www.gob.mx/stps/documentos/programa-de-apoyo-al-empleo" 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-[#611232] font-bold text-xs py-3 px-6 rounded-lg transition-colors border border-slate-200 w-full uppercase tracking-wider"
                  >
                    Consultar Aviso
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function App() {
  useEffect(() => {
    // Override the favicon to always use the dynamic backend version
    const faviconElement = document.getElementById('dynamic-favicon') as HTMLLinkElement;
    if (faviconElement) {
      faviconElement.href = `${api.assetsUrl}/uploads/logos/favicon.png?t=${new Date().getTime()}`;
    }
  }, []);

  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
