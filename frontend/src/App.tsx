import { useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Briefcase,
  ChevronRight,
  Plus,
  ShieldCheck,
  Home,
  Search,
  Building2,
  Headphones,
  PhoneCall,
  BarChart3,
  Calendar,
  FileSpreadsheet,
  Inbox,
  HeartHandshake,
  CheckCircle2,
  User,
  Loader2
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
import ReportesForapeView from './views/ReportesForapeView';
import TalonControlPrintView from './views/TalonControlPrintView';
import OfertaPublicaView from './views/OfertaPublicaView';
import BolsaPublicaView from './views/BolsaPublicaView';
import PublicarOfertaView from './views/PublicarOfertaView';
import SeguimientoEmpresaView from './views/SeguimientoEmpresaView';
import BuzonBuetView from './views/BuzonBuetView';
import ValidacionView from './views/ValidacionView';
import { AtencionCiudadanaView } from './views/AtencionCiudadanaView';
import { BuscadorOtpLoginForm } from './components/BuscadorOtpLoginForm';
import { AdminOtpLoginForm } from './components/AdminOtpLoginForm';
import { api } from './services/api';
import { NotificacionesWidget } from './components/NotificacionesWidget';
import { FloatingNavbar } from './components/FloatingNavbar';
import { BuscadorSearchSelector } from './components/BuscadorSearchSelector';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { NuevoBuscadorModal } from './components/NuevoBuscadorModal';
import { AyudaModal } from './components/AyudaModal';
import { PoliticasModal } from './components/PoliticasModal';
import { NotificacionesReminderModal } from './components/NotificacionesReminderModal';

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
    setEmpresaTab,
    isCreatingCita,
    palette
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
    // Si estamos en una ruta pública abierta (como /oferta/ o /postulacion/), NUNCA redirigir
    if (
      location.pathname.startsWith('/oferta/') ||
      location.pathname.startsWith('/postulacion/') ||
      location.pathname.startsWith('/imprimir-talon/') ||
      location.pathname === '/vacantes' ||
      location.pathname.startsWith('/vacantes') ||
      location.pathname === '/publicar-oferta' ||
      location.pathname.startsWith('/publicar-oferta') ||
      location.pathname === '/seguimiento-empresa' ||
      location.pathname.startsWith('/seguimiento-empresa')
    ) {
      return;
    }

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

  const isPublicStandaloneRoute = 
    location.pathname.startsWith('/oferta/') || 
    location.pathname.startsWith('/postulacion/') || 
    location.pathname.startsWith('/empresa-qr/') || 
    location.pathname.startsWith('/imprimir-talon/') ||
    location.pathname === '/vacantes' ||
    location.pathname.startsWith('/vacantes') ||
    location.pathname === '/publicar-oferta' ||
    location.pathname.startsWith('/publicar-oferta') ||
    location.pathname === '/seguimiento-empresa' ||
    location.pathname.startsWith('/seguimiento-empresa');

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-white text-gob-text flex flex-col font-sans relative">

      {/* 1. CABECERA FLOTANTE INSTITUCIONAL PREMIUM GOB.MX / SIVILAB (Solo para usuarios internos autenticados) */}
      {!isPublicStandaloneRoute && <FloatingNavbar />}

      {/* BREADCRUMBS OFICIALES (Migas de Pan) */}
      {!isPublicStandaloneRoute && (
        <div className="bg-[#f5f5f7] border-b border-gob-border px-3 sm:px-6 py-2">
          <div className="w-full text-[10px] sm:text-xs text-slate-500 flex flex-wrap items-center gap-1.5 font-medium">
            <Link to="/" className="hover:text-gob-wine">Inicio</Link>
            <ChevronRight className="w-3 h-3 shrink-0" />
            <Link to="/" className="hover:text-gob-wine">Trámites</Link>
            <ChevronRight className="w-3 h-3 shrink-0" />
            <span className="text-slate-800 font-semibold">SIVILAB - Bolsa de Trabajo</span>
          </div>
        </div>
      )}

      {/* 2. SUBHEADER DE LA APLICACIÓN SIVILAB */}
      {!isPublicStandaloneRoute && (
        <header className="bg-white border-b border-gob-border px-3 sm:px-6 py-3 sm:py-5 shadow-sm">
          <div className="w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#009887] p-2.5 rounded border border-[#d3c2b4]/30">
                <Briefcase className="w-5.5 h-5.5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-left">
                  <span className="text-2xl font-extrabold tracking-tight text-[#009887]">
                    SIVILAB
                  </span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#d3c2b4]/30 text-[#735740] border border-[#d3c2b4] uppercase tracking-wider font-mono">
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
      )}

      <main className={isPublicStandaloneRoute ? "flex-1 w-full min-w-0 p-0" : "flex-1 w-full min-w-0 px-2.5 sm:px-6 py-4 sm:py-8"}>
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
                      ? 'bg-[#009887] text-white shadow-sm'
                      : 'text-slate-655 hover:bg-slate-200/60 hover:text-slate-800'
                      }`}
                  >
                    Mis Ofertas Laborales
                  </button>
                  <button
                    onClick={() => setEmpresaTab('perfil')}
                    className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-md cursor-pointer relative ${empresaTab === 'perfil'
                      ? 'bg-[#c90166] text-white shadow-sm'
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
          <Route path="/callcenter" element={token && (activeRole === 'CALL_CENTER' || hasPermission('PANEL_CALL_CENTER') || userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') ? <ConsejeroView /> : <Navigate to="/" replace />} />
          <Route path="/estadistica" element={token && activeRole === 'ESTADISTICA' ? <EstadisticaView /> : <Navigate to="/" replace />} />
          <Route path="/eventos" element={token ? <EventosView /> : <Navigate to="/" replace />} />
          <Route path="/reportes" element={token && (hasPermission('VER_REPORTES') || hasPermission('REPORTE_ATENCION')) ? <ReportesView /> : <Navigate to="/" replace />} />
          <Route path="/reportes-forape" element={token && hasPermission('REPORTES_FORAPE') ? <ReportesForapeView /> : <Navigate to="/" replace />} />
          <Route path="/admin" element={token && activeRole === 'ADMIN' ? <AdminView /> : <Navigate to="/" replace />} />
          <Route path="/buzonbuet" element={token && (activeRole === 'ADMIN' || hasPermission('BUZON_SIVILAB')) ? <BuzonBuetView /> : <Navigate to="/" replace />} />
          <Route path="/buzonbue" element={<Navigate to="/buzonbuet" replace />} />
          <Route path="/validacion" element={token && (activeRole === 'ADMIN' || hasPermission('VALIDACION_BUET')) ? <ValidacionView /> : <Navigate to="/" replace />} />
          <Route path="/imprimir-talon/:id" element={<TalonControlPrintView />} />
          <Route path="/oferta/:id" element={<OfertaPublicaView />} />
          <Route path="/postulacion/:id" element={<OfertaPublicaView />} />
          <Route path="/empresa-qr/:empresaId" element={<OfertaPublicaView />} />
          <Route path="/vacantes" element={<BolsaPublicaView />} />
          <Route path="/publicar-oferta" element={<PublicarOfertaView />} />
          <Route path="/seguimiento-empresa" element={<SeguimientoEmpresaView />} />
          <Route path="/seguimiento-empresa/:folio" element={<SeguimientoEmpresaView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>



      {/* MODAL AGENDAR CITA */}
      {showNewCitaModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in text-slate-800 text-left">
          <div className="bg-white rounded-xl shadow-2xl border-0 max-w-2xl w-full relative overflow-hidden flex flex-col max-h-[90vh]">
                  {/* Header con Gradiente Institucional */}
            <div className="bg-gradient-to-r from-[#235b4e] to-[#bc955c] p-5 flex justify-between items-center shrink-0">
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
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
                        className="text-white bg-[#235b4e] hover:bg-[#1a473d] font-extrabold text-[9px] uppercase tracking-wider px-2.5 py-1 rounded cursor-pointer transition-all flex items-center gap-1 shadow-sm"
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
                          const nombre = `${seeker.nombre || ''} ${seeker.paterno || ''} ${seeker.materno || ''}`.trim();
                          if (nombre) setBuscadorSearch(nombre);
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
                          <span>{buscadorSearch ? `Solicitante: ${buscadorSearch}` : 'Solicitante seleccionado correctamente.'}</span>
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
                      className="h-4 w-4 text-[#235b4e] border-slate-300 rounded focus:ring-[#235b4e] cursor-pointer"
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
                    disabled={isCreatingCita}
                    onClick={() => {
                      setShowNewCitaModal(false);
                      setBuscadorSearch('');
                      setBuscadorSearchResults([]);
                    }}
                    className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 disabled:cursor-not-allowed font-extrabold text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg transition-all cursor-pointer shadow-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingCita}
                    className="bg-[#235b4e] hover:bg-[#1a473d] disabled:bg-[#235b4e]/70 disabled:cursor-not-allowed text-white font-extrabold text-xs uppercase tracking-wider px-6 py-2.5 rounded-lg transition-all cursor-pointer shadow-md flex items-center gap-2"
                  >
                    {isCreatingCita ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Agendando Cita...</span>
                      </>
                    ) : (
                      <>
                        <span>Confirmar Cita</span>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* LOGO BANNER (GOBIERNO DE MÉXICO, TRABAJO, SNE) */}
      <div className="bg-white py-4 border-t border-slate-200 mt-auto">
        <div className="w-full px-6 md:px-8 flex flex-col md:flex-row justify-center md:justify-between items-center gap-6">
          {/* Logo Izquierdo */}
          <div className="flex items-center">
            <img
              src={`${api.assetsUrl}/uploads/logos/logo_izq.png`}
              alt="Logo Institucional Izquierdo"
              className="h-12 md:h-14 lg:h-16 max-w-[180px] md:max-w-[250px] w-auto object-contain transition-all"
            />
          </div>

          {/* Logo Derecho */}
          <div className="flex items-center">
            <img
              src={`${api.assetsUrl}/uploads/logos/logo_der.png`}
              alt="Logo Institucional Derecho"
              className="h-12 md:h-14 lg:h-16 max-w-[180px] md:max-w-[250px] w-auto object-contain transition-all"
            />
          </div>
        </div>
      </div>

      {/* PIE DE PÁGINA INSTITUCIONAL */}
      <footer className={`text-white/90 py-3.5 px-6 border-t transition-colors duration-300 ${
        palette === 'jade'
          ? 'bg-[#102e28] border-[#bc955c]/30'
          : 'bg-[#7d6035] border-[#f0dfc2]/30'
      }`}>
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
          onSuccess={(nuevoId, candidateData) => {
            setShowNuevoBuscadorModal(false);
            if (nuevoId) {
              toast.success('Candidato registrado exitosamente.');
              
              const candidateName = candidateData 
                ? `${candidateData.nombre || ''} ${candidateData.paterno || ''} ${candidateData.materno || ''}`.trim()
                : '';

              setCitaForm(prev => ({
                ...prev,
                buscadorId: nuevoId,
                fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                cveHorario: 1,
                cveOrigen: 1,
                cveUserConsejero: userInfo?.id || prev?.cveUserConsejero || 0,
                cveUnOperativa: centrosAtencion?.[0]?.id || userInfo?.cveUnOperativa || 1,
                cveTipoCita: programasCitas?.[0]?.id || 1,
                chkEvento: 0,
                cveEvento: 0,
                cveEstatus: 1,
                observaciones: 'Cita generada tras registro del candidato'
              }));

              if (candidateName) {
                handleSearchBuscadores(candidateName);
              }

              setShowNewCitaModal(true);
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
            <div className={`p-6 flex justify-between items-center transition-colors duration-300 ${
              palette === 'jade'
                ? 'bg-gradient-to-r from-[#009887] to-[#005e54]'
                : 'bg-gradient-to-r from-[#bc955c] to-[#9c7844]'
            }`}>
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-white" />
                <h2 className="text-2xl font-black text-white">Avisos de Privacidad</h2>
              </div>
              <button onClick={() => setShowPrivacyModal(false)} className="text-white/80 hover:text-white font-bold text-sm tracking-widest outline-none">
                CERRAR ✕
              </button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white border-l-4 border-[#009887] shadow-md hover:shadow-lg transition-all p-8 rounded-r-xl flex flex-col justify-between">
                  <div>
                    <p className="text-[#009887] text-xs font-bold uppercase tracking-widest mb-3">Aviso de Privacidad</p>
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
                    className="inline-flex items-center justify-center bg-slate-50 hover:bg-[#009887]/15 text-[#545454] font-bold text-xs py-3 px-6 rounded-lg transition-colors border border-[#009887] w-full uppercase tracking-wider"
                  >
                    Consultar Aviso
                  </a>
                </div>

                <div className="bg-white border-l-4 border-[#c90166] shadow-md hover:shadow-lg transition-all p-8 rounded-r-xl flex flex-col justify-between">
                  <div>
                    <p className="text-[#c90166] text-xs font-bold uppercase tracking-widest mb-3">Aviso de Privacidad</p>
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
                    className="inline-flex items-center justify-center bg-slate-50 hover:bg-[#c90166]/15 text-[#545454] font-bold text-xs py-3 px-6 rounded-lg transition-colors border border-[#c90166] w-full uppercase tracking-wider"
                  >
                    Consultar Aviso
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RECORDATORIO AUTOMÁTICO DE NOTIFICACIONES PENDIENTES AL CONECTARSE */}
      <NotificacionesReminderModal />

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
