import React, { useState, useEffect, Fragment } from 'react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { LogOut, CheckCircle2, CheckCircle, ChevronRight, Briefcase, FileText, Settings, User, Award, Shield, BarChart2, Play, Printer, Zap, Info, PanelLeftClose, PanelLeftOpen, Clock, Building2 } from 'lucide-react';
import { BuscadorProfileForm } from '../components/BuscadorProfileForm';
import { BuscadorQuestionnaireModal } from '../components/BuscadorQuestionnaireModal';
import { BuscadorSolicitudModal } from '../components/BuscadorSolicitudModal';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { ModalPostulacionExitosa } from '../components/ModalPostulacionExitosa';

export default function BuscadorView() {
  const [showGenerarCvModal, setShowGenerarCvModal] = useState(false);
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
    setNewVacancyForm
  } = useAppContext();

  const [activeQuestionnaire, setActiveQuestionnaire] = useState<'TERMAN' | 'ZAVIC' | 'LIFO' | null>(null);
  const [completedTests, setCompletedTests] = useState<Record<string, boolean>>({});
  const [premiumMessage, setPremiumMessage] = useState<string | null>(null);

  const seekerId = Number(seekerProfile?.cveSolicitante || seekerProfile?.id || 0);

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

  return (
    <div className="space-y-8 animate-fade-in gob-card p-8 bg-white text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-gob-border">
        <div>
          <h2 className="text-2xl font-bold text-[#611232]">
            {seekerProfile ? `${seekerProfile.nombre} ${seekerProfile.paterno || ''} ${seekerProfile.materno || ''}` : 'Buscador de Empleo'}
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-1">
            CURP: {seekerProfile?.curp || 'RAML890312HCSMRL02'} | Folio SIVILAB: {seekerProfile?.folio || 'SIV-2026-9482'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Botón Solicitud (Verde si Activa / Naranja-Marrón si Inactiva) */}
          <button
            onClick={() => setShowSolicitudModal(true)}
            className={`font-bold text-xs uppercase tracking-wider px-3.5 py-1.5 rounded cursor-pointer transition-all shadow-xs flex items-center gap-1.5 border ${
              hasActiveSolicitud
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800'
                : 'bg-amber-800 hover:bg-amber-900 text-white border-amber-900'
            }`}
            title="Ver y gestionar solicitudes de empleo"
          >
            <FileText className="w-3.5 h-3.5 text-white" />
            {hasActiveSolicitud ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
                Solicitud Activa
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-300"></span>
                Sin Solicitud Activa
              </>
            )}
          </button>
          <button 
            onClick={async () => {
              const seekerId = seekerProfile?.id || seekerProfile?.cveSolicitante;
              if (token && seekerId) {
                try {
                  const solicitudes = await api.getSolicitudes(token, seekerId);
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
            }}
            className="px-3 py-1.5 text-xs font-bold bg-[#175247] text-white hover:bg-[#0f3830] transition-colors rounded border border-emerald-600/30 cursor-pointer uppercase tracking-wider shadow-sm flex items-center gap-1.5"
            title="Generar e imprimir tu Curriculum Vitae en formato oficial"
          >
            <Printer className="w-3.5 h-3.5 text-white" />
            Generar CV BT
          </button>
          <button 
            onClick={() => setShowEditProfileModal(true)}
            className="px-3 py-1.5 text-xs font-bold bg-[#6f1827] text-white hover:bg-[#53111d] transition-colors rounded border border-[#6f1827] cursor-pointer uppercase tracking-wider shadow-sm"
          >
            Ver Perfil
          </button>
        </div>
      </div>

      {/* Grid de Contenido */}
      <div className={`grid grid-cols-1 gap-8 ${isSidebarCollapsed ? 'lg:grid-cols-1' : 'lg:grid-cols-3'}`}>
        
        {/* Resumen del Perfil */}
        {!isSidebarCollapsed && (
        <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-6">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-2">Perfil del Candidato</h3>
          <div className="space-y-4 text-xs font-medium">
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Puesto de Interés</span>
              <span className="text-slate-800 font-bold">
                {(() => {
                  const activeSol = seekerSolicitudes?.find(s => s?.estatus === 1 || s?.Estatus === 1);
                  const pSol = activeSol?.puestoSol || activeSol?.PuestoSol || activeSol?.PUESTO_SOL;
                  const ocu = activeSol?.ocupacionDesc || activeSol?.OcupacionDesc || seekerProfile?.ocupacionPrincipal?.descripcion || seekerProfile?.ocupacion || 'Sin Ocupación Registrada';
                  return pSol ? (
                    <>{pSol} <span className="text-slate-500 font-normal">| {ocu}</span></>
                  ) : (
                    <>{ocu}</>
                  );
                })()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Escolaridad</span>
              <span className="text-slate-700">{seekerProfile?.escolaridad?.descripcion || '—'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Municipio</span>
              <span className="text-slate-700">{seekerProfile?.municipio?.nombre || '—'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Email</span>
              <span className="text-[#611232] lowercase">{seekerProfile?.email || 'N/D'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Teléfono</span>
              <span className="text-slate-700">{seekerProfile?.telefono || 'N/D'}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-gob-border">
            <button
              onClick={() => {
                setCitaForm({
                  buscadorId: seekerProfile?.id || 0,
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
              className="mt-3 bg-[#6f1827] hover:bg-[#58131e] text-white text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded cursor-pointer transition-colors w-full text-center"
            >
              Agendar Nueva Cita
            </button>
          </div>
        </div>
        )}

        {/* Recomendaciones de Empleo del Motor de Matching */}
        <div className={`${isSidebarCollapsed ? '' : 'lg:col-span-2'} space-y-6 transition-all duration-300`}>
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-[#611232] flex items-center gap-3">
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="p-1.5 hover:bg-slate-100 rounded text-slate-500 transition-colors border border-transparent hover:border-slate-200 cursor-pointer"
                title={isSidebarCollapsed ? "Mostrar Perfil" : "Ocultar Perfil"}
              >
                {isSidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
              </button>
              Recomendaciones de Empleo
            </h3>
            <span className="text-[10px] font-bold text-[#bc955c] bg-[#bc955c]/10 px-2 py-0.5 rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">SNE Matching</span>
          </div>

          <div className="space-y-4">
            {seekerJobs && seekerJobs.length > 0 ? (
              <div className="overflow-hidden rounded border border-gob-border bg-white shadow-sm max-h-64 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50">
                    <tr className="text-slate-500 border-b border-gob-border font-bold uppercase tracking-wider text-[9px]">
                      <th className="p-3">Vacante / Empresa</th>
                      <th className="p-3">Detalles</th>
                      <th className="p-3">Match</th>
                      <th className="p-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {seekerJobs.map((rec: any, i: number) => {
                      const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                      const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';
                      
                      return (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3">
                            <p className="font-bold text-slate-800">{rec.vacante?.puestoOfrecido}</p>
                            <p className="text-[9px] text-slate-500 font-mono mt-0.5">{rec.vacante?.empresa?.nombre}</p>
                          </td>
                          <td className="p-3 font-mono text-[9px] text-slate-500">
                            <div>${rec.vacante?.salario?.toLocaleString()}</div>
                            <div className="mt-0.5">{rec.vacante?.municipio?.nombre}</div>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold font-mono border ${matchBg}`}>
                              ⚡ {scoreTotal}% MATCH
                            </span>
                          </td>
                          <td className="p-3 text-right space-x-1.5 flex justify-end items-center">
                            <button
                              onClick={() => handleViewVacancyDetails(rec.vacante?.id)}
                              className="text-[9px] bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold uppercase px-2 py-1.5 rounded transition-colors inline-flex items-center gap-1 shadow-sm"
                              title="Ver detalles de la vacante"
                            >
                              <FileText className="w-3 h-3 text-slate-500" />
                              Detalles
                            </button>
                            <button
                              onClick={() => setViewingMatchDetails(rec)}
                              className="text-[9px] font-bold uppercase bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1.5 rounded cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1"
                              title="Ver desglose de compatibilidad"
                            >
                              <Info className="w-3 h-3" />
                              Desglose
                            </button>
                            <button 
                              onClick={() => {
                                if (scoreTotal < 50) {
                                  if (!window.confirm(`Tu porcentaje de compatibilidad con esta vacante es de apenas ${scoreTotal}%. ¿Estás seguro de que deseas postularte de todos modos?`)) {
                                    return;
                                  }
                                }
                                // Obtener configuración
                                fetch('http://localhost:5128/api/Configuracion/mensaje-postulacion', {
                                  headers: { 'Authorization': `Bearer ${token}` }
                                })
                                  .then(r => r.json())
                                  .then(data => {
                                    const msg = data.mensajePostulacion || '¡Te has postulado con éxito a esta vacante!';
                                    const enabled = data.habilitarPostulacion !== false; // por defecto true
                                    
                                    if (enabled) {
                                      api.postularse(token, rec.vacante?.id).then(() => {
                                        setPremiumMessage(msg);
                                        api.getPostulaciones(token).then(setSeekerApplications);
                                      }).catch(() => {
                                        setPremiumMessage('Hubo un error al intentar postularte.');
                                      });
                                    } else {
                                      // Mostrar mensaje sin postular realmente
                                      setPremiumMessage(msg);
                                    }
                                  })
                                  .catch(() => {
                                    // Failsafe
                                    api.postularse(token, rec.vacante?.id).then(() => {
                                      setPremiumMessage('¡Te has postulado con éxito a esta vacante! Nuestro equipo revisará tu perfil en breve.');
                                      api.getPostulaciones(token).then(setSeekerApplications);
                                    });
                                  });
                              }}
                              className="text-[9px] font-bold uppercase bg-[#175247] hover:bg-[#0f3830] text-white border border-[#175247] px-2.5 py-1.5 rounded cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1"
                            >
                              <Zap className="w-3 h-3 text-emerald-300" />
                              Postularme
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-8 text-center bg-slate-50 border border-dashed rounded">
                No se encontraron vacantes recomendadas para tu perfil.
              </p>
            )}
          </div>

          {/* Mis Evaluaciones Psicométricas Asignadas */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#611232] uppercase tracking-wider">Mis Evaluaciones Psicométricas Asignadas</h3>
              <span className="text-[10px] text-slate-400 font-bold uppercase">Portal de Evaluación</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { type: 'TERMAN' as const, title: 'Prueba TERMAN', desc: '10 Series de Capacidad Cognitiva', icon: Award, color: 'border-blue-200 bg-blue-50/50' },
                { type: 'ZAVIC' as const, title: 'Prueba ZAVIC', desc: 'Perfil de Valores e Intereses', icon: Shield, color: 'border-emerald-200 bg-emerald-50/50' },
                { type: 'LIFO' as const, title: 'Prueba LIFO', desc: 'Estilos de Trabajo y Estrés', icon: BarChart2, color: 'border-purple-200 bg-purple-50/50' }
              ].map(test => {
                const IconComponent = test.icon;
                const isDone = completedTests[test.type];
                return (
                  <div key={test.type} className={`p-4 rounded-lg border ${test.color} flex flex-col justify-between gap-3 shadow-sm`}>
                    <div className="flex items-start justify-between">
                      <div className="p-2 bg-white rounded border border-slate-200 shadow-xs">
                        <IconComponent className="w-5 h-5 text-[#611232]" />
                      </div>
                      {isDone ? (
                        <span className="px-2 py-0.5 text-[9px] font-extrabold bg-emerald-100 text-emerald-800 rounded border border-emerald-300 uppercase">
                          Completada ✓
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[9px] font-extrabold bg-amber-100 text-amber-800 rounded border border-amber-300 uppercase">
                          Pendiente
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-xs">{test.title}</h4>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5">{test.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveQuestionnaire(test.type)}
                      className={`w-full py-2 px-3 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs ${
                        isDone
                          ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                          : 'bg-[#611232] hover:bg-[#4d0e28] text-white'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" /> {isDone ? 'Volver a Responder' : 'Responder Prueba'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Historial de Postulaciones */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Tus Postulaciones Recientes</h3>
            <div className="space-y-3">
              {seekerApplications && seekerApplications.length > 0 ? (
                <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm max-h-64 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-50">
                      <tr className="text-slate-500 border-b border-slate-200 font-bold uppercase tracking-wider text-[9px]">
                        <th className="p-3">Vacante / Empresa</th>
                        <th className="p-3">Fecha</th>
                        <th className="p-3">Estatus</th>
                        <th className="p-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {seekerApplications.map((app: any) => (
                        <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3">
                            <p className="font-bold text-slate-800">{app.vacante?.puestoOfrecido}</p>
                            <p className="text-[9px] text-slate-500 mt-0.5">{app.vacante?.empresa?.nombre}</p>
                          </td>
                          <td className="p-3 font-mono text-[9px] text-slate-500">
                            <div>Postulado: {new Date(app.fechaEnvio).toLocaleDateString()}</div>
                            <div className="mt-0.5">Folio: {app.folio}</div>
                          </td>
                          <td className="p-3">
                            {app.status === 1 && <span className="px-2 py-0.5 text-[9px] font-bold bg-blue-100 text-blue-700 rounded border border-blue-200">POSTULADO</span>}
                            {app.status === 2 && <span className="px-2 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-700 rounded border border-amber-200">ENTREVISTA</span>}
                            {app.status === 4 && <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-700 rounded border border-emerald-200">COLOCADO</span>}
                            {app.status === 5 && <span className="px-2 py-0.5 text-[9px] font-bold bg-rose-100 text-rose-700 rounded border border-rose-200">RECHAZADO</span>}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => {
                                setSeguimientoCandidatoInfo(app);
                                setShowSeguimientoModal(true);
                              }}
                              className="text-[9px] font-bold uppercase bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded transition-colors shadow-sm inline-flex items-center gap-1.5"
                            >
                              <FileText className="w-3.5 h-3.5 text-[#bc955c]" />
                              Seguimiento
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic text-center py-4">No tienes postulaciones registradas.</p>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* MODAL SEGUIMIENTO SOLO LECTURA */}
      {showSeguimientoModal && seguimientoCandidatoInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex justify-between items-center border-b border-gob-border pb-3">
              <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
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
                            <span className="font-bold text-xs text-[#611232] bg-pink-50 px-2 py-0.5 rounded border border-pink-100">Registro</span>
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
              <h3 className="text-lg font-bold text-[#611232]">Consultar Perfil de Bolsa de Trabajo</h3>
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
                <div className="p-2 rounded-lg bg-[#611232]/10 border border-[#611232]/20">
                  <Printer className="w-5 h-5 text-[#611232]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#611232] uppercase tracking-wider">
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
                      cvStyleTemplate === 'classic' ? 'bg-[#611232] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                        <div className="border-b-4 border-[#611232] pb-6 mb-6">
                          <div className="flex justify-between items-start">
                            <div>
                              <h1 className="text-3xl font-extrabold text-[#611232] uppercase tracking-wide">
                                {seekerProfile.nombre} {seekerProfile.paterno} {seekerProfile.materno}
                              </h1>
                              <h2 className="text-sm font-bold text-[#bc955c] uppercase tracking-widest mt-1">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </h2>
                            </div>
                            <div className="text-right text-[11px] font-mono text-slate-500">
                              <div className="font-bold text-[#611232]">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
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
                          <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b-2 border-[#611232]/20 pb-1 mb-2">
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
                        <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b-2 border-[#611232]/20 pb-1 mb-3">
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
                          <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b-2 border-[#611232]/20 pb-1">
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
                          <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b-2 border-[#611232]/20 pb-1">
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
                        <div className="font-bold text-[#611232] uppercase tracking-wider">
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
    </div>
  );
}
