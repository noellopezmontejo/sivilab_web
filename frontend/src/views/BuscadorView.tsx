import React, { useState, useEffect, Fragment } from 'react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { LogOut, CheckCircle2, CheckCircle, ChevronRight, Briefcase, FileText, Settings, User, Award, Shield, BarChart2, Play, Printer, Zap, Info, PanelLeftClose, PanelLeftOpen, Clock, Building2, Calendar, Sparkles, MapPin, Mail, Phone, FileCheck, CalendarPlus } from 'lucide-react';
import { BuscadorProfileForm } from '../components/BuscadorProfileForm';
import { BuscadorQuestionnaireModal } from '../components/BuscadorQuestionnaireModal';
import { BuscadorSolicitudModal } from '../components/BuscadorSolicitudModal';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { ModalPostulacionExitosa } from '../components/ModalPostulacionExitosa';
import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';
import InscribirEventoModal from '../components/InscribirEventoModal';

export default function BuscadorView() {
  const [showGenerarCvModal, setShowGenerarCvModal] = useState(false);
  const [showExpedienteModal, setShowExpedienteModal] = useState(false);
  const [cvStyleTemplate, setCvStyleTemplate] = useState<'classic' | 'modern'>('classic');
  const [cvActiveSolicitud, setCvActiveSolicitud] = useState<any>(null);
  const [cvCatEscuelas, setCvCatEscuelas] = useState<any[]>([]);
  const [cvCatCarreras, setCvCatCarreras] = useState<any[]>([]);
  const {
    token,
    seekerProfile,
    seekerJobs,
    seekerApplications,
    setSeekerApplications,
    counselorAppointments,
    showEditProfileModal,
    setShowEditProfileModal,
    editProfileForm,
    setEditProfileForm,
    setShowNewCitaModal,
    setCitaForm,
    centrosAtencion,
    programasCitas,
    handleUpdateProfile,
    isSavingProfile,
    appToastMessage,
    showNewVacancyModal,
    setShowNewVacancyModal,
    setNewVacancyForm,
    palette
  } = useAppContext();

  const isJade = palette === 'jade';

  const [activeTab, setActiveTab] = useState<'perfil' | 'recomendaciones' | 'eventos' | 'evaluaciones' | 'postulaciones'>('perfil');
  const [activeQuestionnaire, setActiveQuestionnaire] = useState<'TERMAN' | 'ZAVIC' | 'LIFO' | null>(null);
  const [completedTests, setCompletedTests] = useState<Record<string, boolean>>({});
  const [premiumMessage, setPremiumMessage] = useState<string | null>(null);

  const seekerId = Number(seekerProfile?.cveSolicitante || seekerProfile?.id || 0);

  const handleOpenGenerarCvModal = async () => {
    const sId = seekerProfile?.id || seekerProfile?.cveSolicitante;
    if (token && sId) {
      try {
        const solicitudes = await api.getSolicitudes(token, sId);
        const activeSol = solicitudes.find((s: any) => s.estatus === 1) || solicitudes[0] || null;
        setCvActiveSolicitud(activeSol);
      } catch {
        setCvActiveSolicitud(null);
      }

      try {
        const esc = await api.getEscuelas(token);
        const car = await api.getCarreras(token);
        setCvCatEscuelas(esc || []);
        setCvCatCarreras(car || []);
      } catch {}
    }
    setShowGenerarCvModal(true);
  };

  const formatSalaryMXN = (val: any): string => {
    if (val === null || val === undefined || val === '') return '$0.00 MXN';
    const num = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^0-9.-]+/g, ''));
    if (isNaN(num) || num <= 0) return '$0.00 MXN';
    return `${new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num)} MXN`;
  };

  useEffect(() => {
    if (token && seekerId) {
      loadPsicometriaStatus();
    }
  }, [token, seekerId]);

  const loadPsicometriaStatus = async () => {
    try {
      const res = await api.getPsicometria(token, seekerId);
      if (res && Array.isArray(res)) {
        const statusMap: Record<string, boolean> = {};
        res.forEach((item: any) => {
          if (item.tipoPrueba) statusMap[item.tipoPrueba.toUpperCase()] = true;
        });
        setCompletedTests(statusMap);
      }
    } catch (err) {
      console.error('Error al cargar estado psicométrico:', err);
    }
  };

  const [showSolicitudModal, setShowSolicitudModal] = useState(false);
  const [seekerSolicitudes, setSeekerSolicitudes] = useState<any[]>([]);
  const [viewingMatchDetails, setViewingMatchDetails] = useState<any>(null);
  const [showSeguimientoModal, setShowSeguimientoModal] = useState(false);
  const [seguimientoCandidatoInfo, setSeguimientoCandidatoInfo] = useState<any>(null);
  
  const [postulacionConfirm, setPostulacionConfirm] = useState<any>(null);
  const [postulacionSuccessData, setPostulacionSuccessData] = useState<any>(null);

  // States for new features
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [isLoadingVacancy, setIsLoadingVacancy] = useState(false);

  useEffect(() => {
    if (token && seekerId) {
      api.getSolicitudes(token, seekerId)
        .then(res => setSeekerSolicitudes(res || []))
        .catch(console.error);
    }
  }, [token, seekerId]);

  const hasActiveSolicitud = seekerSolicitudes.some(s => s.estatus === 1 || s.Estatus === 1);

  const refreshSeekerSolicitudes = () => {
    if (token && seekerId) {
      api.getSolicitudes(token, seekerId)
        .then(res => setSeekerSolicitudes(res || []))
        .catch(console.error);
    }
  };

  const handleViewVacancyDetails = async (vacancyId: number) => {
    setIsLoadingVacancy(true);
    try {
      const details = await api.getVacanteById(token, vacancyId);
      setNewVacancyForm(details);
      setShowNewVacancyModal(true);
    } catch (err) {
      console.error(err);
      alert('No se pudieron cargar los detalles de la vacante.');
    } finally {
      setIsLoadingVacancy(false);
    }
  };

  const activeSol = seekerSolicitudes?.find((s: any) => s?.estatus === 1 || s?.Estatus === 1);
  const pSol = activeSol?.puestoSol || activeSol?.PuestoSol || activeSol?.PUESTO_SOL;
  const ocu = activeSol?.ocupacionDesc || activeSol?.OcupacionDesc || seekerProfile?.ocupacionPrincipal?.descripcion || seekerProfile?.ocupacion || 'Sin Ocupación Registrada';
  const seekerAppointments = (counselorAppointments || []).filter((c: any) => c.cveSolicitante === seekerId || c.buscadorId === seekerId);

  return (
    <div className="space-y-4 animate-fade-in text-left">
      {/* Cabecera del Buscador (Mismo estilo que el panel de consejero) */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className={`w-2.5 h-2.5 rounded-full ${isJade ? 'bg-[#009887]' : 'bg-[#bc955c]'} animate-pulse`}></span>
            <span className={`text-xs font-black uppercase tracking-wider ${isJade ? 'text-[#009887]' : 'text-[#bc955c]'}`}>
              Portal del Buscador de Empleo
            </span>
            <span className="text-slate-300 font-bold">|</span>
            <span className="text-xs font-bold text-slate-800">
              {seekerProfile ? `${seekerProfile.nombre} ${seekerProfile.paterno || ''} ${seekerProfile.materno || ''}` : 'Buscador de Empleo'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono">
            <span>Folio: <strong className="text-slate-800">{seekerProfile?.folio || seekerProfile?.cveSolicitante || seekerProfile?.id || '—'}</strong></span>
            <span>•</span>
            <span>CURP: <strong className="text-slate-800">{seekerProfile?.curp || '—'}</strong></span>
          </div>
        </div>
      </div>

      {/* NAVEGACIÓN TABSTRIP DEL BUSCADOR (Idéntico estilo que el perfil del candidato en panel de consejero) */}
      <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        {[
          { id: 'perfil', label: 'Perfil', icon: User },
          { id: 'recomendaciones', label: 'Ofertas (Match)', icon: Zap, badge: seekerJobs?.length || 0 },
          { id: 'eventos', label: 'Eventos', icon: Calendar },
          { id: 'evaluaciones', label: 'Psicometría', icon: Shield, badge: `${Object.values(completedTests).filter(Boolean).length}/3` },
          { id: 'postulaciones', label: 'Seguimiento', icon: BarChart2, badge: seekerApplications?.length || 0 }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? `${isJade ? 'bg-[#009887]' : 'bg-[#bc955c]'} text-white shadow-md transform scale-[1.02]`
                : `text-slate-600 hover:bg-slate-50 ${isJade ? 'hover:text-[#009887]' : 'hover:text-[#bc955c]'}`
            }`}
          >
            <tab.icon size={14} className={activeTab === tab.id ? 'text-white' : 'text-slate-400'} />
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* CONTENIDO DEL PANEL DEL BUSCADOR */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm min-h-[520px]">
        {/* 1. CONTENIDO: PERFIL */}
        {activeTab === 'perfil' && (
          <div className="space-y-6">
            {/* Seccion 1: Botonera de Acciones (Idéntica a la botonera del perfil del candidato en panel de consejero) */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                <div className={`w-10 h-10 rounded-xl ${isJade ? 'bg-gradient-to-br from-[#009887]/15 to-[#009887]/5 text-[#009887] border-[#009887]/20' : 'bg-gradient-to-br from-[#bc955c]/15 to-[#bc955c]/5 text-[#bc955c] border-[#bc955c]/20'} flex items-center justify-center border shadow-inner`}>
                  <Sparkles size={18} strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className={`text-xs font-extrabold ${isJade ? 'text-[#009887]' : 'text-[#a6824c]'} uppercase tracking-wider`}>
                    Acciones de Gestión
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Herramientas oficiales de administración de expediente y trámites de empleo
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {/* 1. Editar Perfil */}
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(true)}
                  className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 hover:shadow-md transition-all group cursor-pointer"
                  title="Editar o consultar tu perfil de candidato"
                >
                  <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <User size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Editar Perfil</span>
                </button>

                {/* 2. Expediente */}
                <button
                  type="button"
                  onClick={() => setShowExpedienteModal(true)}
                  className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-purple-50 hover:border-purple-200 hover:shadow-md transition-all group cursor-pointer"
                  title="Consultar historial completo del expediente laboral"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <FileText size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Expediente</span>
                </button>

                {/* 3. Solicitud Activa */}
                <button
                  type="button"
                  onClick={() => setShowSolicitudModal(true)}
                  className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-200 hover:shadow-md transition-all group cursor-pointer"
                  title="Ver y gestionar la solicitud activa de empleo"
                >
                  <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white flex items-center justify-center transition-colors relative">
                    <FileCheck size={20} />
                    {hasActiveSolicitud && (
                      <span className="absolute top-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">
                    {hasActiveSolicitud ? 'Solicitud Activa' : 'Sin Solicitud'}
                  </span>
                </button>

                {/* 4. Generar CV BT */}
                <button
                  type="button"
                  onClick={handleOpenGenerarCvModal}
                  className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:shadow-md transition-all group cursor-pointer"
                  title="Generar e imprimir Curriculum Vitae de Bolsa de Trabajo"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <Printer size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Generar CV BT</span>
                </button>
                
                {/* 5. Agendar Cita */}
                <button
                  type="button"
                  onClick={() => {
                    setCitaForm({
                      buscadorId: seekerProfile?.id || seekerId || 0,
                      cveHorario: 1,
                      fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                      cveOrigen: 1,
                      cveUserConsejero: 0,
                      cveUnOperativa: centrosAtencion[0]?.id || 1,
                      cveTipoCita: programasCitas[0]?.id || 1,
                      chkEvento: 0,
                      cveEvento: 0,
                      cveEstatus: 1,
                      observaciones: ''
                    });
                    setShowNewCitaModal(true);
                  }}
                  className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:shadow-md transition-all group cursor-pointer"
                  title="Agendar una nueva cita con un consejero de empleo"
                >
                  <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 group-hover:bg-rose-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <CalendarPlus size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Agendar Cita</span>
                </button>
              </div>
            </div>

            {/* Encabezado de Datos del Candidato */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#545454] uppercase tracking-wider flex items-center gap-2">
                  <User className={`w-4 h-4 ${isJade ? 'text-[#009887]' : 'text-[#bc955c]'}`} />
                  Expediente y Perfil Laboral del Candidato
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Información general registrada en el sistema de Bolsa de Trabajo SNE
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Tarjeta: Datos Generales */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 pb-1.5">
                  Datos de Contacto y Ubicación
                </h5>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">CURP</span>
                    <span className="font-mono font-bold text-slate-800">{seekerProfile?.curp || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Folio de Solicitante</span>
                    <span className="font-mono text-slate-800">{seekerProfile?.folio || seekerProfile?.cveSolicitante || seekerProfile?.id || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Municipio</span>
                    <span className="text-slate-700 font-medium">{seekerProfile?.municipio?.nombre || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Email</span>
                    <span className="text-slate-700 font-medium">{seekerProfile?.email || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Teléfono</span>
                    <span className="text-slate-700 font-medium">{seekerProfile?.telefono || '—'}</span>
                  </div>
                </div>
              </div>

              {/* Tarjeta: Perfil Laboral */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 pb-1.5">
                  Perfil y Preferencias de Empleo
                </h5>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Puesto de Interés</span>
                    <span className="text-slate-800 font-bold block">
                      {pSol ? (
                        <>{pSol} <span className="text-slate-500 font-normal">| {ocu}</span></>
                      ) : (
                        ocu
                      )}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Escolaridad</span>
                    <span className="text-slate-700 font-medium">{seekerProfile?.escolaridad?.descripcion || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Estatus de Solicitud</span>
                    <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                      hasActiveSolicitud ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {hasActiveSolicitud ? 'Solicitud Activa en Bolsa' : 'Sin Solicitud Activa'}
                    </span>
                  </div>
                  {activeSol?.salario ? (
                    <div>
                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Salario Deseado</span>
                      <span className="text-emerald-700 font-bold font-mono">{formatSalaryMXN(activeSol.salario)}</span>
                    </div>
                  ) : null}
                  {(activeSol?.viajar || activeSol?.radicar) ? (
                    <div>
                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Disponibilidad</span>
                      <span className="text-slate-700 font-medium">
                        Viajar: {activeSol.viajar === 'S' || activeSol.viajar === 1 ? 'Sí' : 'No'} • Radicar: {activeSol.radicar === 'S' || activeSol.radicar === 1 ? 'Sí' : 'No'}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Tarjeta: Habilidades y Citas */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 pb-1.5">
                  Habilidades y Citas Programadas
                </h5>
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase mb-1">Habilidades y Competencias</span>
                    <p className="text-slate-700 leading-relaxed bg-white p-2.5 rounded border border-slate-200 text-xs">
                      {activeSol?.conocimientoyHabilidades || seekerProfile?.conocimientoyHabilidades || 'Sin habilidades adicionales registradas en la solicitud.'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase mb-1">Citas con Consejero</span>
                    {seekerAppointments.length > 0 ? (
                      <div className="bg-white p-2.5 rounded border border-slate-200 space-y-1">
                        <span className="font-bold text-[#8a7249] block">
                          {seekerAppointments.length} cita(s) registrada(s)
                        </span>
                        <span className="text-[11px] text-slate-600">
                          Próxima: {seekerAppointments[0]?.fecha ? new Date(seekerAppointments[0].fecha).toLocaleDateString() : 'Programada'}
                        </span>
                      </div>
                    ) : (
                      <div className="bg-white p-2.5 rounded border border-slate-200 text-slate-500 italic text-[11px]">
                        No tienes citas programadas actualmente.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. CONTENIDO: RECOMENDACIONES DE EMPLEO */}
        {activeTab === 'recomendaciones' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#545454] uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#8a7249]" />
                  Recomendaciones de Empleo del Motor de Matching SNE
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Vacantes ordenadas por porcentaje de afinidad con tu perfil laboral, escolaridad y competencias
                </p>
              </div>
              <span className="text-[10px] font-bold text-[#bc955c] bg-[#bc955c]/10 px-2.5 py-1 rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono self-start sm:self-auto">
                SNE Matching Engine
              </span>
            </div>

            {seekerJobs && seekerJobs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {seekerJobs.map((rec: any, i: number) => {
                  const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                  const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';
                  
                  return (
                    <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-[#175247]/50 transition-all flex flex-col justify-between group">
                      <div>
                        <div className="flex flex-col sm:flex-row justify-between items-start mb-3 border-b border-slate-100 pb-3 gap-3">
                          <div className="flex-1 min-w-0">
                            <span className={`px-2.5 py-1 text-[11px] font-extrabold font-mono rounded border shadow-2xs inline-flex items-center gap-1 mb-2 ${matchBg}`}>
                              ⚡ {scoreTotal}% MATCH
                            </span>
                            <h4 className="text-base font-black text-slate-800 uppercase leading-tight group-hover:text-[#175247] transition-colors">
                              {rec.vacante?.puestoOfrecido}
                            </h4>
                            <p className="text-xs text-slate-500 font-bold mt-1 uppercase tracking-wide truncate">
                              {rec.vacante?.empresa?.nombre}
                            </p>
                          </div>

                          <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
                            <button 
                              type="button"
                              onClick={() => setPostulacionConfirm({ vacancy: rec.vacante, compatibilityScore: scoreTotal })}
                              className="w-full sm:w-auto justify-center text-[10px] font-bold uppercase bg-[#175247] hover:bg-[#0f3830] text-white border border-[#175247] px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1.5"
                            >
                              <Zap className="w-3.5 h-3.5 text-emerald-300" />
                              Postularme
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewingMatchDetails(rec)}
                              className="w-full sm:w-auto justify-center text-[10px] font-bold uppercase bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1.5"
                              title="Ver desglose de compatibilidad"
                            >
                              <Info className="w-3.5 h-3.5" />
                              Desglose
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 mb-2 text-center">
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Salario Neto</p>
                            <p className="font-bold text-emerald-700 text-xs font-mono">{formatSalaryMXN(rec.vacante?.salario)}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Ubicación</p>
                            <p className="font-bold text-slate-700 text-xs truncate" title={rec.vacante?.municipio?.nombre}>{rec.vacante?.municipio?.nombre || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Plazas</p>
                            <p className="font-bold text-slate-700 text-xs">{rec.vacante?.plazas || 1}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-2">
                <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
                <h5 className="font-bold text-slate-700 text-sm">No se encontraron vacantes recomendadas por el momento</h5>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Te sugerimos completar tus evaluaciones psicométricas y actualizar tu puesto de interés para que el motor de compatibilidad encuentre mejores opciones.
                </p>
              </div>
            )}
          </div>
        )}

        {/* 3. CONTENIDO: EVALUACIONES PSICOMÉTRICAS */}
        {activeTab === 'evaluaciones' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#545454] uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#98989a]" />
                  Mis Evaluaciones Psicométricas Asignadas
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Responde las pruebas oficiales para integrar tu perfil cognitivo, valoral y laboral a tu expediente
                </p>
              </div>
              <span className="text-[10px] text-slate-500 font-bold uppercase bg-slate-100 border border-slate-200 px-3 py-1 rounded-md">
                {Object.values(completedTests).filter(Boolean).length} de 3 Completadas
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { type: 'TERMAN' as const, title: 'Escala TERMAN-MERRILL', desc: '10 Series de Capacidad Cognitiva y Razonamiento Lógico', icon: Award, color: 'border-blue-200 bg-blue-50/40' },
                { type: 'ZAVIC' as const, title: 'Evaluación ZAVIC', desc: 'Perfil de Valores Éticos e Intereses Organizacionales', icon: Shield, color: 'border-slate-300 bg-slate-50/60' },
                { type: 'LIFO' as const, title: 'Prueba LIFO', desc: 'Estilos de Trabajo, Liderazgo y Reacción bajo Estrés', icon: BarChart2, color: 'border-purple-200 bg-purple-50/40' }
              ].map(test => {
                const IconComponent = test.icon;
                const isDone = completedTests[test.type];
                return (
                  <div key={test.type} className={`p-5 rounded-xl border ${test.color} flex flex-col justify-between gap-4 shadow-xs`}>
                    <div className="flex items-start justify-between">
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-2xs">
                        <IconComponent className="w-6 h-6 text-[#98989a]" />
                      </div>
                      {isDone ? (
                        <span className="px-2.5 py-1 text-[10px] font-extrabold bg-slate-200 text-slate-800 rounded-full border border-slate-300 uppercase inline-flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-[#9f2241]" /> Completada
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 text-[10px] font-extrabold bg-[#ddc9a3]/30 text-[#6d542a] rounded-full border border-[#ddc9a3] uppercase">
                          Pendiente
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-sm">{test.title}</h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{test.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveQuestionnaire(test.type)}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs ${
                        isDone
                          ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                          : 'bg-[#9f2241] hover:bg-[#801b34] text-white shadow-sm'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      {isDone ? 'Volver a Responder' : 'Responder Prueba'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tarjeta de Recomendaciones */}
            <div className="bg-[#ddc9a3]/15 border border-[#ddc9a3]/50 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-800">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-[#8a7249] shrink-0" />
                <div>
                  <strong className="block font-bold">Recomendación para la aplicación de tus pruebas:</strong>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Responde cada evaluación en un espacio tranquilo, sin interrupciones y con conexión a internet estable. Al finalizar, los resultados se guardarán automáticamente en tu expediente de Bolsa de Trabajo.
                  </p>
                </div>
              </div>
              <span className="font-mono text-[#8a7249] font-black text-xs shrink-0 bg-white/80 px-2.5 py-1 rounded border border-[#ddc9a3]">
                SIVILAB SNE
              </span>
            </div>
          </div>
        )}

        {/* 4. CONTENIDO: POSTULACIONES */}
        {activeTab === 'postulaciones' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#545454] uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#8a7249]" />
                  Historial de Postulaciones y Seguimiento
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consulta el estado actual de tus vinculaciones y la bitácora de seguimiento de consejería
                </p>
              </div>
              <span className="text-[10px] text-slate-500 font-bold uppercase bg-slate-100 border border-slate-200 px-3 py-1 rounded-md">
                {seekerApplications?.length || 0} Postulación(es)
              </span>
            </div>

            {seekerApplications && seekerApplications.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {seekerApplications.map((app: any) => (
                  <div key={app.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <h4 className="font-black text-slate-800 text-sm uppercase leading-tight truncate">
                          {app.vacante?.puestoOfrecido || app.noVacante}
                        </h4>
                        <div>
                          {app.status === 1 && <span className="px-2.5 py-0.5 text-[9px] font-bold bg-blue-100 text-blue-800 rounded border border-blue-200 uppercase">Postulado</span>}
                          {app.status === 2 && <span className="px-2.5 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-800 rounded border border-amber-200 uppercase">Entrevista</span>}
                          {app.status === 4 && <span className="px-2.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded border border-emerald-200 uppercase">Colocado</span>}
                          {app.status === 5 && <span className="px-2.5 py-0.5 text-[9px] font-bold bg-rose-100 text-rose-800 rounded border border-rose-200 uppercase">Rechazado</span>}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 font-bold uppercase">{app.vacante?.empresa?.nombre || 'Empresa No Especificada'}</p>
                      <p className="text-[10px] font-mono text-slate-400 mt-1">
                        Postulado: {new Date(app.fechaEnvio).toLocaleDateString()} • Folio: {app.folio || app.id}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500 font-medium">
                        {app.seguimientos?.length || 0} nota(s) de bitácora
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSeguimientoCandidatoInfo(app);
                          setShowSeguimientoModal(true);
                        }}
                        className="text-[10px] font-bold uppercase bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-md transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#bc955c]" />
                        Ver Seguimiento
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-3">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <h5 className="font-bold text-slate-700 text-sm">Aún no tienes postulaciones registradas</h5>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Explora las opciones en la pestaña de Recomendaciones de Empleo y postúlate a las vacantes que se ajusten a tu perfil.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('recomendaciones')}
                  className="bg-[#175247] hover:bg-[#0f3830] text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-sm inline-flex items-center gap-1.5 mt-2"
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-200" />
                  Ver Recomendaciones
                </button>
              </div>
            )}
          </div>
        )}

        {/* 5. CONTENIDO: EVENTOS */}
        {activeTab === 'eventos' && (
          <div className="animate-fade-in w-full">
            <InscribirEventoModal
              token={token || ''}
              buscadorId={seekerId}
              hasActiveSession={false}
            />
          </div>
        )}
      </div>

      {/* MODAL SEGUIMIENTO SOLO LECTURA */}
      {showSeguimientoModal && seguimientoCandidatoInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex justify-between items-center border-b border-gob-border pb-3">
              <h3 className="text-lg font-bold text-[#235b4e] uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#bc955c]" />
                Seguimiento y Colocación
              </h3>
              <button 
                onClick={() => setShowSeguimientoModal(false)}
                className="text-slate-400 hover:text-slate-650 text-xl font-bold cursor-pointer font-sans"
              >
                &times;
              </button>
            </div>

            <div className="flex flex-col border border-slate-200 rounded-lg overflow-hidden bg-slate-50 max-h-[60vh]">
              <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 shrink-0">
                <h4 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#bc955c]" />
                  Historial de Observaciones
                </h4>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {(() => {
                  const status = seguimientoCandidatoInfo.colocado === 'S' || seguimientoCandidatoInfo.status === 4 ? 'Colocado' : (seguimientoCandidatoInfo.fechaRechazo || seguimientoCandidatoInfo.status === 3 ? 'Rechazado' : (seguimientoCandidatoInfo.status === 5 ? 'Cancelado' : 'En Proceso'));
                  if (status !== 'En Proceso') {
                    return (
                      <div className={`p-3 rounded border shadow-sm mb-4 flex items-center justify-between ${status === 'Colocado' ? 'bg-green-50 border-green-200' : (status === 'Rechazado' ? 'bg-red-50 border-red-200' : 'bg-slate-100 border-slate-300')}`}>
                        <div>
                          <h5 className={`font-bold uppercase text-xs mb-0.5 ${status === 'Colocado' ? 'text-green-800' : (status === 'Rechazado' ? 'text-red-800' : 'text-slate-700')}`}>Candidato {status}</h5>
                          <div className={`text-[10px] space-y-1 mt-1 ${status === 'Colocado' ? 'text-green-700' : (status === 'Rechazado' ? 'text-red-700' : 'text-slate-600')}`}>
                            <p>
                              {status === 'Colocado' && `Fecha de colocación: ${seguimientoCandidatoInfo.fechaCol}`}
                              {status === 'Rechazado' && `Fecha de rechazo: ${seguimientoCandidatoInfo.fechaRechazo}`}
                              {status === 'Cancelado' && `El proceso fue cancelado.`}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${status === 'Colocado' ? 'bg-green-200 text-green-800' : (status === 'Rechazado' ? 'bg-red-200 text-red-800' : 'bg-slate-200 text-slate-800')}`}>
                          CERRADO
                        </span>
                      </div>
                    );
                  }
                  return null;
                })()}

                {!seguimientoCandidatoInfo.seguimientos || seguimientoCandidatoInfo.seguimientos.length === 0 ? (
                  <div className="text-center text-slate-400 text-sm py-10 italic">
                    No hay observaciones registradas aún.
                  </div>
                ) : (
                  <div className="relative border-l-2 border-[#bc955c]/30 ml-3 space-y-6">
                    {seguimientoCandidatoInfo.seguimientos.map((seg: any) => (
                      <div key={seg.id} className="relative pl-5">
                        <div className="absolute w-3 h-3 bg-[#bc955c] rounded-full -left-[7px] top-1.5 shadow"></div>
                        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-bold text-xs text-[#235b4e] bg-pink-50 px-2 py-0.5 rounded border border-pink-100">Registro</span>
                            <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">{seg.fecha}</span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                            {seg.observacion || <span className="italic text-slate-400">Sin detalles</span>}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VER PERFIL BUSCADOR */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-2 md:p-4 animate-fade-in text-slate-800 text-left">
          <div className="bg-white rounded-lg border border-gob-border w-[95vw] max-w-5xl flex flex-col p-4 md:p-6 space-y-4 shadow-xl h-[95vh] md:h-[85vh]">
            <div className="flex justify-between items-center border-b border-gob-border pb-3 shrink-0">
              <h3 className="text-lg font-bold text-[#235b4e]">Consultar Perfil de Bolsa de Trabajo</h3>
              <button 
                onClick={() => setShowEditProfileModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
              <BuscadorProfileForm 
                formData={editProfileForm} 
                setFormData={setEditProfileForm} 
                token={token}
                isBuscadorView={true} 
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gob-border mt-4 shrink-0">
              <button 
                onClick={() => setShowEditProfileModal(false)}
                className="bg-slate-200 hover:bg-slate-300 font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-all cursor-pointer text-slate-700 shadow-sm"
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {appToastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 animate-bounce-short">
          <div className="bg-[#175247] text-white px-6 py-3.5 rounded-xl shadow-2xl border border-emerald-400/30 flex items-center gap-3.5 backdrop-blur-md">
            <div className="bg-[#50b5a3]/30 p-2 rounded-full border border-[#50b5a3]/50">
              <CheckCircle className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h5 className="font-extrabold text-xs uppercase tracking-wider text-emerald-100">{appToastMessage.title}</h5>
              <p className="text-xs font-semibold text-white mt-0.5">{appToastMessage.text}</p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CUESTIONARIO EVALUACIÓN BUSCADOR */}
      {activeQuestionnaire && (
        <BuscadorQuestionnaireModal
          token={token}
          seekerId={seekerId}
          tipoPrueba={activeQuestionnaire}
          onClose={() => setActiveQuestionnaire(null)}
          onCompleted={() => {
            setActiveQuestionnaire(null);
            loadPsicometriaStatus();
            alert(`¡Prueba ${activeQuestionnaire} completada e ingresada correctamente al expediente!`);
          }}
        />
      )}

      {/* Modal Solicitudes de Empleo */}
      {showSolicitudModal && (
        <BuscadorSolicitudModal
          isOpen={showSolicitudModal}
          onClose={() => setShowSolicitudModal(false)}
          token={token}
          seekerId={seekerId}
          seekerName={`${seekerProfile?.nombre || ''} ${seekerProfile?.paterno || ''} ${seekerProfile?.materno || ''}`}
          onSolicitudUpdated={refreshSeekerSolicitudes}
          isBuscadorView={true}
        />
      )}

      {/* Modal de Expediente del Buscador */}
      {showExpedienteModal && (
        <ExpedienteBuscadorModal
          token={token || ''}
          buscadorId={seekerId}
          buscadorNombre={`${seekerProfile?.nombre || ''} ${seekerProfile?.paterno || ''} ${seekerProfile?.materno || ''}`.trim() || 'Candidato'}
          onClose={() => setShowExpedienteModal(false)}
        />
      )}

      {/* Modal Premium de Postulación Exitosa */}
      {premiumMessage && (
        <ModalPostulacionExitosa 
          mensaje={premiumMessage} 
          onClose={() => setPremiumMessage(null)} 
        />
      )}

      {/* MODAL GENERAR CV DE BOLSA DE TRABAJO (IMPRESIÓN / VISTA PREVIA) */}
      {showGenerarCvModal && seekerProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 md:p-4 animate-fade-in text-slate-800 text-left print:p-0 print:bg-white print:static print:inset-auto">
          <div className="bg-white rounded-lg border border-gob-border w-[95vw] max-w-5xl flex flex-col p-4 md:p-6 space-y-4 shadow-2xl h-[95vh] print:h-auto print:max-h-none print:w-full print:shadow-none print:border-none print:p-0">
            {/* Header del Modal (Oculto en Impresión) */}
            <div className="flex justify-between items-center border-b border-gob-border pb-3 shrink-0 print:hidden">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#235b4e]/10 border border-[#235b4e]/20">
                  <Printer className="w-5 h-5 text-[#235b4e]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#235b4e] uppercase tracking-wider">
                    Curriculum Vitae — Bolsa de Trabajo (SNE)
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Formato oficial de expediente laboral para {seekerProfile.nombre} {seekerProfile.paterno}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {/* Selector de Plantilla Visual */}
                <div className="flex items-center bg-slate-100 p-1 rounded border border-slate-200 text-xs">
                  <button
                    onClick={() => setCvStyleTemplate('classic')}
                    className={`px-3 py-1 font-bold rounded cursor-pointer transition-all ${
                      cvStyleTemplate === 'classic' ? 'bg-[#235b4e] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Plantilla Clásica (Guinda)
                  </button>
                  <button
                    onClick={() => setCvStyleTemplate('modern')}
                    className={`px-3 py-1 font-bold rounded cursor-pointer transition-all ${
                      cvStyleTemplate === 'modern' ? 'bg-[#005f73] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Plantilla Moderna (Teal)
                  </button>
                </div>

                <button
                  onClick={() => {
                    const cvElem = document.getElementById('cv-printable-area');
                    if (!cvElem) {
                      window.print();
                      return;
                    }
                    const printWin = window.open('', '_blank', 'width=900,height=1000');
                    if (!printWin) {
                      window.print();
                      return;
                    }
                    printWin.document.write(`
                      <!DOCTYPE html>
                      <html lang="es">
                        <head>
                          <meta charset="utf-8" />
                          <title>Curriculum Vitae - ${seekerProfile?.nombre || ''} ${seekerProfile?.paterno || ''}</title>
                          <script src="https://cdn.tailwindcss.com"></script>
                          <style>
                            @page { size: letter portrait; margin: 10mm 15mm 10mm 15mm; }
                            body { font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #1e293b; margin: 0; padding: 0; }
                          </style>
                        </head>
                        <body class="bg-white p-6">
                          <div class="max-w-4xl mx-auto">
                            ${cvElem.innerHTML}
                          </div>
                          <script>
                            window.onload = function() {
                              setTimeout(function() {
                                window.print();
                                window.close();
                              }, 350);
                            };
                          </script>
                        </body>
                      </html>
                    `);
                    printWin.document.close();
                  }}
                  className="bg-[#175247] hover:bg-[#0f3830] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded cursor-pointer transition-all shadow-sm flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-white" />
                  Imprimir / Guardar PDF
                </button>

                <button
                  onClick={() => setShowGenerarCvModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-2xl font-bold cursor-pointer ml-2"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* DOCUMENTO CV IMPRIMIBLE */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-100 print:bg-white print:p-0 print:overflow-visible">
              <div id="cv-printable-area" className="max-w-4xl mx-auto bg-white shadow-lg border border-slate-200 rounded-sm p-8 text-slate-800 font-sans print:shadow-none print:border-none print:p-0 print:max-w-none">
                
                {(() => {
                  const puestoSolicitado = cvActiveSolicitud?.puestoSol || editProfileForm.puestoSolicitado || seekerProfile.ocupacionPrincipal?.descripcion || editProfileForm.habilidades || 'Puesto de Interés no especificado';

                  const escolaridadNombre = editProfileForm.escolaridad?.descripcion || seekerProfile.escolaridad?.descripcion || cvActiveSolicitud?.escolaridad?.descripcion || 'No especificada';

                  const cpVal = editProfileForm.cp || seekerProfile.cp || '';
                  const coloniaNombre = editProfileForm.colonia?.nombre || seekerProfile.colonia?.nombre || editProfileForm.direccion || seekerProfile.direccion || '';
                  const municipioNombre = editProfileForm.municipio?.nombre || seekerProfile.municipio?.nombre || editProfileForm.municipioName || '';
                  const estadoNombre = editProfileForm.estado?.nombre || seekerProfile.estado?.nombre || '';

                  const uParts: string[] = [];
                  if (coloniaNombre) uParts.push(coloniaNombre);
                  if (cpVal) uParts.push(`C.P. ${cpVal}`);
                  if (municipioNombre) uParts.push(municipioNombre);
                  if (estadoNombre) uParts.push(estadoNombre);
                  const ubicacionCompleta = uParts.length > 0 ? uParts.join(', ') : 'Chiapas, México';

                  const targetEscId = editProfileForm.cveEscuela || seekerProfile.cveEscuela;
                  const escMatch = cvCatEscuelas.find((e: any) => Number(e.cveEscuela ?? e.id) === Number(targetEscId));
                  const escuelaNombre = escMatch?.nombre || escMatch?.descripcion || editProfileForm.escuela?.descripcion || seekerProfile.escuela?.descripcion || (targetEscId ? 'Clave de Escuela: ' + targetEscId : 'No registrada');

                  const targetCarId = editProfileForm.cveCarreras || seekerProfile.cveCarreras;
                  const carMatch = cvCatCarreras.find((c: any) => Number(c.cveCarrera ?? c.id) === Number(targetCarId));
                  const carreraNombre = carMatch?.nombre || carMatch?.descripcion || editProfileForm.carrera?.descripcion || seekerProfile.carrera?.descripcion || (targetCarId ? 'Clave de Carrera: ' + targetCarId : 'No registrada');

                  const salarioDeseado = cvActiveSolicitud?.salario ?? editProfileForm.ingresomensual ?? seekerProfile.ingresomensual ?? 0;
                  const habsText = cvActiveSolicitud?.conocimientoyHabilidades || editProfileForm.habilidades || seekerProfile.habilidades || 'Conocimientos generales acordes al perfil profesional.';

                  return (
                    <>
                      {/* ENCABEZADO ESTILO 1: CLÁSICO GUINDA GOB */}
                      {cvStyleTemplate === 'classic' && (
                        <div className="border-b-4 border-[#235b4e] pb-6 mb-6">
                          <div className="flex justify-between items-start">
                            <div>
                              <h1 className="text-3xl font-extrabold text-[#235b4e] uppercase tracking-wide">
                                {seekerProfile.nombre} {seekerProfile.paterno} {seekerProfile.materno}
                              </h1>
                              <h2 className="text-sm font-bold text-[#bc955c] uppercase tracking-widest mt-1">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </h2>
                            </div>
                            <div className="text-right text-[11px] font-mono text-slate-500">
                              <div className="font-bold text-[#235b4e]">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
                              <div>Folio SIVILAB: {seekerProfile.folio || seekerProfile.cveSolicitante || 'SIV-2026'}</div>
                              <div>CURP: {seekerProfile.curp || '—'}</div>
                            </div>
                          </div>

                          {/* Barra de Datos Rápidos de Contacto */}
                          <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-slate-700 font-medium">
                            <div><strong className="text-slate-900 block text-[10px] uppercase font-bold text-slate-500">Teléfono:</strong> {seekerProfile.telefono || 'No registrado'}</div>
                            <div><strong className="text-slate-900 block text-[10px] uppercase font-bold text-slate-500">Correo Electrónico:</strong> {seekerProfile.email || 'No registrado'}</div>
                            <div><strong className="text-slate-900 block text-[10px] uppercase font-bold text-slate-500">Ubicación:</strong> {ubicacionCompleta}</div>
                            <div><strong className="text-slate-900 block text-[10px] uppercase font-bold text-slate-500">Escolaridad:</strong> {escolaridadNombre}</div>
                          </div>
                        </div>
                      )}

                      {/* ENCABEZADO ESTILO 2: MODERNO TEAL */}
                      {cvStyleTemplate === 'modern' && (
                        <div className="bg-[#005f73] text-white -m-8 p-8 mb-6 rounded-t-sm print:-m-0 print:p-6 print:bg-[#005f73]">
                          <div className="flex justify-between items-center">
                            <div>
                              <h1 className="text-3xl font-extrabold uppercase tracking-wide">
                                {seekerProfile.nombre} {seekerProfile.paterno} {seekerProfile.materno}
                              </h1>
                              <p className="text-emerald-200 font-bold text-sm uppercase tracking-widest mt-0.5">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-xs p-3 rounded text-right text-xs font-mono border border-white/20">
                              <div className="font-bold text-emerald-100">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
                              <div className="text-[11px] opacity-90">CURP: {seekerProfile.curp || '—'}</div>
                            </div>
                          </div>
                          <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-emerald-50">
                            <div>📍 {ubicacionCompleta}</div>
                            <div>📞 {seekerProfile.telefono || 'Sin Teléfono'}</div>
                            <div>✉️ {seekerProfile.email || 'Sin Correo'}</div>
                            <div>🎓 {escolaridadNombre}</div>
                          </div>
                        </div>
                      )}

                      {/* SECCIÓN: SEMBLANZA Y RESUMEN CURRICULAR */}
                      {seekerProfile.otrosestudios && (
                        <div className="mb-6">
                          <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b-2 border-[#235b4e]/20 pb-1 mb-2">
                            Semblanza Profesional / Resumen Curricular
                          </h3>
                          <div 
                            className="text-xs text-slate-700 leading-relaxed font-sans prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: seekerProfile.otrosestudios }}
                          />
                        </div>
                      )}

                      {/* SECCIÓN: CONOCIMIENTOS, HABILIDADES Y COMPETENCIAS */}
                      <div className="mb-6">
                        <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b-2 border-[#235b4e]/20 pb-1 mb-3">
                          Conocimientos, Habilidades y Experiencia Relevante
                        </h3>
                        <div className="p-3.5 bg-slate-50 rounded border border-slate-200 text-xs text-slate-700 font-medium leading-relaxed">
                          {habsText}
                        </div>
                      </div>

                      {/* GRID DE ESTUDIOS Y DATOS COMPLEMENTARIOS */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        {/* FORMACIÓN ACADÉMICA */}
                        <div className="space-y-3">
                          <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b-2 border-[#235b4e]/20 pb-1">
                            Formación Académica
                          </h3>
                          <div className="bg-white border border-slate-200 p-3.5 rounded space-y-2 text-xs">
                            <div>
                              <span className="font-bold text-slate-900">Grado Máximo de Estudios:</span>
                              <p className="text-slate-700 font-semibold">{escolaridadNombre}</p>
                            </div>
                            <div>
                              <span className="font-bold text-slate-900">Institución Educativa:</span>
                              <p className="text-slate-700 font-medium">{escuelaNombre}</p>
                            </div>
                            <div>
                              <span className="font-bold text-slate-900">Carrera / Especialidad:</span>
                              <p className="text-slate-700 font-medium">{carreraNombre}</p>
                            </div>
                          </div>
                        </div>

                        {/* DATOS GENERALES Y EXPECTATIVAS */}
                        <div className="space-y-3">
                          <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b-2 border-[#235b4e]/20 pb-1">
                            Expectativas Laborales
                          </h3>
                          <div className="bg-white border border-slate-200 p-3.5 rounded space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="font-bold text-slate-900">Ingreso Mensual Deseado:</span>
                              <span className="text-emerald-700 font-bold font-mono">
                                ${Number(salarioDeseado || 0).toLocaleString()} MXN
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="font-bold text-slate-900">Disponibilidad para Viajar:</span>
                              <span className="font-semibold text-slate-700">{(cvActiveSolicitud?.viajar === 1 || editProfileForm.solViajar === 1) ? 'SÍ' : 'NO'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="font-bold text-slate-900">Disponibilidad para Radicar Fuera:</span>
                              <span className="font-semibold text-slate-700">{(cvActiveSolicitud?.radicar === 1 || editProfileForm.solRadicar === 1) ? 'SÍ' : 'NO'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* PIE DE PÁGINA IMPRESO */}
                      <div className="mt-12 pt-6 border-t border-slate-300 text-center text-xs space-y-1 print:mt-8">
                        <div className="font-bold text-[#235b4e] uppercase tracking-wider">
                          Subsecretaría del Servicio Nacional de Empleo Chiapas
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium">
                          Documento generado a través de la Plataforma Digital SIVILAB | Folio de Expediente #{seekerProfile.folio || seekerProfile.cveSolicitante || seekerProfile.id}
                        </div>
                      </div>
                    </>
                  );
                })()}

              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal estandarizado de Vacante (Solo Lectura) */}
      {showNewVacancyModal && <VacanteFormModal isReadOnly={true} />}

      {/* Modal Desglose Match Score - Buscador */}
      {viewingMatchDetails && viewingMatchDetails.match && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-xl w-full flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-indigo-700 text-white p-4 flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Info className="w-5 h-5 text-indigo-300" />
                  Desglose de Compatibilidad
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Oferta: {viewingMatchDetails.vacante?.puestoOfrecido}
                </p>
              </div>
              <button 
                onClick={() => setViewingMatchDetails(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 font-semibold text-xs">
              <div className="flex flex-col items-center justify-center p-4 bg-indigo-50 border border-indigo-100 rounded-lg">
                <span className="text-4xl font-extrabold text-indigo-700 font-mono tracking-tighter">
                  {viewingMatchDetails.match.scoreTotal}%
                </span>
                <span className="text-[10px] font-bold text-indigo-900 uppercase tracking-widest mt-1">
                  Compatibilidad Total
                </span>
              </div>

              <div className="space-y-3 mt-6">
                {[
                  { label: 'Puesto Ofrecido vs Puesto Deseado', max: 20, score: viewingMatchDetails.match.scorePuesto, color: 'bg-emerald-500' },
                  { label: 'Ocupación Relacionada', max: 20, score: viewingMatchDetails.match.scoreOcupacion, color: 'bg-emerald-500' },
                  { label: 'Experiencia y Conocimientos', max: 10, score: viewingMatchDetails.match.scoreExperiencia, color: 'bg-blue-500' },
                  { label: 'Actividades o Funciones', max: 10, score: viewingMatchDetails.match.scoreActividades, color: 'bg-blue-500' },
                  { label: 'Competencias Laborales', max: 30, score: viewingMatchDetails.match.scoreCompetencias, color: 'bg-indigo-500' },
                  { label: 'Escolaridad Requerida', max: 10, score: viewingMatchDetails.match.scoreEscolaridad, color: 'bg-purple-500' }
                ].map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-end">
                      <span className="font-bold text-slate-700">{item.label}</span>
                      <span className="font-mono text-slate-500 text-[10px] font-bold">{item.score} / {item.max} pts</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                      <div className={`h-full ${item.color} transition-all duration-1000 ease-out`} style={{ width: `${(item.score / item.max) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end border-t border-gob-border">
              <button 
                onClick={() => setViewingMatchDetails(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs uppercase px-5 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar Desglose
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN DE POSTULACIÓN */}
      {postulacionConfirm && !postulacionSuccessData && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded shadow-2xl w-full max-w-lg overflow-hidden animate-slide-up border-t-4 border-[#175247]">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4 text-[#175247]">
                <Briefcase className="w-8 h-8" />
                <h3 className="text-xl font-bold uppercase">Confirmar Postulación</h3>
              </div>
              
              <div className="bg-slate-50 p-4 rounded border border-slate-200 mb-6">
                <p className="font-bold text-lg text-slate-800 mb-1">{postulacionConfirm.vacancy?.ocupacion || postulacionConfirm.vacancy?.puestoOfrecido}</p>
                <p className="text-sm font-bold text-slate-600 mb-2">{postulacionConfirm.vacancy?.empresa?.razonSocial || postulacionConfirm.vacancy?.empresa?.nombre || 'Empresa Confidencial'}</p>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Salario Neto: <span className="font-bold text-emerald-700 font-mono">{formatSalaryMXN(postulacionConfirm.vacancy?.salarioNeto || postulacionConfirm.vacancy?.salario)}</span></span>
                  <span className="text-slate-500">Plazas: <span className="font-bold">{postulacionConfirm.vacancy?.plazas || 1}</span></span>
                </div>
              </div>

              {postulacionConfirm.compatibilityScore !== undefined && postulacionConfirm.compatibilityScore < 50 && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded mb-6 text-xs text-amber-800 font-bold">
                  ⚡ Tu porcentaje de compatibilidad con esta vacante es de apenas {postulacionConfirm.compatibilityScore}%. ¿Estás seguro de que deseas postularte de todos modos?
                </div>
              )}

              <p className="text-sm text-slate-600 mb-6 text-center font-bold">
                ¿Estás seguro que deseas vincularte a esta vacante?
              </p>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setPostulacionConfirm(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold uppercase rounded border border-slate-300 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    api.postularse(token, postulacionConfirm.vacancy.id)
                      .then((res) => {
                        setPostulacionSuccessData({ envioId: res.envioId });
                        api.getPostulaciones(token).then(setSeekerApplications);
                      })
                      .catch(() => {
                        setPostulacionSuccessData({ envioId: 0, error: true });
                      });
                  }}
                  className="px-4 py-2 bg-[#175247] hover:bg-[#0f3830] text-white text-xs font-bold uppercase rounded transition-colors cursor-pointer flex items-center gap-2 shadow-sm"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Sí, estoy seguro
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ÉXITO DE POSTULACIÓN / CARTA DE ENVÍO */}
      {postulacionSuccessData && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl my-8 overflow-hidden animate-scale-in border-t-8 border-[#175247]">
            <div className="p-6 text-center border-b border-slate-100 bg-[#f8faf9]">
              <div className="w-16 h-16 bg-[#175247] rounded-full flex items-center justify-center mx-auto mb-4 text-white shadow-lg shadow-emerald-900/20">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-black text-[#175247] uppercase tracking-tight mb-2">¡Postulación Exitosa!</h2>
              <p className="text-lg text-slate-700 font-medium">
                Has sido vinculado a la vacante <span className="font-bold">"{postulacionConfirm?.vacancy?.ocupacion || postulacionConfirm?.vacancy?.puestoOfrecido}"</span>
              </p>
              
              <div className="mt-6 bg-amber-50 border-2 border-amber-200 p-4 rounded-lg inline-block text-left shadow-sm">
                <div className="flex gap-3">
                  <Info className="w-6 h-6 text-amber-600 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-amber-900 text-base mb-1">INSTRUCCIONES IMPORTANTES</h4>
                    <p className="text-sm text-amber-800 leading-relaxed font-medium">
                      Debes concertar una cita con la empresa para tu entrevista. Imprime o descarga esta carta de presentación y llévala contigo el día de tu cita. El consejero que te atendió ha sido notificado para dar seguimiento a tu caso.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-100">
              {postulacionSuccessData.error ? (
                <p className="text-red-500 font-bold text-center">Hubo un error al generar la carta de envío.</p>
              ) : (
                <div className="bg-white p-4 shadow-sm rounded-lg border border-slate-200 h-[60vh] overflow-hidden relative">
                   <iframe
                      src={`http://localhost:5128/api/Formatos/CartaEnvio/${postulacionSuccessData.envioId}`}
                      className="w-full h-full border-0"
                      title="Carta de Envío"
                    />
                </div>
              )}
            </div>

            <div className="p-5 bg-white border-t border-slate-200 flex justify-end">
              <button
                onClick={() => {
                  setPostulacionSuccessData(null);
                  setPostulacionConfirm(null);
                }}
                className="px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold uppercase rounded transition-all cursor-pointer shadow-md"
              >
                Cerrar y Continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
