import { useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Briefcase,
  ChevronRight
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
import TalonControlPrintView from './views/TalonControlPrintView';
import BuzonBueView from './views/BuzonBueView';
import { BuscadorOtpLoginForm } from './components/BuscadorOtpLoginForm';
import { AdminOtpLoginForm } from './components/AdminOtpLoginForm';
import { api } from './services/api';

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

  const navigate = useNavigate();
  const location = useLocation();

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
            {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'BUSCADOR') && (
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
            {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'EMPRESA') && (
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
            {/* Botón de Panel Consejero */}
            {(userInfo?.idRol === 1 || (userInfo?.idRol ?? 0) >= 2 || userInfo?.rol?.includes('CONSEJERO') || userInfo?.rol === 'OPERADOR OFICINA' || userInfo?.rol === 'ADMIN') && (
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
                Panel Consejero
              </button>
            )}

            {/* Botón de Panel Estadística */}
            {(userInfo?.idRol === 1 || (userInfo?.idRol ?? 0) >= 2 || userInfo?.rol?.includes('CONSEJERO') || userInfo?.rol === 'OPERADOR OFICINA' || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'ESTADISTICA') && (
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
            {/* Botón de Eventos (Visible para todos autenticados) */}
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
              {/* Username / Logout */}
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
          ) : null}
        </div>
      </div>

      {/* Franja Dorada Federal (#BC955C) */}
      <div className="gob-stripe"></div>

      {/* BREADCRUMBS OFICIALES (Migas de Pan) */}
      <div className="bg-[#f5f5f7] border-b border-gob-border px-6 py-2">
        <div className="max-w-7xl mx-auto w-full text-[10px] sm:text-xs text-slate-500 flex items-center gap-1.5 font-medium">
          <Link to="/" className="hover:text-gob-wine">Inicio</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to="/" className="hover:text-gob-wine">Trámites</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-800 font-semibold">SIVILAB - Bolsa de Trabajo</span>
        </div>
      </div>

      {/* 2. SUBHEADER DE LA APLICACIÓN SIVILAB */}
      <header className="bg-white border-b border-gob-border px-6 py-6 shadow-sm">
        <div className="max-w-7xl mx-auto w-full flex flex-col md:flex-row items-center justify-between gap-4">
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

      {/* CONTENIDO PRINCIPAL CON RUTAS PROTEGIDAS */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 relative z-10">
        <Routes>
          <Route path="/" element={
            token ? <LandingView /> : <LoginView />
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
          <Route path="/consejero" element={token && activeRole === 'CONSEJERO' ? <ConsejeroView /> : <Navigate to="/" replace />} />
          <Route path="/estadistica" element={token && activeRole === 'ESTADISTICA' ? <EstadisticaView /> : <Navigate to="/" replace />} />
          <Route path="/eventos" element={token ? <EventosView /> : <Navigate to="/" replace />} />
          <Route path="/admin" element={token && activeRole === 'ADMIN' ? <AdminView /> : <Navigate to="/" replace />} />
          <Route path="/buzonbue" element={token && activeRole === 'ADMIN' ? <BuzonBueView /> : <Navigate to="/" replace />} />
          <Route path="/imprimir-talon/:id" element={<TalonControlPrintView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>



      {/* MODAL AGENDAR CITA */}
      {showNewCitaModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in text-slate-800 text-left">
          <div className="bg-white rounded shadow-2xl border border-gob-border max-w-lg w-full p-6 relative">
            <div className="flex justify-between items-center border-b border-gob-border pb-3 mb-4">
              <h3 className="text-sm font-bold text-[#6f1827] uppercase tracking-wider flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#bc955c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {activeRole === 'BUSCADOR' ? 'Agendar Nueva Cita' : 'Registrar Cita Externa'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewCitaModal(false);
                  setBuscadorSearch('');
                  setBuscadorSearchResults([]);
                }}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateCitaSubmit} className="space-y-4 text-xs font-semibold">

              {/* Vista Consejero: Buscar y Seleccionar un Solicitante */}
              {activeRole === 'CONSEJERO' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-500 uppercase text-[10px]">Buscar Solicitante de Empleo</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={buscadorSearch}
                      onChange={(e) => handleSearchBuscadores(e.target.value)}
                      className="w-full p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                      placeholder="Escriba Nombre, CURP o Folio..."
                    />

                    {buscadorSearchResults.length > 0 && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border border-gob-border rounded shadow-lg max-h-48 overflow-y-auto z-50">
                        {buscadorSearchResults.map((seeker: any) => (
                          <button
                            key={seeker.id}
                            type="button"
                            onClick={() => {
                              setCitaForm({ ...citaForm, buscadorId: seeker.id });
                              setBuscadorSearch(`${seeker.nombre} ${seeker.paterno} ${seeker.materno} (${seeker.curp})`);
                              setBuscadorSearchResults([]);
                            }}
                            className="w-full text-left p-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0 text-slate-700 transition-colors text-xs flex flex-col gap-0.5 cursor-pointer"
                          >
                            <span className="font-bold">{seeker.nombre} {seeker.paterno} {seeker.materno}</span>
                            <span className="text-[10px] text-slate-500 font-mono">CURP: {seeker.curp} | Folio: {seeker.folio}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {citaForm.buscadorId > 0 && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-2.5 rounded flex justify-between items-center text-[11px] font-medium mt-1">
                      <div className="flex items-center gap-2">
                        <span>Solicitante seleccionado.</span>
                        <button
                          type="button"
                          onClick={() => {
                            handleNavigateToManageBuscador(citaForm.buscadorId);
                            setShowNewCitaModal(false);
                          }}
                          className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-[9px] uppercase px-2.5 py-1 rounded transition-all cursor-pointer"
                        >
                          Gestionar
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCitaForm({ ...citaForm, buscadorId: 0 });
                          setBuscadorSearch('');
                        }}
                        className="text-emerald-700 hover:text-emerald-950 font-bold underline cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Vista Buscador: Mostrar información de su propio perfil pre-cargado */}
              {activeRole === 'BUSCADOR' && seekerProfile && (
                <div className="bg-slate-50 border border-gob-border p-3 rounded text-[11px] text-slate-700 flex flex-col gap-1">
                  <span className="text-slate-500 uppercase text-[9px]">Solicitante</span>
                  <span className="font-bold text-slate-800 text-xs">
                    {seekerProfile.nombre} {seekerProfile.paterno} {seekerProfile.materno}
                  </span>
                  <span className="font-mono text-slate-500">CURP: {seekerProfile.curp}</span>
                </div>
              )}

              {/* 1. Centro de Atención */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Centro de Atención</label>
                <select
                  value={citaForm.cveUnOperativa}
                  onChange={(e) => setCitaForm({ ...citaForm, cveUnOperativa: Number(e.target.value) })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800"
                  required
                >
                  {centrosAtencion.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>

              {/* 2. Programa */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Programa</label>
                <select
                  value={citaForm.cveTipoCita}
                  onChange={(e) => setCitaForm({ ...citaForm, cveTipoCita: Number(e.target.value) })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800"
                  required
                >
                  {programasCitas.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.descripcion}</option>
                  ))}
                </select>
              </div>

              {/* 3. Fecha Cita */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Fecha Cita</label>
                <input
                  type="date"
                  value={citaForm.fecha}
                  onChange={(e) => setCitaForm({ ...citaForm, fecha: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white font-sans"
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>

              {/* 4. Consejero */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Consejero</label>
                <select
                  value={citaForm.cveUserConsejero}
                  onChange={(e) => setCitaForm({ ...citaForm, cveUserConsejero: Number(e.target.value) })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800"
                >
                  {availableCounselors.length > 0 ? (
                    <>
                      <option value="0">-- Seleccione Consejero --</option>
                      {availableCounselors.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.nombre}</option>
                      ))}
                    </>
                  ) : (
                    <option value="0"></option>
                  )}
                </select>
              </div>

              {/* 5. Participa en un evento (Checkbox) */}
              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="modalChkEvento"
                  checked={citaForm.chkEvento === 1}
                  onChange={(e) => setCitaForm({ ...citaForm, chkEvento: e.target.checked ? 1 : 0, cveEvento: e.target.checked ? (eventosCitas[0]?.id || 0) : 0 })}
                  className="h-4 w-4 text-[#6f1827] border-gob-border rounded focus:ring-[#6f1827]"
                />
                <label htmlFor="modalChkEvento" className="text-slate-650 font-semibold text-xs">Participa en un evento</label>
              </div>

              {/* 6. Evento */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Evento</label>
                <select
                  value={citaForm.cveEvento || 0}
                  onChange={(e) => setCitaForm({ ...citaForm, cveEvento: Number(e.target.value) })}
                  disabled={citaForm.chkEvento === 0}
                  className={`p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 ${citaForm.chkEvento === 0 ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-dashed' : ''
                    }`}
                >
                  <option value="0">-- Seleccione Evento --</option>
                  {eventosCitas.map((ev: any) => (
                    <option key={ev.id} value={ev.id}>{ev.descripcion}</option>
                  ))}
                </select>
              </div>

              {/* 7. Origen Cita */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Origen Cita</label>
                <select
                  value={citaForm.cveOrigen}
                  onChange={(e) => setCitaForm({ ...citaForm, cveOrigen: Number(e.target.value) })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800"
                  required
                >
                  {origenesCitas.map((o: any) => (
                    <option key={o.id} value={o.id}>{o.descripcion}</option>
                  ))}
                </select>
              </div>

              {/* 8. Estatus */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Estatus:</label>
                <select
                  value={citaForm.cveEstatus}
                  onChange={(e) => setCitaForm({ ...citaForm, cveEstatus: Number(e.target.value) })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800"
                  required
                >
                  {estatusCitas.map((es: any) => (
                    <option key={es.id} value={es.id}>{es.descripcion}</option>
                  ))}
                </select>
              </div>

              {/* 9. Seguimiento de Atención */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Seguimiento de Atención</label>
                <textarea
                  value={citaForm.observaciones}
                  onChange={(e) => setCitaForm({ ...citaForm, observaciones: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white min-h-[90px] font-sans"
                  placeholder="Escriba los comentarios o seguimiento..."
                />
              </div>

              {/* Botones */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gob-border mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCitaModal(false);
                    setBuscadorSearch('');
                    setBuscadorSearchResults([]);
                  }}
                  className="border border-gob-border hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer text-slate-650 bg-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[#6f1827] hover:bg-[#53111d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm"
                >
                  Confirmar Cita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOGO BANNER (GOBIERNO DE MÉXICO, TRABAJO, SNE) */}
      <div className="bg-white py-6 border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-center md:justify-between items-center gap-8">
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
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold">
          {/* Links */}
          <div className="flex flex-wrap justify-center sm:justify-start gap-x-6 gap-y-2">
            <a href="#" className="hover:text-white/80 hover:underline transition-all">
              Servicio Nacional de Empleo
            </a>
            <a href="#" className="hover:text-white/80 hover:underline transition-all">
              Políticas y condiciones
            </a>
            <a href="#" className="hover:text-white/80 hover:underline transition-all">
              Aviso de privacidad
            </a>
          </div>

          {/* Help */}
          <div className="flex items-center gap-1.5 hover:text-white/80 cursor-pointer transition-colors">
            <span>¿Necesitas ayuda?</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </footer>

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
