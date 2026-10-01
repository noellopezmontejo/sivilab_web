import React, { useState, useEffect, Fragment } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import { useAppContext } from '../context/AppContext';
import { User, LogOut, CheckCircle2, ChevronRight, XCircle, Search, Building, Building2, Briefcase, Plus, Users, FileText, Settings, Key, AlertCircle, Info, Clock, CheckCircle, Trash2, Printer, Zap, PanelLeftClose, PanelLeftOpen, Calendar, Edit2, Award, TrendingUp, ClipboardList, Phone, Mail, MapPin, Send, ArrowRight, CornerDownRight, Sparkles, RefreshCw } from 'lucide-react';
import { InclusiveJobTitleInput } from '../components/InclusiveJobTitleInput';
import { BuscadorProfileForm } from '../components/BuscadorProfileForm';
import { PsicometriaManager } from '../components/PsicometriaManager';
import { BuscadorSolicitudModal } from '../components/BuscadorSolicitudModal';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { TalonControlModal } from '../components/TalonControlModal';
import InscribirEventoModal from '../components/InscribirEventoModal';
import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';
import CitaExpedienteModal from '../components/CitaExpedienteModal';
import { ConsejeroDashboard } from '../components/ConsejeroDashboard';
import { BuscadorSearchSelector } from '../components/BuscadorSearchSelector';
import { EmpresaSearchSelector } from '../components/EmpresaSearchSelector';


import { parseVacancyToForm } from '../utils/vacancyUtils';

const LISTA_COMPETENCIAS = [
  'Autonomía',
  'Razonamiento Lógico-Matemático',
  'Negociación',
  'Pensamiento crítico',
  'Trabajo en equipo',
  'Motivación',
  'Proactividad',
  'Liderazgo',
  'Orientación a resultados',
  'Orientación al cliente',
  'Compromiso',
  'Creatividad e innovación',
  'Calidad en el trabajo',
  'Aprendizaje constante',
  'Adaptación al cambio',
  'Tolerancia a la presión',
  'Mejora continua',
  'Análisis y solución de problemas',
  'Planeación estratégica',
  'Comunicación'
];

export default function ConsejeroView() {
  const {
    token,
    userInfo,
    activeRole,
    setProxyEmpresa,
    centrosAtencion,
    programasCitas,
    eventosCitas,
    origenesCitas,
    estatusCitas,
    counselorAppointments,
    citasFilterOffice,
    setCitasFilterOffice,
    citasFilterDateStart,
    setCitasFilterDateStart,
    citasFilterDateEnd,
    setCitasFilterDateEnd,
    currentSession,
    setCurrentSession,
    sessionNotes,
    setSessionNotes,
    sessionAtencionId,
    sessionRecommendations,
    sessionApplications,
    setSessionApplications,
    allVacancies,
    buscadorSearch,
    buscadorSearchResults,
    setBuscadorSearchResults,
    availableCounselors,
    empresaSearch,
    empresaSearchResults,
    recentBuscadores,
    recentEmpresas,
    consejeroTab,
    setConsejeroTab,
    consejeroSubView,
    setConsejeroSubView,
    proxyBuscador,
    proxyBuscadorJobs,
    setProxyBuscadorJobs,
    proxyBuscadorApplications,
    setProxyBuscadorApplications,
    proxyBuscadorAppointments,
    setProxyBuscadorAppointments,
    proxyEmpresa,
    proxyEmpresaVacancies,
    proxyEmpresaApplicants,
    handleSearchBuscadores,
    handleSearchEmpresas,
    handleSelectProxyBuscador,
    handleSelectProxyEmpresa,
    isLoadingProxyEmpresa,
    isLoadingProxyBuscador,
    handleNavigateToManageBuscador,
    handleCreateCitaSubmit,
    handleStartAttention,
    handleFinalizeAttention,
    citaForm,
    setCitaForm,
    setShowNewCitaModal,
    seguimientoVinculados,
    setSeguimientoVinculados,
    seguimientoSinVinculacion,
    setSeguimientoSinVinculacion,
    seguimientoSinAtencion,
    seguimientoMas1MesSinVinculacion,
    refreshSeguimientoData,
    seguimientoFilterOffice,
    setSeguimientoFilterOffice,
    seguimientoFilterMonth,
    setSeguimientoFilterMonth,
    newVacancyForm,
    setNewVacancyForm,
    showNewVacancyModal,
    setShowNewVacancyModal,
    handleCreateVacante,
    resetNewVacancyForm,
    editingVacancyId,
    setEditingVacancyId,
    handleCancelVacante,
    handleReactivarVacante
  } = useAppContext();

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1) return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  const [showNewCompanyModal, setShowNewCompanyModal] = useState(false);
  const [showInscribirEventoModal, setShowInscribirEventoModal] = useState(false);
  const [proxyCompanyForm, setProxyCompanyForm] = useState<any>(null);
  const [proxyCompanySuccess, setProxyCompanySuccess] = useState(false);
  const [selectedVacancyForCandidates, setSelectedVacancyForCandidates] = useState<number | null>(null);

  // Talon de Control Print State
  const [printEnvioId, setPrintEnvioId] = useState<number | null>(null);

  const [cancelingVacante, setCancelingVacante] = useState<any>(null);
  const [cancelForm, setCancelForm] = useState({
    fechaCancelacion: new Date().toISOString().split('T')[0],
    usuarioCancelacion: '',
    motivoPreset: 'Plaza cubierta por otros medios',
    motivoDetalle: ''
  });
  const [viewingCancelDetails, setViewingCancelDetails] = useState<any>(null);

  const [isBuscadorSidebarCollapsed, setIsBuscadorSidebarCollapsed] = useState(false);
  const [selectedVacancyDetails, setSelectedVacancyDetails] = useState<any>(null);
  const [vacancyFolioSearch, setVacancyFolioSearch] = useState('');
  const [isSearchingFolio, setIsSearchingFolio] = useState(false);
  const [isVacancyReadOnly, setIsVacancyReadOnly] = useState(false);

  const handleOpenVacancyDetails = async (vacancyStub: any) => {
    try {
      setIsVacancyReadOnly(true);
      const fullDetails = await api.getVacanteById(token, vacancyStub.id || vacancyStub.cveVacante);
      const formData = parseVacancyToForm(fullDetails);
      setNewVacancyForm(formData);
      setEditingVacancyId(fullDetails.id || fullDetails.cveVacante);
      setShowNewVacancyModal(true);
    } catch (e) {
      alert('Error al cargar los detalles completos de la vacante.');
    }
  };

  const handleSearchSpecificVacancy = async () => {
    if (!vacancyFolioSearch.trim() || !proxyBuscador) return;
    setIsSearchingFolio(true);
    try {
      const matchResult = await api.getBuscadorMatchSpecificVacancy(token, proxyBuscador.id, vacancyFolioSearch.trim());
      if (matchResult && !matchResult.error) {
        // Prepend to proxyBuscadorJobs if not already present, or replace the first one if already present
        setProxyBuscadorJobs((prev: any[]) => {
          const filtered = prev.filter(p => p.vacante?.id !== matchResult.vacante?.id);
          return [matchResult, ...filtered];
        });
        setVacancyFolioSearch('');
      } else {
        alert(matchResult?.error || 'No se encontró una vacante con ese folio.');
      }
    } catch (e: any) {
      alert(e.message || 'Error buscando la vacante. Verifique el folio.');
    } finally {
      setIsSearchingFolio(false);
    }
  };

  const handleOpenCancelModal = (vacante: any) => {
    setCancelingVacante(vacante);
    const defaultUser = userInfo?.nombre || userInfo?.email || 'Lic. Consejero (SIVILAB)';
    setCancelForm({
      fechaCancelacion: new Date().toISOString().split('T')[0],
      usuarioCancelacion: defaultUser,
      motivoPreset: 'Plaza cubierta por otros medios',
      motivoDetalle: ''
    });
  };

  const handleConfirmCancelationSubmit = async () => {
    if (!cancelingVacante) return;
    const finalMotivo = cancelForm.motivoDetalle
      ? `${cancelForm.motivoPreset} - ${cancelForm.motivoDetalle}`
      : cancelForm.motivoPreset;

    await handleCancelVacante(cancelingVacante.id || cancelingVacante.cveVacante, {
      fechaCancelacion: cancelForm.fechaCancelacion,
      usuarioCancelacion: cancelForm.usuarioCancelacion,
      motivoCancelacion: finalMotivo
    });
    setCancelingVacante(null);
  };

  // --- Seguimiento Modal State ---
  const [showSeguimientoModal, setShowSeguimientoModal] = useState(false);
  const [seguimientoCandidatoInfo, setSeguimientoCandidatoInfo] = useState<any>(null);

  // --- Tabs de Gestión del Candidato (modo proxy buscador) ---
  const [candidateActiveTab, setCandidateActiveTab] = useState<'vacantes' | 'postulaciones' | 'seguimiento' | 'perfil' | 'perfilamiento' | 'citas' | 'eventos'>('vacantes');

  // Estados para Inscripción a Eventos en Gestión del Candidato
  const [eventosDisponibles, setEventosDisponibles] = useState<any[]>([]);
  const [isLoadingEventos, setIsLoadingEventos] = useState(false);
  const [inscribiendoEventoId, setInscribiendoEventoId] = useState<number | null>(null);
  const [eventoFiltroVigencia, setEventoFiltroVigencia] = useState<'vigentes' | 'todos'>('vigentes');
  const [eventoSearchTerm, setEventoSearchTerm] = useState('');

  const loadCandidateEventos = async (vigentesOnly?: boolean) => {
    if (!token) return;
    setIsLoadingEventos(true);
    try {
      const isVigentes = vigentesOnly !== undefined ? vigentesOnly : (eventoFiltroVigencia === 'vigentes');
      const data = await api.getEventos(token, isVigentes);
      setEventosDisponibles(data || []);
    } catch (err: any) {
      console.error('Error cargando eventos:', err);
      toast.error('No se pudieron cargar los eventos disponibles');
    } finally {
      setIsLoadingEventos(false);
    }
  };

  const handleInscribirCandidatoAEvento = async (evento: any) => {
    if (!proxyBuscador || !token) return;
    const buscadorId = proxyBuscador.id || proxyBuscador.cveSolicitante;
    if (!buscadorId) {
      Swal.fire('Error', 'No se encontró el identificador del candidato.', 'error');
      return;
    }

    const confirmRes = await Swal.fire({
      title: '¿Inscribir a Evento?',
      html: `¿Deseas inscribir al candidato <b>${proxyBuscador.nombre} ${proxyBuscador.paterno || ''}</b> al evento:<br/><br/><span class="text-[#611232] font-bold text-base">${evento.descripcion || 'Evento'}</span>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#611232',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, inscribir',
      cancelButtonText: 'Cancelar'
    });

    if (!confirmRes.isConfirmed) return;

    setInscribiendoEventoId(evento.cveEvento);
    try {
      await api.inscribirBuscadorEvento(token, evento.cveEvento, buscadorId);
      Swal.fire({
        title: '¡Inscripción Exitosa!',
        text: `El candidato ha sido inscrito correctamente a "${evento.descripcion}".`,
        icon: 'success',
        confirmButtonColor: '#10b981'
      });
      loadCandidateEventos();
    } catch (err: any) {
      Swal.fire('Atención', err.message || 'Error al inscribir al candidato.', 'warning');
    } finally {
      setInscribiendoEventoId(null);
    }
  };

  useEffect(() => {
    if (candidateActiveTab === 'eventos' && proxyBuscador) {
      loadCandidateEventos();
    }
  }, [candidateActiveTab, eventoFiltroVigencia]);

  // Sub-estados para Seguimiento del Candidato
  const [seguimientoTabMode, setSeguimientoTabMode] = useState<'cita' | 'postulacion'>('cita');
  const [selectedSeguimientoAppId, setSelectedSeguimientoAppId] = useState<number | null>(null);

  // Formulario Seguimiento Cita Directa
  const [citaSeguimientoVia, setCitaSeguimientoVia] = useState('Presencial en Oficina');
  const [citaSeguimientoEstatus, setCitaSeguimientoEstatus] = useState('mantener');
  const [citaSeguimientoNota, setCitaSeguimientoNota] = useState('');
  const [isSavingCitaSeguimiento, setIsSavingCitaSeguimiento] = useState(false);

  // Formulario Seguimiento Postulación Directa
  const [postulacionSeguimientoOpcion, setPostulacionSeguimientoOpcion] = useState('Seguimiento');
  const [postulacionSeguimientoVia, setPostulacionSeguimientoVia] = useState('');
  const [postulacionSeguimientoContacto, setPostulacionSeguimientoContacto] = useState('');
  const [postulacionSeguimientoObs, setPostulacionSeguimientoObs] = useState('');
  const [postulacionSeguimientoTipoCausa, setPostulacionSeguimientoTipoCausa] = useState(1);
  const [postulacionSeguimientoCausas, setPostulacionSeguimientoCausas] = useState<number[]>([]);
  const [postulacionSeguimientoCausaSel, setPostulacionSeguimientoCausaSel] = useState('');
  const [isSavingPostulacionSeguimiento, setIsSavingPostulacionSeguimiento] = useState(false);

  // --- Edit Citas and Observaciones State ---
  const [showCitaExpedienteModal, setShowCitaExpedienteModal] = useState(false);
  const [selectedCitaExpediente, setSelectedCitaExpediente] = useState<any>(null);

  const updateCita = async (id: number, form: any) => {
    try {
      await api.updateCita(token, id, form);
      toast.success('Cita actualizada correctamente');
      if (typeof handleSearchBuscadores === 'function') {
         const resp = await api.getCitas(token);
         setCounselorAppointments(resp);
         if (selectedCitaExpediente?.id === id) {
           const updatedCita = resp.find((c: any) => c.id === id);
           setSelectedCitaExpediente(updatedCita);
         }
      }
    } catch (error: any) {
      toast.error(error.message || 'Error al actualizar cita');
    }
  };

  const updateObservacion = async (id: number, text: string) => {
    try {
      await api.updateObservacion(token, id, { observacion: text });
      toast.success('Observación actualizada correctamente');
      
      // Update local state if it's the current opened cita
      if (selectedCitaExpediente) {
        const newObsList = selectedCitaExpediente.observacionesList.map((obs: any) => 
          obs.id === id ? { ...obs, texto: text } : obs
        );
        setSelectedCitaExpediente({ ...selectedCitaExpediente, observacionesList: newObsList });
      }

      if (typeof handleSearchBuscadores === 'function') {
         const resp = await api.getCitas(token);
         setCounselorAppointments(resp);
      }
    } catch (error: any) {
      toast.error(error.message || 'Error al actualizar observación');
    }
  };

  // --- Match Candidatos State ---
  const [matchingBuscadorModal, setMatchingBuscadorModal] = useState<boolean>(false);
  const [matchingVacancyModal, setMatchingVacancyModal] = useState<any>(null);
  const [matchingCandidatesList, setMatchingCandidatesList] = useState<any[]>([]);
  const [isLoadingMatchingCandidates, setIsLoadingMatchingCandidates] = useState(false);
  const [linkingCandidateId, setLinkingCandidateId] = useState<number | null>(null);
  const [viewingMatchDetails, setViewingMatchDetails] = useState<any>(null);

  const handleOpenMatchingCandidatesModal = async (vacante: any) => {
    setMatchingVacancyModal(vacante);
    setIsLoadingMatchingCandidates(true);
    setMatchingCandidatesList([]);
    try {
      const candidates = await api.getVacancyMatchingCandidates(token, vacante.id || vacante.cveVacante);
      setMatchingCandidatesList(candidates);
    } catch (err) {
      console.error('Error al cargar candidatos compatibles:', err);
    } finally {
      setIsLoadingMatchingCandidates(false);
    }
  };

  const handleVincularCandidateToVacante = async (candidateId: number) => {
    if (!matchingVacancyModal) return;
    setLinkingCandidateId(candidateId);
    try {
      await api.vincularCandidatoToVacante(token, matchingVacancyModal.id || matchingVacancyModal.cveVacante, candidateId);
      alert('¡Candidato vinculado exitosamente!');
      handleOpenMatchingCandidatesModal(matchingVacancyModal); // Recargar la lista
    } catch (err) {
      console.error('Error al vincular candidato:', err);
      alert('Hubo un error al vincular el candidato.');
    } finally {
      setLinkingCandidateId(null);
    }
  };

  const [habilidadInput, setHabilidadInput] = useState<string>('');

  const handleAddCompetencia = (comp: string) => {
    const current = newVacancyForm.competencias || newVacancyForm.competenciasList || [];
    if (comp && !current.includes(comp)) {
      const updated = [...current, comp];
      setNewVacancyForm({ ...newVacancyForm, competencias: updated, competenciasList: updated });
    }
  };

  const handleRemoveCompetencia = (comp: string) => {
    const current = newVacancyForm.competencias || newVacancyForm.competenciasList || [];
    const updated = current.filter((c: string) => c !== comp);
    setNewVacancyForm({ ...newVacancyForm, competencias: updated, competenciasList: updated });
  };

  const handleAddHabilidadInput = () => {
    const val = habilidadInput.trim().replace(/,/g, '');
    const current = newVacancyForm.habilidadesList || [];
    if (val && !current.includes(val)) {
      setNewVacancyForm({ ...newVacancyForm, habilidadesList: [...current, val] });
      setHabilidadInput('');
    }
  };

  const handleRemoveHabilidad = (hab: string) => {
    const current = newVacancyForm.habilidadesList || [];
    setNewVacancyForm({ ...newVacancyForm, habilidadesList: current.filter((h: string) => h !== hab) });
  };

  // Idiomas State
  const [idiomaForm, setIdiomaForm] = useState({
    idioma: '',
    nivel: '',
    certificacion: '',
    urlCertificacion: ''
  });

  const handleAddIdioma = () => {
    if (!idiomaForm.idioma || !idiomaForm.nivel) {
      return;
    }
    const newIdioma = {
      id: Date.now(),
      ...idiomaForm
    };
    const currentList = newVacancyForm.idiomasList || [];
    setNewVacancyForm({
      ...newVacancyForm,
      idiomasList: [...currentList, newIdioma]
    });
    setIdiomaForm({
      idioma: '',
      nivel: '',
      certificacion: '',
      urlCertificacion: ''
    });
  };

  const handleRemoveIdioma = (id: number) => {
    const currentList = newVacancyForm.idiomasList || [];
    setNewVacancyForm({
      ...newVacancyForm,
      idiomasList: currentList.filter((i: any) => i.id !== id)
    });
  };

  const [esMismoDomicilio, setEsMismoDomicilio] = useState<boolean>(true);

  const handleSetMismoDomicilio = (isSame: boolean) => {
    setEsMismoDomicilio(isSame);
    const emp = proxyEmpresa;
    if (isSame && emp) {
      setNewVacancyForm((prev: any) => ({
        ...prev,
        ubicacionCP: emp.cp || emp.codigoPostal || '',
        ubicacionEstado: Number(emp.cveEstados) || 30,
        ubicacionMunicipio: Number(emp.cveMunicipios) || 1,
        ubicacionEstadoNombre: emp.estado || 'Chiapas',
        ubicacionMunicipioNombre: emp.municipio || 'Tuxtla Gutiérrez',
        ubicacionColonia: emp.colonia || 'Centro',
        ubicacionCalleNum: (emp.calleNum || emp.direccion || '') + (emp.numExterior ? ' ' + emp.numExterior : ''),
        ubicacionTelefono: emp.telVacante || emp.telefono || '',
        ubicacionCorreo: emp.correoVacante || emp.correo || emp.email || ''
      }));
    } else if (!isSame) {
      setNewVacancyForm((prev: any) => ({
        ...prev,
        ubicacionCP: '',
        ubicacionEstadoNombre: '',
        ubicacionMunicipioNombre: '',
        ubicacionColonia: '',
        ubicacionCalleNum: '',
        ubicacionTelefono: '',
        ubicacionCorreo: ''
      }));
    }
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
  
  // --- Solicitudes Modal State (Proxy) ---
  const [showSolicitudModal, setShowSolicitudModal] = useState(false);
  const [seekerSolicitudes, setSeekerSolicitudes] = useState<any[]>([]);

  useEffect(() => {
    const seekerId = proxyBuscador?.id || proxyBuscador?.cveSolicitante;
    if (token && seekerId) {
      api.getSolicitudes(token, seekerId)
        .then(res => setSeekerSolicitudes(res || []))
        .catch(console.error);
    } else {
      setSeekerSolicitudes([]);
    }
  }, [token, proxyBuscador?.id, proxyBuscador?.cveSolicitante]);

  const hasActiveSolicitud = seekerSolicitudes.some(s => s.estatus === 1 || s.Estatus === 1);

  const refreshSeekerSolicitudes = () => {
    const seekerId = proxyBuscador?.id || proxyBuscador?.cveSolicitante;
    if (token && seekerId) {
      api.getSolicitudes(token, seekerId)
        .then(res => setSeekerSolicitudes(res || []))
        .catch(console.error);
    }
  };
  
  // --- Edit Buscador Profile (Proxy) ---
  const [showEditBuscadorModal, setShowEditBuscadorModal] = useState(false);
  const [editBuscadorForm, setEditBuscadorForm] = useState<any>({
    nombre: '',
    paterno: '',
    materno: '',
    email: '',
    telefono: '',
    cveOcupacion: 0,
    cveEscolaridad: 0,
    ingresomensual: 0,
    cveEstado: 0,
    cveMunicipio: 0,
    habilidades: '',
    habilidadesIds: [],
    modalidades: []
  });

  // Generar CV BT Modal State
  const [showGenerarCvModal, setShowGenerarCvModal] = useState(false);
  const [cvStyleTemplate, setCvStyleTemplate] = useState<'classic' | 'modern'>('classic');
  const [cvActiveSolicitud, setCvActiveSolicitud] = useState<any>(null);
  const [cvCatEscuelas, setCvCatEscuelas] = useState<any[]>([]);
  const [cvCatCarreras, setCvCatCarreras] = useState<any[]>([]);

  // Expediente Buscador State
  const [showExpedienteModal, setShowExpedienteModal] = useState(false);

  // Toast & Spinner State for Consejero Proxy
  const [isSavingProxyBuscador, setIsSavingProxyBuscador] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ title: string; text: string } | null>(null);

  const showToast = (title: string, text: string) => {
    setToastMessage({ title, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleUpdateProxyBuscador = async () => {
    if (!proxyBuscador?.id) return;
    setIsSavingProxyBuscador(true);
    try {
      await api.updateBuscador(token, proxyBuscador.id, editBuscadorForm);
      showToast('¡Información Guardada!', 'Los datos del perfil del candidato se han actualizado correctamente en el sistema.');
      setShowEditBuscadorModal(false);
      handleNavigateToManageBuscador(proxyBuscador.id);
    } catch (error: any) {
      alert(error.message || 'Error al guardar la información del candidato.');
    } finally {
      setIsSavingProxyBuscador(false);
    }
  };

  const handleOpenGenerarCvModal = async () => {
    if (!proxyBuscador) return;
    const seekerId = proxyBuscador.id || proxyBuscador.cveSolicitante;
    try {
      const fullProfile = await api.getBuscadorProfileById(token, seekerId);
      setEditBuscadorForm({ ...proxyBuscador, ...fullProfile });
    } catch {
      setEditBuscadorForm({ ...proxyBuscador });
    }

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

    setShowGenerarCvModal(true);
  };

  const [catClasificacionOcupaciones, setCatClasificacionOcupaciones] = useState<any[]>([]);
  const [catDetalleOcupaciones, setCatDetalleOcupaciones] = useState<any[]>([]);

  useEffect(() => {
    if (showNewVacancyModal && catClasificacionOcupaciones.length === 0) {
      api.getCatClasificacionOcupacion(token)
        .then(res => setCatClasificacionOcupaciones(res))
        .catch(console.error);
    }
  }, [showNewVacancyModal, token, catClasificacionOcupaciones.length]);

  useEffect(() => {
    if (showNewVacancyModal) {
      const clasifId = newVacancyForm.idClasificacionOcupacion || 0;
      api.getDetalleClasificacionOcupacion(token, clasifId)
        .then(res => {
          setCatDetalleOcupaciones(res || []);
          if (!newVacancyForm.idClasificacionOcupacion && newVacancyForm.idOcupacion && res && res.length > 0) {
            const found = res.find((item: any) => item.id === newVacancyForm.idOcupacion);
            if (found && found.cveClasificacion) {
              setNewVacancyForm((prev: any) => ({ ...prev, idClasificacionOcupacion: found.cveClasificacion }));
            }
          }
        })
        .catch(console.error);
    } else {
      setCatDetalleOcupaciones([]);
    }
  }, [showNewVacancyModal, token, newVacancyForm.idClasificacionOcupacion, newVacancyForm.idOcupacion]);
  
  const [catViaSeguimiento, setCatViaSeguimiento] = useState<any[]>([]);
  const [catClasificCausa, setCatClasificCausa] = useState<any[]>([]);
  const [catCausa, setCatCausa] = useState<any[]>([]);
  
  const [seguimientoForm, setSeguimientoForm] = useState({
    opcion: 'Seguimiento',
    fecha: new Date().toISOString().split('T')[0],
    viaSeguimiento: '',
    contacto: '',
    observaciones: '',
    tipoCausa: 1,
    causasRechazo: [] as number[],
    causaSeleccionada: ''
  });
  const [isSavingSeguimiento, setIsSavingSeguimiento] = useState(false);

  const handleUpdateAppObservacion = async (obsId: number, text: string) => {
    try {
      await api.updateObservacion(token, obsId, { observacion: text });
      toast.success('Observación actualizada correctamente');
      setEditObservacionId(null);
      if (proxyBuscador?.id) {
        const updatedApps = await api.getBuscadorPostulacionesForConsejero(token, proxyBuscador.id);
        setProxyBuscadorApplications(updatedApps);
      }
    } catch (e: any) {
      toast.error(e.message || 'Error al actualizar observación');
    }
  };

  const loadSeguimientoCatalogs = async () => {
    try {
      const v = await api.getCatViaSeguimiento(token);
      setCatViaSeguimiento(v);
      const c = await api.getCatClasificCausa(token, 1);
      setCatClasificCausa(c);
      if (c.length > 0) {
        setSeguimientoForm(prev => ({ ...prev, tipoCausa: c[0].id }));
        const sub = await api.getCatCausa(token, c[0].id);
        setCatCausa(sub);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpcionChange = async (opt: string) => {
    setSeguimientoForm(prev => ({ ...prev, opcion: opt, causasRechazo: [], causaSeleccionada: '' }));
    
    let tipoCausaNum = 0;
    if (opt === 'Colocado') tipoCausaNum = 1;
    else if (opt === 'Rechazado') tipoCausaNum = 2;
    else if (opt === 'Cancelado') tipoCausaNum = 3;

    if (tipoCausaNum > 0) {
      try {
        const c = await api.getCatClasificCausa(token, tipoCausaNum);
        setCatClasificCausa(c);
        if (c.length > 0) {
          setSeguimientoForm(prev => ({ ...prev, opcion: opt, tipoCausa: c[0].id }));
          const sub = await api.getCatCausa(token, c[0].id);
          setCatCausa(sub);
        } else {
          setCatCausa([]);
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleOpenSeguimiento = (candidato: any) => {
    setSeguimientoCandidatoInfo(candidato);
    setSeguimientoForm({
      opcion: 'Seguimiento',
      fecha: new Date().toISOString().split('T')[0],
      viaSeguimiento: catViaSeguimiento[0]?.id?.toString() || '',
      contacto: '',
      observaciones: '',
      tipoCausa: catClasificCausa[0]?.id || 1,
      causasRechazo: [],
      causaSeleccionada: ''
    });
    setShowSeguimientoModal(true);
    if (catViaSeguimiento.length === 0) {
      loadSeguimientoCatalogs();
    } else {
      // Refresh default option's catalogs (Colocado defaults to 1 but here Opcion is 'Seguimiento' so it doesn't matter initially)
      handleOpcionChange('Seguimiento');
    }
  };

  const handleSeguimientoTipoCausaChange = async (e: any) => {
    const val = parseInt(e.target.value);
    setSeguimientoForm(prev => ({ ...prev, tipoCausa: val, causaSeleccionada: '' }));
    try {
      const sub = await api.getCatCausa(token, val);
      setCatCausa(sub);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddCausa = () => {
    if (!seguimientoForm.causaSeleccionada) {
      alert("Por favor, seleccione una causa de la lista antes de añadir.");
      return;
    }
    const cId = parseInt(seguimientoForm.causaSeleccionada);
    if (isNaN(cId)) return;
    
    if (!seguimientoForm.causasRechazo.includes(cId)) {
      setSeguimientoForm(prev => ({ ...prev, causasRechazo: [...prev.causasRechazo, cId], causaSeleccionada: '' }));
    } else {
      setSeguimientoForm(prev => ({ ...prev, causaSeleccionada: '' }));
    }
  };

  const handleRemoveCausa = (cId: number) => {
    setSeguimientoForm(prev => ({ ...prev, causasRechazo: prev.causasRechazo.filter((id: number) => id !== cId) }));
  };

  const submitSeguimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const causasNombres = seguimientoForm.causasRechazo
      .map(id => catCausa.find(c => c.id === id)?.descripcion)
      .filter(Boolean)
      .join(', ');

    let observacionCompleta = `Opción: ${seguimientoForm.opcion}`;
    if (seguimientoForm.viaSeguimiento) {
      const viaDesc = catViaSeguimiento.find(v => v.id.toString() === seguimientoForm.viaSeguimiento)?.descripcion;
      if (viaDesc) observacionCompleta += ` | Vía: ${viaDesc}`;
    }
    if (seguimientoForm.contacto) observacionCompleta += ` | Contacto: ${seguimientoForm.contacto}`;
    if (causasNombres) observacionCompleta += ` | Causas: ${causasNombres}`;
    if (seguimientoForm.observaciones) observacionCompleta += ` | Obs: ${seguimientoForm.observaciones}`;

    const payload = {
      cveVacante: seguimientoCandidatoInfo.vacante?.id || seguimientoCandidatoInfo.vacanteId || seguimientoCandidatoInfo.cveVacante || seguimientoCandidatoInfo.CveVacante || 0,
      cveSolicitante: seguimientoCandidatoInfo.buscador?.id || seguimientoCandidatoInfo.cveSolicitante || seguimientoCandidatoInfo.CveSolicitante || seguimientoCandidatoInfo.solicitanteId || 0,
      cveAtencion: seguimientoCandidatoInfo.cveEnvio || seguimientoCandidatoInfo.CveEnvio || seguimientoCandidatoInfo.id || 0,
      opcion: seguimientoForm.opcion,
      observaciones: observacionCompleta,
      contacto: seguimientoForm.contacto,
      viaSeg: parseInt(seguimientoForm.viaSeguimiento || '0'),
      causasRechazoIds: seguimientoForm.causasRechazo
    };
      await api.registrarSeguimientoCandidato(token, payload);
      alert('Seguimiento registrado exitosamente.');
      setShowSeguimientoModal(false);
      if (proxyEmpresa) {
        handleSelectProxyEmpresa(proxyEmpresa);
      }
    } catch (err: any) {
      alert(err.message || 'Error al guardar el seguimiento');
    }
  };

  // --- Handlers de Seguimiento Directo en Pestaña (Cita y Postulación) ---
  const handleSaveCitaSeguimientoDirecto = async (citaId: number) => {
    if (!citaSeguimientoNota.trim()) {
      toast.error('Por favor ingrese las observaciones del seguimiento.');
      return;
    }
    setIsSavingCitaSeguimiento(true);
    try {
      const fullNote = `[Seguimiento - Vía: ${citaSeguimientoVia || 'Presencial'}] ${citaSeguimientoNota.trim()}`;
      
      // 1. Guardar la nota en la cita
      await api.saveNotasSession(token, citaId, fullNote);

      // 2. Si se eligió cambiar el estatus de la cita
      if (citaSeguimientoEstatus && citaSeguimientoEstatus !== 'mantener') {
        const statusLabel = citaSeguimientoEstatus === '2' ? 'Atendida' : (citaSeguimientoEstatus === '4' ? 'No Asistió' : 'Cancelada');
        try {
          await api.updateCitaEstatus(token, citaId, statusLabel, fullNote);
        } catch (e) {
          console.warn('No se pudo actualizar estatus de cita:', e);
        }
      }

      // 3. Recargar citas del candidato
      if (proxyBuscador?.id) {
        const updated = await api.getCitas(token, { seekerId: proxyBuscador.id });
        setProxyBuscadorAppointments(updated);
      }

      toast.success('¡Seguimiento registrado exitosamente en la cita!');
      setCitaSeguimientoNota('');
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar seguimiento de la cita');
    } finally {
      setIsSavingCitaSeguimiento(false);
    }
  };

  const handleSavePostulacionSeguimientoDirecto = async (app: any) => {
    if (!app) {
      toast.error('Seleccione una postulación para registrar el seguimiento.');
      return;
    }
    setIsSavingPostulacionSeguimiento(true);
    try {
      const causasNombres = postulacionSeguimientoCausas
        .map(id => catCausa.find(c => c.id === id)?.descripcion)
        .filter(Boolean)
        .join(', ');

      let observacionCompleta = `Opción: ${postulacionSeguimientoOpcion}`;
      if (postulacionSeguimientoVia) {
        const viaDesc = catViaSeguimiento.find(v => v.id.toString() === postulacionSeguimientoVia)?.descripcion;
        if (viaDesc) observacionCompleta += ` | Vía: ${viaDesc}`;
      }
      if (postulacionSeguimientoContacto) observacionCompleta += ` | Contacto: ${postulacionSeguimientoContacto}`;
      if (causasNombres) observacionCompleta += ` | Causas: ${causasNombres}`;
      if (postulacionSeguimientoObs) observacionCompleta += ` | Obs: ${postulacionSeguimientoObs}`;

      const payload = {
        cveVacante: app.vacante?.id || app.vacanteId || app.cveVacante || app.CveVacante || 0,
        cveSolicitante: proxyBuscador?.id || app.cveSolicitante || 0,
        cveAtencion: app.id || app.cveEnvio || app.CveEnvio || 0,
        opcion: postulacionSeguimientoOpcion,
        observaciones: observacionCompleta,
        contacto: postulacionSeguimientoContacto,
        viaSeg: parseInt(postulacionSeguimientoVia || '0') || 1,
        causasRechazoIds: postulacionSeguimientoCausas
      };

      await api.registrarSeguimientoCandidato(token, payload);
      toast.success('¡Seguimiento de postulación registrado exitosamente!');
      
      // Recargar postulaciones del candidato
      if (proxyBuscador?.id) {
        const updatedApps = await api.getBuscadorPostulacionesForConsejero(token, proxyBuscador.id);
        setProxyBuscadorApplications(updatedApps);
      }
      setPostulacionSeguimientoObs('');
      setPostulacionSeguimientoContacto('');
      setPostulacionSeguimientoCausas([]);
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar seguimiento de la postulación');
    } finally {
      setIsSavingPostulacionSeguimiento(false);
    }
  };

  const handleTabSubmitSeguimiento = async (e: React.FormEvent, app: any) => {
    e.preventDefault();
    if (!app) {
      toast.error('Seleccione una postulación para registrar el seguimiento.');
      return;
    }
    setIsSavingSeguimiento(true);
    try {
      const causasNombres = seguimientoForm.causasRechazo
        .map(id => catCausa.find(c => c.id === id)?.descripcion)
        .filter(Boolean)
        .join(', ');

      let observacionCompleta = `Opción: ${seguimientoForm.opcion}`;
      if (seguimientoForm.viaSeguimiento) {
        const viaDesc = catViaSeguimiento.find(v => v.id.toString() === seguimientoForm.viaSeguimiento)?.descripcion;
        if (viaDesc) observacionCompleta += ` | Vía: ${viaDesc}`;
      }
      if (seguimientoForm.contacto) observacionCompleta += ` | Contacto: ${seguimientoForm.contacto}`;
      if (causasNombres) observacionCompleta += ` | Causas: ${causasNombres}`;
      if (seguimientoForm.observaciones) observacionCompleta += ` | Obs: ${seguimientoForm.observaciones}`;

      const payload = {
        cveVacante: app.vacante?.id || app.vacanteId || app.cveVacante || app.CveVacante || 0,
        cveSolicitante: proxyBuscador?.id || app.cveSolicitante || 0,
        cveAtencion: app.id || app.cveEnvio || app.CveEnvio || 0,
        opcion: seguimientoForm.opcion,
        observaciones: observacionCompleta,
        contacto: seguimientoForm.contacto,
        viaSeg: parseInt(seguimientoForm.viaSeguimiento || '0') || 1,
        causasRechazoIds: seguimientoForm.causasRechazo
      };

      await api.registrarSeguimientoCandidato(token, payload);
      toast.success('¡Seguimiento registrado exitosamente!');
      
      // Recargar postulaciones del candidato
      if (proxyBuscador?.id) {
        const updatedApps = await api.getBuscadorPostulacionesForConsejero(token, proxyBuscador.id);
        setProxyBuscadorApplications(updatedApps);
      }
      setSeguimientoForm(prev => ({
        ...prev,
        opcion: 'Seguimiento',
        contacto: '',
        observaciones: '',
        causasRechazo: [],
        causaSeleccionada: ''
      }));
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar el seguimiento');
    } finally {
      setIsSavingSeguimiento(false);
    }
  };

  const handlePostulacionTipoCausaChange = async (e: any) => {
    const val = parseInt(e.target.value);
    setPostulacionSeguimientoTipoCausa(val);
    setPostulacionSeguimientoCausaSel('');
    try {
      const sub = await api.getCatCausa(token, val);
      setCatCausa(sub);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddPostulacionCausa = () => {
    if (!postulacionSeguimientoCausaSel) {
      toast.warning('Por favor seleccione una causa de la lista antes de añadir.');
      return;
    }
    const cId = parseInt(postulacionSeguimientoCausaSel);
    if (isNaN(cId)) return;
    if (!postulacionSeguimientoCausas.includes(cId)) {
      setPostulacionSeguimientoCausas(prev => [...prev, cId]);
    }
    setPostulacionSeguimientoCausaSel('');
  };

  const handleRemovePostulacionCausa = (cId: number) => {
    setPostulacionSeguimientoCausas(prev => prev.filter(id => id !== cId));
  };

  const [newCompanyForm, setNewCompanyForm] = useState({
    nombre: '',
    rfc: '',
    email: '',
    telefono: '',
    password: '',
    cveEstados: 30,
    cveMunicipios: 1,
    cveLocalidad: 1,
    direccion: '',
    numExterior: '',
    codigoPostal: '',
    cveActividad: 1,
    cveNoTrab: 1,
    psServicio: '',
    puestoPSS: '',
    entrevistador: '',
    puestoEntr: '',
    horarioEntr: '',
    diaEntr: '',
    folioSIISNE: '',
    estado: '',
    municipio: '',
    colonia: ''
  });

  const [loadingNewCompanyCP, setLoadingNewCompanyCP] = useState(false);
  const [newCompanyColonias, setNewCompanyColonias] = useState<{ id: number; code: string; nombre: string }[]>([]);
  const [isNuevaColoniaNewCompany, setIsNuevaColoniaNewCompany] = useState(false);

  const [loadingProxyCP, setLoadingProxyCP] = useState(false);
  const [proxyColonias, setProxyColonias] = useState<{ id: number; code: string; nombre: string }[]>([]);
  const [isNuevaColoniaProxy, setIsNuevaColoniaProxy] = useState(false);

  // CP Watcher for New Company Modal
  useEffect(() => {
    if (newCompanyForm.codigoPostal && newCompanyForm.codigoPostal.length === 5) {
      setLoadingNewCompanyCP(true);
      api.lookupCP(token, newCompanyForm.codigoPostal)
        .then(res => {
          setNewCompanyForm(prev => ({
            ...prev,
            cveEstados: res.estadoId,
            cveMunicipios: res.municipioId,
            cveLocalidad: res.colonias[0]?.id || 1,
            estado: res.estadoNombre,
            municipio: res.municipioNombre,
            colonia: res.colonias[0]?.nombre || ''
          }));
          setNewCompanyColonias(res.colonias);
          setIsNuevaColoniaNewCompany(res.colonias.length === 0);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setNewCompanyColonias([]);
        })
        .finally(() => setLoadingNewCompanyCP(false));
    }
  }, [newCompanyForm.codigoPostal, token]);

  // CP Watcher for Proxy Company Edit Form
  useEffect(() => {
    if (proxyCompanyForm && proxyCompanyForm.cp && proxyCompanyForm.cp.length === 5) {
      setLoadingProxyCP(true);
      api.lookupCP(token, proxyCompanyForm.cp)
        .then(res => {
          setProxyCompanyForm((prev: any) => ({
            ...prev,
            cveEstados: res.estadoId,
            cveMunicipios: res.municipioId,
            cveLocalidad: res.colonias[0]?.id || 1,
            estado: res.estadoNombre,
            municipio: res.municipioNombre,
            colonia: res.colonias[0]?.nombre || prev.colonia
          }));
          setProxyColonias(res.colonias);
          setIsNuevaColoniaProxy(res.colonias.length === 0);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setProxyColonias([]);
        })
        .finally(() => setLoadingProxyCP(false));
    }
  }, [proxyCompanyForm?.cp, token]);

  const handleCreateEmpresaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCompany(token, newCompanyForm);
      alert("Empresa registrada con éxito en el catálogo del sistema.");
      setShowNewCompanyModal(false);
      if (empresaSearch.length >= 2) {
        handleSearchEmpresas(empresaSearch);
      }
    } catch (err: any) {
      alert(err.message || "Error al registrar la empresa.");
    }
  };

  const handleEditVacancyClick = async (vArg: any) => {
    setIsVacancyReadOnly(false);
    let v = vArg;
    if (v.id && v.salario === undefined) {
      try {
        const fullData = await api.getVacanteById(token, v.id);
        if (fullData) v = fullData;
      } catch (err) {
        console.error("Failed to fetch full vacancy details", err);
      }
    }

    if (activeRole === 'CONSEJERO' && !proxyEmpresa && v.empresa) {
      setProxyEmpresa(v.empresa);
    }

    let conocimientosText = '';
    let competenciasList: string[] = v.competenciasList || [];
    let habilidadesList: string[] = [];

    if (v.habilidades) {
      const parts = v.habilidades.split('\n\n');
      for (const part of parts) {
        if (part.startsWith('Competencias: ')) {
          if (!competenciasList || competenciasList.length === 0) {
            competenciasList = part.replace('Competencias: ', '').split(', ').map((s: string) => s.trim()).filter(Boolean);
          }
        } else if (part.startsWith('Habilidades: ')) {
          habilidadesList = part.replace('Habilidades: ', '').split(', ').map((s: string) => s.trim()).filter(Boolean);
        } else if (part.startsWith('Conocimiento y Habilidades:\n')) {
          conocimientosText = (conocimientosText ? conocimientosText + '\n\n' : '') + part.replace('Conocimiento y Habilidades:\n', '');
        } else if (part.startsWith('Prestaciones:\n') || part.startsWith('Observaciones:\n')) {
          // ignorar encabezados antiguos
        } else {
          conocimientosText = (conocimientosText ? conocimientosText + '\n\n' : '') + part;
        }
      }
    }

    let parsedHorarioDe = '09:00';
    let parsedHorarioA = '18:00';
    const horarioStr = v.horarioEntrevista || v.horarioEntr || '';
    if (horarioStr.includes(' - ')) {
      const partsH = horarioStr.split(' - ');
      if (partsH.length === 2) {
        parsedHorarioDe = partsH[0].trim();
        parsedHorarioA = partsH[1].trim();
      }
    }

    let parsedDiasSeleccionados: string[] = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const diasStr = v.diasEntrevista || v.diaEntr || '';
    if (diasStr) {
      parsedDiasSeleccionados = diasStr.split(', ').map((s: string) => s.trim()).filter(Boolean);
    }

    let parsedDiasTipo = v.diasLaboralesTipo;
    if (!parsedDiasTipo) {
      if (parsedDiasSeleccionados.length === 7) parsedDiasTipo = 'Todos los días';
      else if (parsedDiasSeleccionados.length === 5 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].every(d => parsedDiasSeleccionados.includes(d))) parsedDiasTipo = 'Lunes a Viernes';
      else if (parsedDiasSeleccionados.length === 6 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].every(d => parsedDiasSeleccionados.includes(d))) parsedDiasTipo = 'Lunes a Sábado';
      else parsedDiasTipo = 'Sólo algunos días';
    }

    setNewVacancyForm({
      puestoOfrecido: v.puestoOfrecido || '',
      idClasificacionOcupacion: v.cveClasificacionOcupacion || 0,
      idOcupacion: v.cveOcupacion || 2281,
      noPlazas: v.noPlazas || 1,
      salario: v.salario || 0,
      idEscolaridadMin: v.cveEscolaridadMin || 5,
      idEscolaridadMax: v.cveEscolaridadMax || 5,
      edadMin: v.edadMin || 18,
      edadMax: v.edadMax || 60,
      idMunicipio: v.cveMunicipio || 1,
      idEstado: v.cveEstado || 30,
      horarioDe: parsedHorarioDe,
      horarioA: parsedHorarioA,
      diasLaboralesTipo: parsedDiasTipo,
      diasSeleccionados: parsedDiasSeleccionados,
      aclaracionesHorario: v.aclaracionesHorario || '',
      habilidades: conocimientosText,
      competenciasList: competenciasList,
      habilidadesList: habilidadesList,
      modalidades: v.modalidades || ['Presencial'],

      fechaRegistro: v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      folioSilap: v.folioSilap || '',
      tipoVacante: v.tipoVacante || 'Normal',
      tipoContrato: v.tipoContrato || 'Planta',
      turnoLaboral: v.turnoLaboral || 'Matutino',
      causaOrigen: v.causaOrigen || 'Nueva Creación',
      horarioDeCompleto: parsedHorarioDe,
      horarioACompleto: parsedHorarioA,
      edoCivil: v.edoCivil || 'Indistinto',
      genero: v.genero || 'Indistinto',
      licenciaManejo: v.licenciaManejo || 'No requerida',
      cartilla: v.cartilla || 'No requerida',
      disponibilidadViajar: v.modalidades?.includes('Disponibilidad para Viajar') || false,
      disponibilidadRadicarFuera: v.modalidades?.includes('Disponibilidad para Radicar Fuera') || false,
      licenciaMotociclista: v.modalidades?.includes('Licencia de Motociclista') || false,
      pasaporte: v.modalidades?.includes('Pasaporte') || false,
      describeOferta: v.resumenOferta || v.describeOferta || '',
      actividadesRealizar: v.actividadesRealizar || v.actividades || '',
      otrasPrestaciones: v.otrasPrestaciones || '',
      vigencia: v.vigencia || (v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
      estatus: v.estatus || 1,
      experienciaAños: v.experienciaAños || 'Sin experiencia',
      experienciaPuesto: v.experienciaPuesto || 'Ninguna',
      comoEnteroSne: v.comoEnteroSne || 'Redes Sociales',
      discapacidades: v.discapacidades || [],
      tipoDiscapacidadSeleccionada: 'Ninguna',
      observaciones: v.observaciones || '',

      prestacionesLey: v.prestacionesLey !== undefined ? v.prestacionesLey : true,
      capacitacionEntrenamiento: v.capacitacionEntrenamiento !== undefined ? v.capacitacionEntrenamiento : false,
      posibilidadesPlanta: v.posibilidadesPlanta !== undefined ? v.posibilidadesPlanta : false,
      posibilidadesPromocion: v.posibilidadesPromocion !== undefined ? v.posibilidadesPromocion : false,

      ubicacionCP: v.cpUbicacion ? String(v.cpUbicacion) : (v.empresa?.codigoPostal ? String(v.empresa.codigoPostal) : (v.empresa?.cp ? String(v.empresa.cp) : (proxyEmpresa?.codigoPostal ? String(proxyEmpresa.codigoPostal) : (proxyEmpresa?.cp ? String(proxyEmpresa.cp) : '')))),
      ubicacionEstado: v.cveEstado || v.empresa?.cveEstado || proxyEmpresa?.cveEstado || 30,
      ubicacionMunicipio: v.cveMunicipio || v.empresa?.cveMunicipio || proxyEmpresa?.cveMunicipio || 1,
      ubicacionEstadoNombre: v.cveEstado === 30 ? 'Veracruz' : (v.empresa?.estado?.nombre || proxyEmpresa?.estado?.nombre || ''),
      ubicacionMunicipioNombre: v.municipio?.nombre || v.empresa?.municipio?.nombre || proxyEmpresa?.municipio?.nombre || '',
      ubicacionColonia: v.ubicacionColonia || v.colonia || v.empresa?.colonia || proxyEmpresa?.colonia || 'Centro',
      ubicacionCalleNum: v.ubicacionCalleNum || v.direccion || v.empresa?.direccion || proxyEmpresa?.direccion || '',
      ubicacionNuevaColonia: '',
      isNuevaColoniaChecked: false,
      ubicacionLocalidad: v.cveLocalidad || null,

      empresaNombre: v.empresa?.nombre || proxyEmpresa?.nombre || proxyEmpresa?.razonSocial || '',
      empresaTelefono: v.empresa?.telefono || proxyEmpresa?.telefono || '',
      empresaDireccion: v.empresa?.direccion || proxyEmpresa?.direccion || '',
      solicitaNombre: v.solicitaNombre || v.empresa?.psServicio || proxyEmpresa?.psServicio || proxyEmpresa?.contactoNombre || '',
      solicitaPuesto: v.solicitaPuesto || v.empresa?.puestoPSS || proxyEmpresa?.puestoPSS || proxyEmpresa?.contactoPuesto || '',
      entrevistaNombre: v.entrevistaNombre || v.empresa?.entrevistador || proxyEmpresa?.entrevistador || '',
      entrevistaPuesto: v.entrevistaPuesto || v.empresa?.puestoEntr || proxyEmpresa?.puestoEntr || proxyEmpresa?.entrevistaPuesto || '',
      horarioEntrevista: `${parsedHorarioDe} - ${parsedHorarioA}`,
      diasEntrevista: parsedDiasSeleccionados.join(', '),
      ubicacionTelefono: v.ubicacionTelefono || v.empresa?.telefono || proxyEmpresa?.telefono || '',
      ubicacionCorreo: v.ubicacionCorreo || v.empresa?.email || proxyEmpresa?.email || ''
    });

    setEditingVacancyId(v.id);
    setShowNewVacancyModal(true);
    setVacancyModalTab('generales');
  };

  const [seguimientoSubTab, setSeguimientoSubTab] = useState<'vinculados' | 'sin-vinculacion' | 'citados-sin-atencion' | 'mas-1-mes-sin-vinculacion'>('vinculados');
  const [empresaProxyTab, setEmpresaProxyTab] = useState<'ofertas' | 'perfil'>('ofertas');

  useEffect(() => {
    if (proxyEmpresa && !hasPermission('ADMIN_OFERTAS')) {
      setEmpresaProxyTab('perfil');
    }
  }, [proxyEmpresa, userInfo]);

  const [vacancyModalTab, setVacancyModalTab] = useState<'generales' | 'requisitos' | 'empresa' | 'complementaria'>('generales');

  const [vacancyColonias, setVacancyColonias] = useState<{ id: number; code: string; nombre: string }[]>([]);
  const [loadingVacancyCP, setLoadingVacancyCP] = useState(false);

  useEffect(() => {
    if (newVacancyForm.ubicacionCP && newVacancyForm.ubicacionCP.length === 5) {
      setLoadingVacancyCP(true);
      api.lookupCP(token, newVacancyForm.ubicacionCP)
        .then(res => {
          setNewVacancyForm((prev: any) => ({
            ...prev,
            ubicacionEstado: res.estadoId,
            ubicacionMunicipio: res.municipioId,
            ubicacionEstadoNombre: res.estadoNombre,
            ubicacionMunicipioNombre: res.municipioNombre,
            ubicacionColonia: res.colonias[0]?.nombre || prev.ubicacionColonia,
            ubicacionLocalidad: res.colonias[0]?.id || prev.ubicacionLocalidad
          }));
          setVacancyColonias(res.colonias);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setVacancyColonias([]);
        })
        .finally(() => setLoadingVacancyCP(false));
    }
  }, [newVacancyForm.ubicacionCP, token, setNewVacancyForm]);

  const handleAddColonia = () => {
    if (newVacancyForm.ubicacionNuevaColonia.trim()) {
      setNewVacancyForm({
        ...newVacancyForm,
        ubicacionColonia: newVacancyForm.ubicacionNuevaColonia,
        ubicacionNuevaColonia: '',
        isNuevaColoniaChecked: false,
        ubicacionLocalidad: null
      });
    }
  };

  // Sync proxy company form when proxyEmpresa changes
  useEffect(() => {
    if (proxyEmpresa) {
      setProxyCompanyForm({
        nombre: proxyEmpresa.nombre || proxyEmpresa.razonSocial || '',
        rfc: proxyEmpresa.rfc || '',
        correo: proxyEmpresa.email || proxyEmpresa.correo || '',
        telefono: proxyEmpresa.telefono || '',
        cveEstados: proxyEmpresa.cveEstados || 30,
        cveMunicipios: proxyEmpresa.cveMunicipios || 1,
        cveLocalidad: proxyEmpresa.cveLocalidad || 1,
        direccion: proxyEmpresa.direccion || '',
        numExterior: proxyEmpresa.numExterior || '',
        cp: proxyEmpresa.codigoPostal || proxyEmpresa.cp || '',
        cveActividad: proxyEmpresa.cveActividad || 1,
        cveNoTrab: proxyEmpresa.cveNoTrab || 1,
        contactoNombre: proxyEmpresa.psServicio || proxyEmpresa.contactoNombre || '',
        contactoPuesto: proxyEmpresa.puestoPSS || proxyEmpresa.contactoPuesto || '',
        entrevistador: proxyEmpresa.entrevistador || '',
        entrevistaPuesto: proxyEmpresa.puestoEntr || proxyEmpresa.entrevistaPuesto || '',
        horarioEntrevista: proxyEmpresa.horarioEntr || proxyEmpresa.horarioEntrevista || '',
        diasEntrevista: proxyEmpresa.diaEntr || proxyEmpresa.diasEntrevista || '',
        folioSIISNE: proxyEmpresa.folioSIISNE || '',
        password: proxyEmpresa.password || ''
      });
    }
  }, [proxyEmpresa]);

  const handleSaveProxyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      nombre: proxyCompanyForm.nombre,
      rfc: proxyCompanyForm.rfc,
      email: proxyCompanyForm.correo,
      telefono: proxyCompanyForm.telefono,
      password: proxyCompanyForm.password || '123456',
      cveEstados: Number(proxyCompanyForm.cveEstados) || 30,
      cveMunicipios: Number(proxyCompanyForm.cveMunicipios) || 1,
      cveLocalidad: Number(proxyCompanyForm.cveLocalidad) || 1,
      direccion: proxyCompanyForm.direccion || '',
      codigoPostal: proxyCompanyForm.cp || '',
      cveActividad: Number(proxyCompanyForm.cveActividad) || 1,
      cveNoTrab: Number(proxyCompanyForm.cveNoTrab) || 1,
      psServicio: proxyCompanyForm.contactoNombre || '',
      puestoPSS: proxyCompanyForm.contactoPuesto || '',
      entrevistador: proxyCompanyForm.entrevistador || '',
      puestoEntr: proxyCompanyForm.entrevistaPuesto || '',
      horarioEntr: proxyCompanyForm.horarioEntrevista || '',
      diaEntr: proxyCompanyForm.diasEntrevista || '',
      folioSIISNE: proxyCompanyForm.folioSIISNE || ''
    };

    try {
      await api.updateCompanyProfile(token, proxyEmpresa.id, payload);
      setProxyCompanySuccess(true);
      setTimeout(() => setProxyCompanySuccess(false), 4000);
      const updated = await api.getCompanyProfileById(token, proxyEmpresa.id);
      setProxyEmpresa(updated);
    } catch (err: any) {
      alert(err.message || "Error al actualizar la empresa.");
    }
  };

  const handleOpenProxyVacancyModal = () => {
    resetNewVacancyForm();
    // Overwrite Empresa details with proxyEmpresa values
    setNewVacancyForm((prev: any) => ({
      ...prev,
      empresaNombre: proxyEmpresa?.nombre || proxyEmpresa?.razonSocial || '',
      empresaTelefono: proxyEmpresa?.telefono || '',
      empresaDireccion: proxyEmpresa?.direccion || '',
      solicitaNombre: proxyEmpresa?.psServicio || proxyEmpresa?.contactoNombre || '',
      solicitaPuesto: proxyEmpresa?.puestoPSS || proxyEmpresa?.contactoPuesto || '',
      entrevistaNombre: proxyEmpresa?.entrevistador || '',
      entrevistaPuesto: proxyEmpresa?.puestoEntr || proxyEmpresa?.entrevistaPuesto || '',
      horarioEntrevista: proxyEmpresa?.horarioEntr || proxyEmpresa?.horarioEntrevista || '',
      diasEntrevista: proxyEmpresa?.diaEntr || proxyEmpresa?.diasEntrevista || '',
      ubicacionTelefono: proxyEmpresa?.telefono || '',
      ubicacionCorreo: proxyEmpresa?.email || '',
      ubicacionCalleNum: proxyEmpresa?.numExterior || proxyEmpresa?.direccion || '',
      ubicacionColonia: '',
      ubicacionEstado: Number(proxyEmpresa?.cveEstados) || 30,
      ubicacionMunicipio: Number(proxyEmpresa?.cveMunicipios) || 1
    }));
    setShowNewVacancyModal(true);
    setVacancyModalTab('generales');
  };

  const handleAddDiscapacidad = () => {
    const selected = newVacancyForm.tipoDiscapacidadSeleccionada;
    if (selected && selected !== 'Ninguna') {
      if (!newVacancyForm.discapacidades.includes(selected)) {
        setNewVacancyForm({
          ...newVacancyForm,
          discapacidades: [...newVacancyForm.discapacidades, selected]
        });
      }
    }
  };

  const handleRemoveDiscapacidad = (discapacidad: string) => {
    setNewVacancyForm({
      ...newVacancyForm,
      discapacidades: newVacancyForm.discapacidades.filter((d: string) => d !== discapacidad)
    });
  };

  const getVacancyStatusColor = (v: any) => {
    if (v.estatus === 4) return { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Vencida' };
    if (v.estatus === 5) return { bg: 'bg-green-100', text: 'text-green-800', label: 'Colocada' };
    if (v.estatus === 6) return { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Privada' };
    if (v.estatus === 3) return { bg: 'bg-red-100', text: 'text-red-700', label: 'Cancelada' };
    if (v.estatus === 2) return { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Cerrada' };
    if (v.estatus !== 1) return { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Inactiva' };
    
    const placedCount = proxyEmpresaApplicants.filter((a: any) => a.vacante?.id === v.id && (a.colocado === 'S' || a.status === 4)).length;
    const applicantCount = v.postuladosCount !== undefined ? v.postuladosCount : proxyEmpresaApplicants.filter((a: any) => a.vacante?.id === v.id).length;
    
    if (placedCount >= (v.noPlazas || 1)) return { bg: 'bg-green-100', text: 'text-green-700', label: 'Colocada' };
    
    const vigenciaDate = v.vigencia ? new Date(v.vigencia) : null;
    const publishDate = v.createdAt ? new Date(v.createdAt) : null;
    const now = new Date();
    
    if (vigenciaDate && vigenciaDate < now) return { bg: 'bg-red-100', text: 'text-red-700', label: 'Vencida' };
    
    if (vigenciaDate) {
      const diffDays = Math.ceil((vigenciaDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 7 && applicantCount === 0) return { bg: 'bg-red-100', text: 'text-red-700', label: 'Alerta Roja' };
      if (diffDays <= 7) return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Por Vencer' };
    }
    
    if (publishDate) {
      const diffDaysPub = Math.ceil((now.getTime() - publishDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDaysPub >= 15 && applicantCount === 0) return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Sin Post.' };
    }
    
    return { bg: 'bg-green-100', text: 'text-green-700', label: 'Activa' };
  };

  const getVigenciaText = (vigencia: string | undefined | null) => {
    if (!vigencia) return 'N/A';
    const parts = vigencia.split('T')[0].split('-');
    if (parts.length !== 3) return vigencia;
    const vigenciaDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const now = new Date();
    now.setHours(0,0,0,0);
    const diffDays = Math.ceil((vigenciaDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays > 0) return `${vigencia} (falta${diffDays === 1 ? '' : 'n'} ${diffDays} día${diffDays === 1 ? '' : 's'})`;
    if (diffDays < 0) return `${vigencia} (vencida hace ${Math.abs(diffDays)} día${Math.abs(diffDays) === 1 ? '' : 's'})`;
    return `${vigencia} (vence hoy)`;
  };


  return (
    <div className="space-y-8 animate-fade-in gob-card p-8 bg-white text-left">
      <div className="pb-6 border-b border-gob-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#611232]">Bandeja de Atención</h2>
          <p className="text-xs text-slate-500 mt-1">
            {centrosAtencion.find((c: any) => c.id === (userInfo as any)?.cveUnOperativa)?.nombre || 'Oficina SNE'} | {
              (userInfo as any)?.idRol === 1
                ? 'Administrador'
                : (userInfo as any)?.rol === 'OPERADOR OFICINA'
                ? 'Operador Oficina'
                : 'Consejero'
            }: {userInfo?.nombre || 'Lic. Consejero'}
          </p>
        </div>
        {currentSession && (
          <button
            onClick={() => handleFinalizeAttention(currentSession.citaId)}
            className="bg-[#9d2449] hover:bg-[#7e1c3a] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> Finalizar Sesión Activa
          </button>
        )}
      </div>

      {/* Expediente Buscador Modal */}
      {showExpedienteModal && proxyBuscador && (
        <ExpedienteBuscadorModal
          token={token || ''}
          buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante}
          buscadorNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno} ${proxyBuscador.materno || ''}`}
          onClose={() => setShowExpedienteModal(false)}
        />
      )}

        <div className="space-y-6">
          {/* Tab Navigation for Counselor */}
          <div className="flex flex-wrap gap-2">

            <button
              onClick={() => setConsejeroTab('dashboard')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer transition-all inline-flex items-center gap-2 shadow-sm ${
                consejeroTab === 'dashboard'
                  ? 'bg-[#4a90e2] text-white border-[#4a90e2]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#4a90e2] hover:text-[#4a90e2]'
              }`}
            >
              <Award className="w-4 h-4" />
              Dashboard Gamificación
            </button>

            <button
              onClick={() => {
                setConsejeroTab('agenda');
                setCitaForm({
                  buscadorId: 0,
                  cveHorario: 1,
                  fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                  cveOrigen: 1,
                  cveUserConsejero: 0,
                  cveUnOperativa: 1,
                  cveTipoCita: 1,
                  chkEvento: 0,
                  cveEvento: 0,
                  cveEstatus: 1,
                  observaciones: ''
                });
                handleSearchBuscadores('');
              }}
              className={`px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer transition-all inline-flex items-center gap-2 shadow-sm ${
                consejeroTab === 'agenda'
                  ? 'bg-[#4a90e2] text-white border-[#4a90e2]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#4a90e2] hover:text-[#4a90e2]'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Bandeja de Citas
            </button>

            <button
              onClick={() => {
                setConsejeroTab('asignar');
                setCitaForm({
                  buscadorId: 0,
                  cveHorario: 1,
                  fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                  cveOrigen: 1,
                  cveUserConsejero: 0,
                  cveUnOperativa: 1,
                  cveTipoCita: 1,
                  chkEvento: 0,
                  cveEvento: 0,
                  cveEstatus: 1,
                  observaciones: ''
                });
                handleSearchBuscadores('');
              }}
              className={`px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer transition-all inline-flex items-center gap-2 shadow-sm ${
                consejeroTab === 'asignar'
                  ? 'bg-[#4a90e2] text-white border-[#4a90e2]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#4a90e2] hover:text-[#4a90e2]'
              }`}
            >
              <Clock className="w-4 h-4" />
              Asignación de Citas
            </button>

            <button
              onClick={() => {
                setConsejeroTab('gestion');
                setConsejeroSubView('menu');
                handleSearchBuscadores('');
                handleSearchEmpresas('');
              }}
              className={`px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer transition-all inline-flex items-center gap-2 shadow-sm ${
                consejeroTab === 'gestion'
                  ? 'bg-[#4a90e2] text-white border-[#4a90e2]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#4a90e2] hover:text-[#4a90e2]'
              }`}
            >
              <FileText className="w-4 h-4" />
              Gestión de Expedientes
            </button>

            {hasPermission('SEGUIMIENTO_CANDIDATOS') && (
              <button
                onClick={() => setConsejeroTab('seguimiento')}
                className={`px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer transition-all inline-flex items-center gap-2 shadow-sm ${
                  consejeroTab === 'seguimiento'
                    ? 'bg-[#4a90e2] text-white border-[#4a90e2]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#4a90e2] hover:text-[#4a90e2]'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                Seguimiento
              </button>
            )}
          </div>


          {/* TAB CONTENT */}
        <div className="mt-8">
          {consejeroTab === 'dashboard' ? (
            <div className="animate-fade-in">
              <ConsejeroDashboard />
            </div>
          ) : consejeroTab === 'agenda' ? (
            /* Citas Programadas View */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              {/* List of Citas */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-5">
                  <div className="border-b border-slate-100 pb-3 mb-4 flex justify-between items-center flex-wrap gap-2">
                    <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#bc955c]" />
                      Citas Programadas
                    </h3>
                  </div>

                  {/* FILTERS BAR */}
                  {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMIN' || userInfo?.rol === 'OPERADOR OFICINA' || userInfo?.rol === 'CONSEJERO') && (
                    <div className="bg-slate-50/50 p-4 rounded-lg border border-slate-100 flex flex-wrap gap-4 items-end mb-4">
                      {/* Office Filter (Only for Admin) */}
                      {userInfo?.idRol === 1 && (
                        <div className="flex flex-col gap-1.5 min-w-[200px] flex-1">
                          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Filtrar por Oficina</label>
                          <select
                            value={citasFilterOffice}
                            onChange={(e) => setCitasFilterOffice(Number(e.target.value))}
                            className="bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#6f1827] focus:border-[#6f1827] text-slate-800 shadow-sm"
                          >
                            <option value="0">Todas las oficinas</option>
                            {centrosAtencion.map((centro: any) => (
                              <option key={centro.id} value={centro.id}>
                                {centro.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Date Range filters */}
                      <div className="flex flex-col gap-1.5 min-w-[130px] flex-1">
                        <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Desde</label>
                        <input
                          type="date"
                          value={citasFilterDateStart}
                          onChange={(e) => setCitasFilterDateStart(e.target.value)}
                          className="bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#6f1827] focus:border-[#6f1827] w-full text-slate-800 shadow-sm"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5 min-w-[130px] flex-1">
                        <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Hasta</label>
                        <input
                          type="date"
                          value={citasFilterDateEnd}
                          onChange={(e) => setCitasFilterDateEnd(e.target.value)}
                          className="bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#6f1827] focus:border-[#6f1827] w-full text-slate-800 shadow-sm"
                        />
                      </div>

                      {/* Clear filters button */}
                      <button
                        onClick={() => {
                          setCitasFilterOffice(0);
                          setCitasFilterDateStart('');
                          setCitasFilterDateEnd('');
                        }}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-md transition-all cursor-pointer text-xs h-[34px]"
                      >
                        Limpiar
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    {counselorAppointments && counselorAppointments.length > 0 ? (
                      counselorAppointments.map((app: any) => (
                        <div key={app.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-black text-slate-800 text-sm uppercase">{app.buscador?.nombre} {app.buscador?.paterno || ''} {app.buscador?.materno || ''}</h4>
                              {app.estatus === 'Atendido' ? (
                                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-50 text-emerald-700 rounded border border-emerald-200 uppercase tracking-wider">Atendido</span>
                              ) : (
                                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-amber-50 text-amber-700 rounded border border-amber-200 uppercase tracking-wider">Pendiente</span>
                              )}
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mb-1">CURP: {app.buscador?.curp} · {app.tipoCita}</p>
                            
                            <div className="flex flex-wrap items-center gap-2 text-[10px] mt-2">
                              <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                <Calendar size={10} className="text-slate-400" /> {new Date(app.fecha).toLocaleDateString('es-MX')} ({app.hora})
                              </span>
                              {app.consejero && (
                                <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100" title="Consejero Asignado">
                                  <User size={10} className="text-[#6f1827]" /> <span className="font-semibold">Asignado a:</span> {app.consejero.nombre}
                                </span>
                              )}
                              {app.creadoPor && (
                                <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100" title="Generó la Cita">
                                  <Send size={10} className="text-[#bc955c]" /> <span className="font-semibold">Generó:</span> {app.creadoPor.nombre}
                                </span>
                              )}
                            </div>

                            {app.observaciones && (
                              <div className="mt-2 text-[10px] text-slate-600 italic bg-amber-50/50 px-2 py-1 rounded border border-amber-100/50">
                                {app.observaciones}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                            <button
                              onClick={() => {
                                setSelectedCitaExpediente(app);
                                setShowCitaExpedienteModal(true);
                              }}
                              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] uppercase px-3 py-2 rounded transition-all cursor-pointer flex justify-center items-center gap-1"
                              title="Ver Expediente"
                            >
                              <FileText size={12} />
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => app.buscador?.id && handleNavigateToManageBuscador(app.buscador.id)}
                              className="bg-[#6f1827]/10 hover:bg-[#6f1827]/20 text-[#6f1827] font-bold text-[10px] uppercase px-4 py-2 rounded transition-all cursor-pointer text-center"
                            >
                              Gestionar
                            </button>
                            
                            {app.estatus !== 'Atendido' && (
                              <button
                                onClick={() => handleStartAttention(app.buscador.id, app.id)}
                                className="bg-[#611232] hover:bg-[#9d2449] text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded transition-all shadow-sm flex justify-center items-center gap-1.5"
                              >
                                Iniciar <ChevronRight size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic text-center py-10">
                        No hay citas programadas para este rango.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Daily Summary */}
              <div className="bg-white p-6 rounded border border-gob-border space-y-6">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-2">
                  Resumen Diario de Atención
                </h3>
                
                <div className="space-y-4 text-xs font-medium">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 uppercase text-[10px] font-bold">Citas Completadas</span>
                    <span className="text-slate-800 font-bold font-mono">
                      {counselorAppointments.filter((a: any) => a.estatus === 'Atendido').length} / {counselorAppointments.length}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-[#9d2449] to-[#bc955c] h-full transition-all duration-500"
                      style={{
                        width: `${counselorAppointments.length > 0 
                          ? (counselorAppointments.filter((a: any) => a.estatus === 'Atendido').length / counselorAppointments.length) * 100 
                          : 0}%`
                      }}
                    />
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-500 uppercase text-[10px] font-bold">Citas Restantes</span>
                    <span className="text-[#9d2449] font-bold font-mono">
                      {counselorAppointments.filter((a: any) => a.estatus !== 'Atendido').length} por atender
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : consejeroTab === 'asignar' ? (
            /* Asignación de Citas View */
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in flex flex-col text-slate-800">
              
              {/* Header con Gradiente Institucional */}
              <div className="bg-gradient-to-r from-[#611232] to-[#bc955c] p-5 flex justify-between items-center shrink-0">
                <div className="flex flex-col gap-1">
                  <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2.5">
                    <div className="bg-white/20 p-1.5 rounded-lg shadow-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    Asignación de Nueva Cita a Consejero
                  </h3>
                  <p className="text-[11px] text-white/80 font-medium ml-[42px]">
                    Busque un candidato y programe su cita asignándola a un orientador de empleo.
                  </p>
                </div>
              </div>

              {/* Formulario */}
              <div className="p-6 bg-slate-50/50">
                <form onSubmit={handleCreateCitaSubmit} className="space-y-5 text-xs font-semibold">

                  {/* Buscar Solicitante */}
                  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-1.5 block">Buscar Solicitante de Empleo</label>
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
                            onClick={() => handleNavigateToManageBuscador(citaForm.buscadorId)}
                            className="bg-[#175247] hover:bg-[#0f3830] text-white text-[9px] uppercase tracking-wider px-3 py-1.5 rounded transition-all cursor-pointer shadow-sm ml-2"
                          >
                            Gestionar Perfil
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCitaForm({ ...citaForm, buscadorId: 0 });
                            handleSearchBuscadores('');
                          }}
                          className="text-emerald-700 hover:text-emerald-950 font-extrabold underline cursor-pointer px-2"
                        >
                          Cambiar
                        </button>
                      </div>
                    )}
                  </div>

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
                        id="inlineChkEvento"
                        checked={citaForm.chkEvento === 1}
                        onChange={(e) => setCitaForm({ ...citaForm, chkEvento: e.target.checked ? 1 : 0, cveEvento: e.target.checked ? (eventosCitas[0]?.id || 0) : 0 })}
                        className="h-4 w-4 text-[#611232] border-slate-300 rounded focus:ring-[#611232] cursor-pointer"
                      />
                      <label htmlFor="inlineChkEvento" className="text-slate-700 font-extrabold text-xs cursor-pointer select-none">La cita está vinculada a un evento especial</label>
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
                    <textarea 
                      value={citaForm.observaciones}
                      onChange={(e) => setCitaForm({ ...citaForm, observaciones: e.target.value })}
                      className="w-full p-3 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] text-slate-700 bg-white min-h-[90px] font-sans shadow-2xs transition-all resize-y"
                      placeholder="Escriba aquí los comentarios adicionales para el consejero..."
                    />
                  </div>

                  {/* Botones de Acción */}
                  <div className="flex justify-end gap-3 pt-5 border-t border-slate-200 mt-2">
                    <button 
                      type="button"
                      onClick={() => {
                        setCitaForm({
                          buscadorId: 0,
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
                        handleSearchBuscadores('');
                      }}
                      className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-800 font-extrabold text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg transition-all cursor-pointer shadow-sm"
                    >
                      Limpiar
                    </button>
                    <button 
                      type="submit"
                      className="bg-[#611232] hover:bg-[#7e1c3a] text-white font-extrabold text-xs uppercase tracking-wider px-6 py-2.5 rounded-lg transition-all cursor-pointer shadow-md flex items-center gap-2"
                    >
                      <span>Confirmar y Asignar Cita</span>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? (
            /* ── SEGUIMIENTO DE BUSCADORES ── */
            <div className="animate-fade-in space-y-6 text-slate-800">
              {/* Header con Gradiente Institucional */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-[#611232] to-[#bc955c] p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2.5">
                      <div className="bg-white/20 p-1.5 rounded-lg shadow-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-amber-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </div>
                      Módulo de Seguimiento de Candidatos
                    </h3>
                    <p className="text-[11px] text-white/80 font-medium ml-[42px]">
                      Supervisión de vinculaciones activas y orientados sin canalización.
                    </p>
                  </div>
                  <button
                    onClick={() => refreshSeguimientoData()}
                    className="bg-white/20 hover:bg-white/30 text-white font-extrabold text-[10px] uppercase tracking-wider px-4 py-2.5 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    ↻ Actualizar Listados
                  </button>
                </div>
              </div>

              {/* FILTROS DE SEGUIMIENTO */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-wrap gap-5 items-end text-xs text-slate-800 shadow-sm">
                {/* Office Filter (Only for Admin) */}
                {userInfo?.idRol === 1 && (
                  <div className="flex flex-col gap-1.5 min-w-[250px] flex-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-0.5 block">Filtrar por Oficina</label>
                    <select
                      value={seguimientoFilterOffice}
                      onChange={(e) => setSeguimientoFilterOffice(Number(e.target.value))}
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] bg-white text-slate-700 shadow-2xs transition-all cursor-pointer"
                    >
                      <option value="0">Todas las oficinas</option>
                      {centrosAtencion.map((centro: any) => (
                        <option key={centro.id} value={centro.id}>
                          {centro.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Month filter (For Everyone) */}
                <div className="flex flex-col gap-1.5 min-w-[200px] flex-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5 mb-0.5 block">Filtrar por Mes de Atención</label>
                  <input
                    type="month"
                    value={seguimientoFilterMonth}
                    onChange={(e) => setSeguimientoFilterMonth(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] text-slate-700 bg-white font-sans shadow-2xs transition-all cursor-pointer"
                  />
                </div>

                <div className="flex gap-3 mt-2 sm:mt-0">
                  <button
                    onClick={() => refreshSeguimientoData()}
                    className="bg-[#611232] hover:bg-[#7e1c3a] text-white font-extrabold px-5 py-2.5 rounded-lg transition-all cursor-pointer text-xs flex items-center gap-2 shadow-md"
                  >
                    <Search className="w-4 h-4" /> Buscar
                  </button>
                  <button
                    onClick={() => {
                      setSeguimientoFilterOffice(0);
                      setSeguimientoFilterMonth('');
                      if (setSeguimientoVinculados) setSeguimientoVinculados([]);
                      if (setSeguimientoSinVinculacion) setSeguimientoSinVinculacion([]);
                    }}
                    className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-600 font-extrabold px-5 py-2.5 rounded-lg transition-all cursor-pointer text-xs shadow-sm"
                  >
                    Limpiar Filtros
                  </button>
                </div>
              </div>

              {/* Sub-Tabs Navigation */}
              <div className="flex flex-wrap border-b border-slate-200 pb-px gap-y-2 gap-x-6 px-1">
                <button
                  onClick={() => setSeguimientoSubTab('vinculados')}
                  className={`pb-3 font-extrabold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
                    seguimientoSubTab === 'vinculados'
                      ? 'border-[#611232] text-[#611232]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Vinculados en Proceso <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] ml-1">{seguimientoVinculados.length}</span>
                </button>
                <button
                  onClick={() => setSeguimientoSubTab('sin-vinculacion')}
                  className={`pb-3 font-extrabold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
                    seguimientoSubTab === 'sin-vinculacion'
                      ? 'border-[#611232] text-[#611232]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Citados sin Vinculación <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] ml-1">{seguimientoSinVinculacion.length}</span>
                </button>
                <button
                  onClick={() => setSeguimientoSubTab('citados-sin-atencion')}
                  className={`pb-3 font-extrabold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
                    seguimientoSubTab === 'citados-sin-atencion'
                      ? 'border-[#611232] text-[#611232]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Citados sin Atención <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] ml-1">{seguimientoSinAtencion.length}</span>
                </button>
                <button
                  onClick={() => setSeguimientoSubTab('mas-1-mes-sin-vinculacion')}
                  className={`pb-3 font-extrabold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
                    seguimientoSubTab === 'mas-1-mes-sin-vinculacion'
                      ? 'border-[#611232] text-[#611232]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  +1 Mes sin Vinculación <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] ml-1">{seguimientoMas1MesSinVinculacion.length}</span>
                </button>
              </div>

              {seguimientoSubTab === 'vinculados' ? (
                /* Vinculados Table */
                <div className="bg-transparent overflow-hidden">
                  {seguimientoVinculados.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {seguimientoVinculados.map((item: any) => (
                        <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-black text-slate-800 text-sm uppercase">{item.buscador?.nombre} {item.buscador?.paterno} {item.buscador?.materno}</h4>
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5">CURP: {item.buscador?.curp} · {item.buscador?.telefono || '—'}</p>
                            <div className="mt-2 flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-xs text-slate-700 uppercase">{item.vacante?.puestoOfrecido}</span>
                              <span className="text-[10px] text-slate-400 font-mono uppercase">{item.vacante?.empresa} ({item.vacante?.noVacante})</span>
                              <span className="text-[9px] font-mono text-slate-400 mt-0.5">| Envío: {item.fechaEnvio}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                            <span className={`px-2.5 py-1 rounded text-[9px] font-bold uppercase ${
                              item.status === 2 ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-blue-100 text-blue-700 border border-blue-200'
                            }`}>
                              {item.statusDesc}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleNavigateToManageBuscador(item.buscador?.id)}
                              className="bg-[#611232]/10 hover:bg-[#611232]/20 text-[#611232] font-bold text-[10px] uppercase px-4 py-2 rounded transition-all cursor-pointer"
                            >
                              Gestionar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-5">
                      <p className="text-xs text-slate-400 italic text-center py-10">No hay buscadores actualmente vinculados en proceso.</p>
                    </div>
                  )}
                </div>
            ) : seguimientoSubTab === 'sin-vinculacion' ? (
                /* Sin Vinculacion Table */
                <div className="bg-transparent overflow-hidden">
                  {seguimientoSinVinculacion.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {seguimientoSinVinculacion.map((item: any) => (
                        <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-black text-slate-800 text-sm uppercase">{item.nombre} {item.paterno} {item.materno}</h4>
                              <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border uppercase tracking-wider ${item.ultimaCita?.estatus === 'Atendido' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                {item.ultimaCita?.estatus || 'Pendiente'}
                              </span>
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mb-1">CURP: {item.curp} · {item.telefono || '—'}</p>
                            <div className="flex flex-wrap items-center gap-3 text-[10px] mt-2">
                              <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                <Calendar size={10} className="text-slate-400" /> Última cita: {item.ultimaCita?.fecha ? new Date(item.ultimaCita.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                              </span>
                              {item.ultimaCita?.hora && (
                                <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                  <Clock size={10} className="text-[#9d2449]" /> {item.ultimaCita.hora}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                            <button
                              type="button"
                              onClick={() => handleNavigateToManageBuscador(item.id)}
                              className="bg-[#611232]/10 hover:bg-[#611232]/20 text-[#611232] font-bold text-[10px] uppercase px-4 py-2 rounded transition-all cursor-pointer"
                            >
                              Vincular / Gestionar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-5">
                      <p className="text-xs text-slate-400 italic text-center py-10">No hay buscadores citados pendientes de vinculación.</p>
                    </div>
                  )}
                </div>
              ) : seguimientoSubTab === 'citados-sin-atencion' ? (
                /* Citados sin Atención Table */
                <div className="bg-transparent overflow-hidden">
                  {seguimientoSinAtencion.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {seguimientoSinAtencion.map((item: any) => (
                        <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-black text-slate-800 text-sm uppercase">{item.nombre} {item.paterno} {item.materno}</h4>
                              <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border uppercase tracking-wider ${item.ultimaCita?.estatus === 'Atendido' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                {item.ultimaCita?.estatus || 'Pendiente'}
                              </span>
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mb-1">CURP: {item.curp} · {item.telefono || '—'}</p>
                            <div className="flex flex-wrap items-center gap-3 text-[10px] mt-2">
                              <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                <Calendar size={10} className="text-slate-400" /> Última cita: {item.ultimaCita?.fecha ? new Date(item.ultimaCita.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                              </span>
                              {item.ultimaCita?.hora && (
                                <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                  <Clock size={10} className="text-[#9d2449]" /> {item.ultimaCita.hora}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                            <button
                              type="button"
                              onClick={() => handleNavigateToManageBuscador(item.id)}
                              className="bg-[#611232]/10 hover:bg-[#611232]/20 text-[#611232] font-bold text-[10px] uppercase px-4 py-2 rounded transition-all cursor-pointer"
                            >
                              Vincular / Gestionar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-5">
                      <p className="text-xs text-slate-400 italic text-center py-10">No hay buscadores citados sin atención.</p>
                    </div>
                  )}
                </div>
              ) : (
                /* +1 Mes sin Vinculación Table */
                <div className="bg-transparent overflow-hidden">
                  {seguimientoMas1MesSinVinculacion.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {seguimientoMas1MesSinVinculacion.map((item: any) => (
                        <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-black text-slate-800 text-sm uppercase">{item.nombre} {item.paterno} {item.materno}</h4>
                              <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border uppercase tracking-wider ${item.ultimaCita?.estatus === 'Atendido' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                {item.ultimaCita?.estatus || 'Pendiente'}
                              </span>
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mb-1">CURP: {item.curp} · {item.telefono || '—'}</p>
                            <div className="flex flex-wrap items-center gap-3 text-[10px] mt-2">
                              <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                <Calendar size={10} className="text-slate-400" /> Última cita: {item.ultimaCita?.fecha ? new Date(item.ultimaCita.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                              </span>
                              {item.ultimaCita?.hora && (
                                <span className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                  <Clock size={10} className="text-[#9d2449]" /> {item.ultimaCita.hora}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                            <button
                              type="button"
                              onClick={() => handleNavigateToManageBuscador(item.id)}
                              className="bg-[#611232]/10 hover:bg-[#611232]/20 text-[#611232] font-bold text-[10px] uppercase px-4 py-2 rounded transition-all cursor-pointer"
                            >
                              Vincular / Gestionar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-5">
                      <p className="text-xs text-slate-400 italic text-center py-10">No hay buscadores con más de 1 mes sin vinculación.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* ── GESTIÓN DE EXPEDIENTES ── */
            <div className="animate-fade-in space-y-6">
              {currentSession && proxyBuscador && currentSession.buscador?.id === proxyBuscador.id && (
                <div className="bg-white rounded border-l-4 border-l-[#6f1827] border-y border-r border-gob-border p-4 shadow-sm space-y-4 mb-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div>
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-[#bc955c]/10 text-[#a57f2c] rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">ATENCIÓN EN CURSO</span>
                      <h3 className="text-sm font-bold text-[#611232] mt-1 uppercase tracking-wider">
                        {currentSession.buscador?.nombre} {currentSession.buscador?.paterno || ''} {currentSession.buscador?.materno || ''}
                      </h3>
                    </div>
                    <button
                      onClick={() => handleFinalizeAttention(currentSession.citaId)}
                      className="bg-[#9d2449] hover:bg-[#7e1c3a] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Finalizar Sesión
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Notas del Expediente de Orientación</label>
                    <textarea
                      rows={3}
                      placeholder="Escriba aquí los comentarios detallados de la entrevista, habilidades encontradas, o recomendaciones brindadas al buscador..."
                      className="w-full border border-gob-border p-3 rounded text-xs focus:outline-none focus:border-[#4a90e2] font-sans text-slate-800 bg-slate-50"
                      value={sessionNotes}
                      onChange={(e) => setSessionNotes(e.target.value)}
                    />
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-400 italic">Guarde su avance antes de finalizar la atención.</span>
                      <button
                        onClick={() => {
                          if (!sessionNotes.trim()) {
                            toast.error('Por favor introduzca observaciones de atención.');
                            return;
                          }
                          api.saveNotasSession(token, sessionAtencionId!, sessionNotes).then(() => {
                            toast.success('Notas de atención guardadas con éxito en el expediente del buscador.');
                          }).catch(err => toast.error(err.message || 'Error al guardar notas'));
                        }}
                        className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer shadow-sm"
                      >
                        Guardar Notas
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {consejeroSubView === 'menu' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Tarjeta Buscador */}
                    {hasPermission('ADMIN_BUSCADORES') && (
                      <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4">
                        <div className="flex items-center justify-between border-b border-gob-border pb-3 mb-4">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center justify-center w-9 h-9 rounded bg-[#6f1827]/10 text-[#6f1827]">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                            </span>
                            <div>
                              <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">Gestionar Buscador</h3>
                              <p className="text-[10px] text-slate-400 mt-0.5">Editar perfil, ver recomendaciones y postulaciones</p>
                            </div>
                          </div>
                          <button
                            onClick={() => setShowNuevoBuscadorModal(true)}
                            className="bg-white border border-[#6f1827] text-[#6f1827] hover:bg-[#6f1827] hover:text-white px-3 py-1.5 rounded flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Plus size={14} /> Nuevo Buscador
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Buscar por nombre, CURP o folio…"
                            value={buscadorSearch}
                            onChange={(e) => handleSearchBuscadores(e.target.value)}
                            className="w-full border border-gob-border rounded px-3 py-2.5 text-xs font-medium focus:outline-none focus:border-[#6f1827] bg-white placeholder:text-slate-400 text-slate-800"
                          />
                          {buscadorSearchResults.length > 0 && (
                            <ul className="absolute z-20 w-full bg-white border border-gob-border rounded shadow-xl mt-1 divide-y divide-slate-100 max-h-48 overflow-y-auto">
                              {buscadorSearchResults.map((b: any) => (
                                <li
                                  key={b.id}
                                  className="px-3 py-2.5 cursor-pointer hover:bg-[#6f1827]/5 transition-colors"
                                  onClick={() => handleSelectProxyBuscador(b)}
                                >
                                  <p className="text-xs font-bold text-slate-800">{b.nombre} {b.paterno} {b.materno}</p>
                                  <p className="text-[10px] text-slate-500 font-mono">CURP: {b.curp} | Folio: {b.folio || b.cveSolicitante || b.id}</p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 italic">Escribe al menos 2 caracteres para buscar</p>
                        {recentBuscadores.length > 0 && (
                          <div className="pt-3 border-t border-gob-border mt-3">
                            <p className="text-[10px] font-bold text-[#611232] uppercase mb-2">Últimos registros</p>
                            <div className="flex flex-wrap gap-2">
                              {recentBuscadores.map((b: any) => (
                                <button
                                  key={b.id}
                                  onClick={() => handleSelectProxyBuscador(b)}
                                  className="bg-white border border-[#6f1827]/30 rounded-full px-3 py-1 text-[10px] font-semibold text-slate-700 hover:bg-[#6f1827] hover:text-white transition-colors flex items-center gap-1 shadow-sm"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#6f1827] inline-block mr-0.5"></span>
                                  {b.nombre} {b.paterno}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 6. CONTENIDO: INSCRIPCIÓN A EVENTOS */}
                        {candidateActiveTab === 'eventos' && (
                          <div className="space-y-4">
                            {/* Cabecera y Filtros */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-3">
                              <div>
                                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                  <Sparkles className="w-4 h-4 text-[#611232]" />
                                  Inscripción a Eventos de Empleo ({
                                    (eventosDisponibles || []).filter((e: any) => {
                                      if (!eventoSearchTerm.trim()) return true;
                                      const term = eventoSearchTerm.toLowerCase();
                                      const desc = (e.descripcion || '').toLowerCase();
                                      const sede = (e.sede || e.direccion || e.lugar || '').toLowerCase();
                                      return desc.includes(term) || sede.includes(term);
                                    }).length
                                  })
                                </h4>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  Inscribe a <strong>{proxyBuscador.nombre} {proxyBuscador.paterno || ''}</strong> a ferias de empleo y jornadas laborales activas.
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  value={eventoFiltroVigencia}
                                  onChange={(e) => {
                                    const val = e.target.value as 'vigentes' | 'todos';
                                    setEventoFiltroVigencia(val);
                                    loadCandidateEventos(val === 'vigentes');
                                  }}
                                  className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#611232] cursor-pointer"
                                >
                                  <option value="vigentes">Solo Vigentes</option>
                                  <option value="todos">Todos los Eventos</option>
                                </select>

                                <div className="relative">
                                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                                  <input
                                    type="text"
                                    placeholder="Buscar evento o sede..."
                                    value={eventoSearchTerm}
                                    onChange={(e) => setEventoSearchTerm(e.target.value)}
                                    className="pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs w-48 sm:w-56 focus:outline-none focus:ring-1 focus:ring-[#611232]"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => loadCandidateEventos()}
                                  disabled={isLoadingEventos}
                                  className="p-1.5 bg-white border border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer shadow-2xs"
                                  title="Recargar eventos"
                                >
                                  <RefreshCw className={`w-4 h-4 ${isLoadingEventos ? 'animate-spin text-[#611232]' : ''}`} />
                                </button>
                              </div>
                            </div>

                            {/* Alerta de Cita Activa si aplica */}
                            {(() => {
                              const hasActiveCita = proxyBuscadorAppointments?.some((c: any) => c.estatus === 1 || c.cveEstatus === 1) || 
                                                    (!!currentSession && currentSession.buscadorId === (proxyBuscador.id || proxyBuscador.cveSolicitante));
                              
                              if (!hasActiveCita) {
                                return (
                                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5 shadow-2xs">
                                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div className="flex-1">
                                      <strong className="font-bold">Aviso de Validación:</strong> El candidato no registra actualmente una cita o sesión de atención en estatus <em>Activa</em>. Si el sistema requiere una cita activa para procesar la inscripción, puedes agendarla en la pestaña <button type="button" onClick={() => setCandidateActiveTab('citas')} className="font-bold underline text-[#611232] hover:text-[#4a0d26] cursor-pointer">Citas del Candidato</button>.
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            })()}

                            {/* Lista de Eventos */}
                            {isLoadingEventos ? (
                              <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-slate-200">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#611232]"></div>
                                <p className="text-xs text-slate-500 mt-3 font-medium">Cargando eventos disponibles...</p>
                              </div>
                            ) : (() => {
                              const filteredList = (eventosDisponibles || []).filter((e: any) => {
                                if (!eventoSearchTerm.trim()) return true;
                                const term = eventoSearchTerm.toLowerCase();
                                const desc = (e.descripcion || '').toLowerCase();
                                const sede = (e.sede || e.direccion || e.lugar || '').toLowerCase();
                                const idStr = String(e.cveEvento || '');
                                return desc.includes(term) || sede.includes(term) || idStr.includes(term);
                              });

                              if (filteredList.length === 0) {
                                return (
                                  <div className="bg-white p-10 rounded-xl border border-slate-200 text-center space-y-2">
                                    <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
                                    <h5 className="font-bold text-slate-700 text-sm">No se encontraron eventos</h5>
                                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                                      {eventoSearchTerm 
                                        ? `No hay eventos que coincidan con "${eventoSearchTerm}".`
                                        : eventoFiltroVigencia === 'vigentes'
                                        ? 'No hay eventos de empleo vigentes en este momento. Puedes cambiar el filtro a "Todos los Eventos" para ver el catálogo histórico.'
                                        : 'No hay eventos registrados en la base de datos.'}
                                    </p>
                                  </div>
                                );
                              }

                              return (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                  {filteredList.map((ev: any) => {
                                    const evtDate = ev.fechaEvento ? new Date(ev.fechaEvento) : null;
                                    const isPast = evtDate ? (new Date(evtDate).setHours(0,0,0,0) < new Date().setHours(0,0,0,0)) : false;
                                    const isInscribiendo = inscribiendoEventoId === ev.cveEvento;

                                    return (
                                      <div
                                        key={ev.cveEvento}
                                        className="bg-white rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
                                      >
                                        {/* Imagen o Banner */}
                                        {ev.imagenUrl ? (
                                          <div className="h-32 w-full overflow-hidden bg-slate-100 relative">
                                            <img
                                              src={ev.imagenUrl.startsWith('http') ? ev.imagenUrl : `http://localhost:5128${ev.imagenUrl}`}
                                              alt={ev.descripcion}
                                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                            <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[10px] font-bold">
                                              {evtDate ? evtDate.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Fecha N/D'}
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="bg-gradient-to-r from-[#611232]/10 to-[#bc955c]/15 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-[#611232]">
                                              <Sparkles className="w-4 h-4 text-[#bc955c]" />
                                              <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Evento #{ev.cveEvento}</span>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                              isPast ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                            }`}>
                                              {isPast ? 'Finalizado' : 'Vigente'}
                                            </span>
                                          </div>
                                        )}

                                        {/* Contenido */}
                                        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                                          <div className="space-y-2">
                                            <h5 className="font-bold text-slate-800 text-sm leading-snug line-clamp-2" title={ev.descripcion}>
                                              {ev.descripcion || 'Evento sin descripción'}
                                            </h5>

                                            <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                              <div className="flex items-center gap-2">
                                                <Calendar className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />
                                                <span className="font-medium text-slate-700">
                                                  {evtDate ? evtDate.toLocaleDateString('es-MX', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' }) : 'Fecha no especificada'}
                                                </span>
                                              </div>

                                              {(ev.sede || ev.direccion || ev.lugar) && (
                                                <div className="flex items-center gap-2">
                                                  <MapPin className="w-3.5 h-3.5 text-[#611232] shrink-0" />
                                                  <span className="text-slate-600 truncate" title={ev.sede || ev.direccion || ev.lugar}>
                                                    {ev.sede || ev.direccion || ev.lugar}
                                                  </span>
                                                </div>
                                              )}

                                              {ev.cveUnOperativa && (
                                                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                  <span>Unidad Operativa #{ev.cveUnOperativa}</span>
                                                </div>
                                              )}
                                            </div>

                                            {ev.observaciones && (
                                              <p className="text-[11px] text-slate-500 italic line-clamp-2 bg-amber-50/40 p-2 rounded border border-amber-100/60">
                                                {ev.observaciones}
                                              </p>
                                            )}
                                          </div>

                                          {/* Acciones */}
                                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-mono text-slate-400">ID: {ev.cveEvento}</span>
                                            <button
                                              type="button"
                                              onClick={() => handleInscribirCandidatoAEvento(ev)}
                                              disabled={isInscribiendo}
                                              className="bg-[#611232] hover:bg-[#4d0e28] text-white text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-lg cursor-pointer transition-all inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-sm"
                                            >
                                              {isInscribiendo ? (
                                                <>
                                                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                  Inscribiendo...
                                                </>
                                              ) : (
                                                <>
                                                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                                  Inscribir Candidato
                                                </>
                                              )}
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tarjeta Empresa */}
                    {hasPermission('ADMIN_EMPRESAS') && (
                      <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4">
                        <div className="flex items-center gap-3 border-b border-gob-border pb-3">
                          <span className="flex items-center justify-center w-9 h-9 rounded bg-[#4a90e2]/10 text-[#4a90e2]">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                          </span>
                          <div className="flex-1">
                            <h3 className="text-xs font-extrabold text-[#4a90e2] uppercase tracking-wider">Gestionar Empresa</h3>
                            <p className="text-[10px] text-slate-400 mt-0.5">Ver vacantes, postulantes y registrar nuevas vacantes</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setNewCompanyForm({
                                nombre: '',
                                rfc: '',
                                email: '',
                                telefono: '',
                                password: '',
                                cveEstados: 30,
                                cveMunicipios: 1,
                                cveLocalidad: 1,
                                direccion: '',
                                numExterior: '',
                                codigoPostal: '',
                                cveActividad: 1,
                                cveNoTrab: 1,
                                psServicio: '',
                                puestoPSS: '',
                                entrevistador: '',
                                puestoEntr: '',
                                horarioEntr: '',
                                diaEntr: '',
                                folioSIISNE: '',
                                estado: '',
                                municipio: '',
                                colonia: ''
                              });
                              setShowNewCompanyModal(true);
                            }}
                            className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-[9px] uppercase tracking-wider px-2.5 py-1.5 rounded cursor-pointer flex items-center gap-1.5 shadow-sm ml-auto shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Nueva Empresa
                          </button>
                        </div>
                        <div className="pt-1">
                          <EmpresaSearchSelector
                            placeholder="Buscar empresa por Razón Social, Nombre Comercial o RFC…"
                            showRecent={true}
                            onSelect={(emp) => handleSelectProxyEmpresa(emp)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── SUB-VISTA BUSCADOR (proxy) ── */}
              {consejeroSubView === 'buscador' && proxyBuscador && (
                <div className="space-y-6 animate-fade-in text-slate-800">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-[#6f1827]/5 rounded border border-[#6f1827]/20">
                    <div>
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-[#bc955c]/10 text-[#a57f2c] rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">
                        Modo Gestión Consejero
                      </span>
                      <h3 className="text-lg font-bold text-[#611232] mt-1">
                        {proxyBuscador.nombre} {proxyBuscador.paterno || ''} {proxyBuscador.materno || ''}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">
                        CURP: {proxyBuscador.curp || '—'} | Folio: {proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || '—'}
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => { setConsejeroSubView('menu'); }}
                        className="border border-gob-border hover:bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider px-3.5 py-2 rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 bg-white shadow-xs"
                      >
                        ← Volver al Menú
                      </button>
                    </div>
                  </div>

                  {/* ── BARRA DE PESTAÑAS DE GESTIÓN DEL CANDIDATO ── */}
                  {(() => {
                    const mostRecentCita = proxyBuscadorAppointments && proxyBuscadorAppointments.length > 0
                      ? [...proxyBuscadorAppointments].sort((a, b) => {
                          const timeA = a.fecha ? new Date(a.fecha).getTime() : 0;
                          const timeB = b.fecha ? new Date(b.fecha).getTime() : 0;
                          return (timeB - timeA) || ((b.id || 0) - (a.id || 0));
                        })[0]
                      : null;

                    const activeSol = seekerSolicitudes?.find((s: any) => s?.estatus === 1 || s?.Estatus === 1);
                    const pSol = activeSol?.puestoSol || activeSol?.PuestoSol || activeSol?.PUESTO_SOL;
                    const ocu = activeSol?.ocupacionDesc || activeSol?.OcupacionDesc || proxyBuscador?.ocupacionPrincipal?.descripcion || proxyBuscador?.ocupacion || 'Sin Ocupación Registrada';

                    const selectedPostulacion = proxyBuscadorApplications.find((a: any) => (a.id || a.cveEnvio || a.CveEnvio) === selectedSeguimientoAppId) || proxyBuscadorApplications[0] || null;

                    const viasDisponibles = catViaSeguimiento && catViaSeguimiento.length > 0
                      ? catViaSeguimiento
                      : [
                          { id: 1, descripcion: 'Llamada Telefónica' },
                          { id: 2, descripcion: 'Presencial en Oficina' },
                          { id: 3, descripcion: 'Mensaje WhatsApp' },
                          { id: 4, descripcion: 'Correo Electrónico' },
                          { id: 5, descripcion: 'Videollamada' }
                        ];

                    const getConsejeroName = (val: any) => {
                      if (!val) return '';
                      if (typeof val === 'string') return val;
                      if (typeof val === 'object') {
                        return val.nombre || val.name || val.email || '';
                      }
                      return String(val);
                    };

                    const getUnidadName = (val: any) => {
                      if (!val) return 'Oficina General';
                      if (typeof val === 'string') return val;
                      if (typeof val === 'object') {
                        return val.nombre || val.descripcion || val.name || 'Oficina General';
                      }
                      return String(val);
                    };

                    const getTipoCitaName = (val: any) => {
                      if (!val) return 'Atención General';
                      if (typeof val === 'string') return val;
                      if (typeof val === 'object') {
                        return val.descripcion || val.nombre || 'Atención General';
                      }
                      return String(val);
                    };

                    const getEstatusDesc = (val: any, defaultVal = 'Programada') => {
                      if (!val) return defaultVal;
                      if (typeof val === 'string') return val;
                      if (typeof val === 'object') {
                        return val.descripcion || val.nombre || defaultVal;
                      }
                      return String(val);
                    };

                    return (
                      <div className="space-y-0">
                        {/* Cabecera del Candidato */}
                        <div className="bg-white rounded-t-lg border border-b-0 border-slate-300 px-4 py-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#611232] animate-pulse"></span>
                              <span className="text-xs font-black uppercase tracking-wider text-[#611232]">
                                Gestión del Candidato
                              </span>
                              <span className="text-slate-300 font-bold">|</span>
                              <span className="text-xs font-bold text-slate-800">
                                {proxyBuscador.nombre} {proxyBuscador.paterno || ''} {proxyBuscador.materno || ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono">
                              <span>Folio: <strong className="text-slate-800">{proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || '—'}</strong></span>
                              <span>•</span>
                              <span>CURP: <strong className="text-slate-800">{proxyBuscador.curp || '—'}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* TAB HEADERS DEL CANDIDATO (Misma apariencia y comportamiento que el menú de arriba) */}
                        <div className="flex border-b border-slate-300 gap-1 overflow-x-auto bg-slate-50/50 px-2 pt-1 border-x border-slate-300">
                          {/* Pestaña: Vacantes */}
                          <button
                            type="button"
                            onClick={() => setCandidateActiveTab('vacantes')}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                              candidateActiveTab === 'vacantes'
                                ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                            }`}
                          >
                            <Zap className={`w-4 h-4 ${candidateActiveTab === 'vacantes' ? 'text-[#611232]' : 'text-slate-400'}`} />
                            <span>Vacantes</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              candidateActiveTab === 'vacantes' ? 'bg-[#611232]/10 text-[#611232]' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {proxyBuscadorJobs.length}
                            </span>
                          </button>

                          {/* Pestaña: Postulaciones */}
                          <button
                            type="button"
                            onClick={() => setCandidateActiveTab('postulaciones')}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                              candidateActiveTab === 'postulaciones'
                                ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                            }`}
                          >
                            <FileText className={`w-4 h-4 ${candidateActiveTab === 'postulaciones' ? 'text-[#611232]' : 'text-slate-400'}`} />
                            <span>Postulaciones</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              candidateActiveTab === 'postulaciones' ? 'bg-[#611232]/10 text-[#611232]' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {proxyBuscadorApplications.length}
                            </span>
                          </button>

                          {/* Pestaña: Seguimiento */}
                          <button
                            type="button"
                            onClick={() => {
                              setCandidateActiveTab('seguimiento');
                              if (catViaSeguimiento.length === 0) loadSeguimientoCatalogs();
                            }}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                              candidateActiveTab === 'seguimiento'
                                ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                            }`}
                          >
                            <ClipboardList className={`w-4 h-4 ${candidateActiveTab === 'seguimiento' ? 'text-[#611232]' : 'text-slate-400'}`} />
                            <span>Seguimiento</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              candidateActiveTab === 'seguimiento' ? 'bg-[#611232]/10 text-[#611232]' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {selectedPostulacion?.seguimientos?.length || (proxyBuscadorApplications.length > 0 ? proxyBuscadorApplications[0]?.seguimientos?.length || 0 : 0)}
                            </span>
                          </button>

                          {/* Pestaña: Perfil */}
                          <button
                            type="button"
                            onClick={() => setCandidateActiveTab('perfil')}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                              candidateActiveTab === 'perfil'
                                ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                            }`}
                          >
                            <User className={`w-4 h-4 ${candidateActiveTab === 'perfil' ? 'text-[#611232]' : 'text-slate-400'}`} />
                            <span>Perfil</span>
                          </button>

                          {/* Pestaña: Perfilamiento */}
                          {(userInfo?.idRol === 3 || userInfo?.idRol === 1) && (
                            <button
                              type="button"
                              onClick={() => setCandidateActiveTab('perfilamiento')}
                              className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                                candidateActiveTab === 'perfilamiento'
                                  ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                  : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                              }`}
                            >
                              <Award className={`w-4 h-4 ${candidateActiveTab === 'perfilamiento' ? 'text-[#611232]' : 'text-slate-400'}`} />
                              <span>Perfilamiento</span>
                            </button>
                          )}

                          {/* Pestaña: Citas */}
                          <button
                            type="button"
                            onClick={() => setCandidateActiveTab('citas')}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                              candidateActiveTab === 'citas'
                                ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                            }`}
                          >
                            <Calendar className={`w-4 h-4 ${candidateActiveTab === 'citas' ? 'text-[#611232]' : 'text-slate-400'}`} />
                            <span>Citas</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              candidateActiveTab === 'citas' ? 'bg-[#611232]/10 text-[#611232]' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {proxyBuscadorAppointments.length}
                            </span>
                          </button>

                          {/* Pestaña: Eventos */}
                          <button
                            type="button"
                            onClick={() => {
                              setCandidateActiveTab('eventos');
                              loadCandidateEventos();
                            }}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 cursor-pointer transition-all inline-flex items-center gap-2 relative -mb-px shrink-0 ${
                              candidateActiveTab === 'eventos'
                                ? 'bg-white text-[#611232] border-slate-300 border-b-white z-10'
                                : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200 hover:text-slate-700'
                            }`}
                          >
                            <Sparkles className={`w-4 h-4 ${candidateActiveTab === 'eventos' ? 'text-[#611232]' : 'text-slate-400'}`} />
                            <span>Eventos</span>
                            {eventosDisponibles.length > 0 && (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                candidateActiveTab === 'eventos' ? 'bg-[#611232]/10 text-[#611232]' : 'bg-slate-200 text-slate-600'
                              }`}>
                                {eventosDisponibles.length}
                              </span>
                            )}
                          </button>
                        </div>

                        {/* TAB CONTENT — Panel blanco que conecta con la pestaña activa */}
                        <div className="border border-t-0 border-slate-300 rounded-b-lg bg-white p-6 shadow-sm">

                        {/* ── CONTENIDO DE LAS PESTAÑAS ── */}

                        {/* 1. CONTENIDO: VACANTES RECOMENDADAS */}
                        {candidateActiveTab === 'vacantes' && (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-3">
                              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                <Zap className="w-4 h-4 text-[#611232]" />
                                Vacantes Recomendadas por el Sistema ({proxyBuscadorJobs.length})
                              </h4>
                              
                              <div className="flex items-center max-w-sm w-full sm:ml-auto relative">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
                                <input
                                  type="text"
                                  placeholder="Buscar vacante por Folio o ID (ej. VAC-123)"
                                  className="w-full text-xs border border-slate-300 rounded-l py-1.5 pl-8 pr-3 outline-none focus:border-gob-rojo transition-colors bg-white"
                                  value={vacancyFolioSearch}
                                  onChange={(e) => setVacancyFolioSearch(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && handleSearchSpecificVacancy()}
                                />
                                <button
                                  type="button"
                                  onClick={handleSearchSpecificVacancy}
                                  disabled={isSearchingFolio || !vacancyFolioSearch.trim()}
                                  className="bg-gob-rojo hover:bg-gob-rojo-dark text-white px-3.5 py-1.5 rounded-r text-[10px] font-bold uppercase transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  {isSearchingFolio ? '...' : 'Buscar'}
                                </button>
                              </div>
                            </div>

                            {proxyBuscadorJobs.length > 0 ? (
                              <div className="overflow-hidden rounded-xl border border-gob-border bg-slate-50 shadow-sm max-h-[70vh] overflow-y-auto p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {proxyBuscadorJobs.map((rec: any, i: number) => {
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
                                              <h4 className="text-base font-black text-slate-800 uppercase leading-tight group-hover:text-[#175247] transition-colors">{rec.vacante?.puestoOfrecido}</h4>
                                              <p className="text-xs text-slate-500 font-bold mt-1 uppercase tracking-wide truncate">{rec.vacante?.empresa?.nombre}</p>
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() => {
                                                api.canalizarManual(token, proxyBuscador.id, rec.vacante?.id).then((res) => {
                                                  toast.success(`Canalización registrada: ${rec.vacante?.puestoOfrecido}`);
                                                  if (res.envioId) {
                                                    setPrintEnvioId(res.envioId);
                                                  }
                                                  if (proxyBuscador?.id) {
                                                    api.getBuscadorPostulacionesForConsejero(token, proxyBuscador.id).then(setProxyBuscadorApplications);
                                                  }
                                                }).catch((err) => toast.error(err.message || 'Ocurrió un error al canalizar al buscador.'));
                                              }}
                                              className="w-full sm:w-auto justify-center text-[10px] font-bold uppercase bg-[#6f1827] hover:bg-[#53111d] text-white border border-[#6f1827] px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1.5 shrink-0"
                                            >
                                              <Zap className="w-3.5 h-3.5 text-rose-300" />
                                              Postular
                                            </button>
                                          </div>

                                          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 mb-3 text-center">
                                            <div>
                                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Salario Neto</p>
                                              <p className="font-bold text-emerald-700 text-xs font-mono">{rec.vacante?.salario ? `${new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 }).format(Number(rec.vacante.salario))} MXN` : '$0.00 MXN'}</p>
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

                                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                                          <button
                                            type="button"
                                            onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })}
                                            className="flex-1 justify-center text-[10px] font-bold uppercase bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-md cursor-pointer transition-colors shadow-2xs inline-flex items-center gap-1.5"
                                            title="Ver desglose de compatibilidad"
                                          >
                                            <Info className="w-3.5 h-3.5" />
                                            Desglose
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleOpenVacancyDetails({ id: rec.cveVacante || rec.vacante?.cveVacante || rec.vacante?.id })}
                                            className="flex-1 justify-center text-[10px] font-bold uppercase bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3 py-1.5 rounded-md cursor-pointer transition-colors shadow-2xs inline-flex items-center gap-1.5"
                                            title="Ver detalles de la vacante"
                                          >
                                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                                            Detalles
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
                                <Zap className="w-8 h-8 text-slate-300 mx-auto" />
                                <p className="text-xs text-slate-500 font-medium">No se encontraron vacantes con match suficiente para este perfil.</p>
                                <p className="text-[11px] text-slate-400">Puedes buscar vacantes específicas por folio arriba o actualizar las competencias en su perfil.</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 2. CONTENIDO: HISTORIAL DE POSTULACIONES (GRID IDÉNTICO A VACANTES) */}
                        {candidateActiveTab === 'postulaciones' && (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
                              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                <FileText className="w-4 h-4 text-[#611232]" />
                                Historial de Postulaciones y Canalizaciones ({proxyBuscadorApplications.length})
                              </h4>
                              <span className="text-[11px] text-slate-500">
                                Haz clic en <strong className="text-emerald-700">Seguimiento</strong> para registrar avances de cada postulación
                              </span>
                            </div>

                            {proxyBuscadorApplications.length > 0 ? (
                              <div className="overflow-hidden rounded-xl border border-gob-border bg-slate-50 shadow-sm max-h-[70vh] overflow-y-auto p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {proxyBuscadorApplications.map((app: any, i: number) => {
                                    const statusInfo = app.colocado === 'S' || app.status === 4
                                      ? { 
                                          label: 'Colocado', 
                                          badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                                          icon: <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                                        }
                                      : app.status === 5 
                                      ? { 
                                          label: 'Cancelado', 
                                          badgeCls: 'bg-slate-100 text-slate-700 border-slate-300',
                                          icon: <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
                                        }
                                      : (app.status === 3 || app.FechaRechazo) 
                                      ? { 
                                          label: 'Rechazado', 
                                          badgeCls: 'bg-red-100 text-red-800 border-red-300',
                                          icon: <XCircle className="w-3.5 h-3.5 text-red-700" />
                                        }
                                      : { 
                                          label: 'En Proceso', 
                                          badgeCls: 'bg-blue-100 text-blue-800 border-blue-300',
                                          icon: <Clock className="w-3.5 h-3.5 text-blue-700" />
                                        };
                                    
                                    const appId = app.id || app.cveEnvio || app.CveEnvio;

                                    return (
                                      <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-[#611232]/50 transition-all flex flex-col justify-between group">
                                        <div>
                                          <div className="flex flex-col sm:flex-row justify-between items-start mb-3 border-b border-slate-100 pb-3 gap-3">
                                            <div className="flex-1 min-w-0">
                                              <span className={`px-2.5 py-1 text-[11px] font-extrabold uppercase rounded border shadow-2xs inline-flex items-center gap-1.5 mb-2 ${statusInfo.badgeCls}`}>
                                                {statusInfo.icon}
                                                {statusInfo.label}
                                              </span>
                                              <h4 className="text-base font-black text-slate-800 uppercase leading-tight group-hover:text-[#611232] transition-colors">
                                                {app.vacante?.puestoOfrecido || app.noVacante}
                                              </h4>
                                              <p className="text-xs text-slate-500 font-bold mt-1 uppercase tracking-wide truncate">
                                                {app.vacante?.empresa?.nombre || 'Empresa No Especificada'}
                                              </p>
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() => {
                                                setSelectedSeguimientoAppId(appId);
                                                setCandidateActiveTab('seguimiento');
                                                if (catViaSeguimiento.length === 0) loadSeguimientoCatalogs();
                                              }}
                                              className="w-full sm:w-auto justify-center text-[10px] font-bold uppercase bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-700 px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1.5 shrink-0"
                                              title="Registrar o consultar seguimiento de colocación"
                                            >
                                              <ClipboardList className="w-3.5 h-3.5 text-emerald-200" />
                                              Seguimiento
                                            </button>
                                          </div>

                                          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 mb-3 text-center">
                                            <div>
                                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Salario</p>
                                              <p className="font-bold text-emerald-700 text-xs font-mono">
                                                {app.vacante?.salario ? `${app.vacante.salario.toLocaleString()}` : '—'}
                                              </p>
                                            </div>
                                            <div>
                                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Fecha Envío</p>
                                              <p className="font-bold text-slate-700 text-xs font-mono">{app.fechaEnvio || '—'}</p>
                                            </div>
                                            <div>
                                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Bitácora</p>
                                              <p className="font-bold text-slate-700 text-xs">{app.seguimientos?.length || 0} nota(s)</p>
                                            </div>
                                          </div>

                                          {(app.FechaCol || app.FechaRechazo) && (
                                            <div className="mb-3 text-[10px] font-mono px-2.5 py-1 rounded bg-slate-100 border border-slate-200 flex items-center justify-between">
                                              {app.FechaCol && <span className="text-emerald-700 font-bold">Colocación: {app.FechaCol}</span>}
                                              {app.FechaRechazo && <span className="text-red-700 font-bold">Rechazo: {app.FechaRechazo}</span>}
                                              <span className="text-slate-400">Folio: #{appId}</span>
                                            </div>
                                          )}
                                        </div>

                                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenVacancyDetails({ id: app.cveVacante || app.vacante?.cveVacante || app.vacante?.id })}
                                            className="flex-1 justify-center text-[10px] font-bold uppercase bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3 py-1.5 rounded-md cursor-pointer transition-colors shadow-2xs inline-flex items-center gap-1.5"
                                            title="Ver detalles de la vacante"
                                          >
                                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                                            Detalles
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => { setPrintEnvioId(appId); }}
                                            className="flex-1 justify-center text-[10px] font-bold uppercase bg-[#611232]/10 hover:bg-[#611232]/20 text-[#611232] border border-[#611232]/30 px-3 py-1.5 rounded-md cursor-pointer transition-colors shadow-2xs inline-flex items-center gap-1.5"
                                            title="Imprimir carta de presentación / envío"
                                          >
                                            <Printer className="w-3.5 h-3.5 text-[#611232]" />
                                            Imprimir
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
                                <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                                <p className="text-xs text-slate-500 font-medium">El candidato aún no tiene postulaciones registradas.</p>
                                <button
                                  type="button"
                                  onClick={() => setCandidateActiveTab('vacantes')}
                                  className="mt-2 text-xs font-bold text-[#611232] hover:underline"
                                >
                                  → Ver vacantes recomendadas para postular
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 3. CONTENIDO: SEGUIMIENTO Y COLOCACIÓN (DISEÑO IMAGEN 2) */}
                        {candidateActiveTab === 'seguimiento' && (
                          <div className="space-y-4">
                            {/* Cabecera con selector de postulación si hay más de una */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
                              <div>
                                <h3 className="text-base font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                                  <FileText className="w-5 h-5 text-[#bc955c]" />
                                  Seguimiento y Colocación — {proxyBuscador.nombre} {proxyBuscador.paterno || ''}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  Historial de observaciones y registro de nuevo seguimiento de colocación
                                </p>
                              </div>

                              {proxyBuscadorApplications.length > 1 && (
                                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200 shrink-0">
                                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                                    Postulación:
                                  </span>
                                  <select
                                    value={selectedSeguimientoAppId || (selectedPostulacion ? (selectedPostulacion.id || selectedPostulacion.cveEnvio || selectedPostulacion.CveEnvio) : '')}
                                    onChange={(e) => setSelectedSeguimientoAppId(parseInt(e.target.value))}
                                    className="text-xs border border-slate-300 rounded px-2.5 py-1 bg-white font-medium outline-none focus:border-[#bc955c]"
                                  >
                                    {proxyBuscadorApplications.map((ap: any) => {
                                      const apId = ap.id || ap.cveEnvio || ap.CveEnvio;
                                      return (
                                        <option key={apId} value={apId}>
                                          {ap.vacante?.puestoOfrecido || ap.noVacante} — {ap.vacante?.empresa?.nombre || 'Empresa'}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              )}
                            </div>

                            {proxyBuscadorApplications.length === 0 ? (
                              <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-3">
                                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                                <h4 className="text-sm font-bold text-slate-700">Sin Postulaciones para Seguimiento</h4>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                  El candidato no cuenta con postulaciones registradas en Bolsa de Trabajo aún. El seguimiento y colocación se asocia a las postulaciones realizadas a vacantes.
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setCandidateActiveTab('vacantes')}
                                  className="mt-2 bg-[#611232] hover:bg-[#4d0e28] text-white text-xs font-bold uppercase tracking-wider py-2 px-4 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5 shadow-xs"
                                >
                                  <Briefcase className="w-4 h-4 text-[#bc955c]" />
                                  Ver Vacantes para Postular
                                </button>
                              </div>
                            ) : (
                              /* Rejilla de 2 columnas idéntica a Imagen 2 */
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[580px]">
                                {/* COLUMNA IZQUIERDA: HISTORIAL DE OBSERVACIONES */}
                                <div className="flex flex-col h-full border border-slate-200 rounded-lg overflow-hidden bg-slate-50 shadow-xs">
                                  <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 shrink-0 flex justify-between items-center">
                                    <h4 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
                                      <Info className="w-4 h-4 text-[#bc955c]" />
                                      Historial de Observaciones
                                    </h4>
                                    {selectedPostulacion && (
                                      <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                                        Envío #{selectedPostulacion.id || selectedPostulacion.cveEnvio || selectedPostulacion.CveEnvio}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[580px]">
                                    {/* Tarjeta de Cierre si el candidato ya está Colocado, Rechazado o Cancelado */}
                                    {(() => {
                                      const postStatus = selectedPostulacion.colocado === 'S' || selectedPostulacion.status === 4 
                                        ? 'Colocado' 
                                        : (selectedPostulacion.fechaRechazo || selectedPostulacion.status === 3 
                                          ? 'Rechazado' 
                                          : (selectedPostulacion.status === 5 ? 'Cancelado' : 'En Proceso'));

                                      if (postStatus !== 'En Proceso') {
                                        return (
                                          <div className={`p-3 rounded border shadow-sm mb-4 flex items-center justify-between ${
                                            postStatus === 'Colocado' ? 'bg-green-50 border-green-200' : (postStatus === 'Rechazado' ? 'bg-red-50 border-red-200' : 'bg-slate-100 border-slate-300')
                                          }`}>
                                            <div>
                                              <h5 className={`font-bold uppercase text-xs mb-0.5 ${
                                                postStatus === 'Colocado' ? 'text-green-800' : (postStatus === 'Rechazado' ? 'text-red-800' : 'text-slate-700')
                                              }`}>
                                                Candidato {postStatus}
                                              </h5>
                                              <div className={`text-[10px] space-y-1 mt-1 ${
                                                postStatus === 'Colocado' ? 'text-green-700' : (postStatus === 'Rechazado' ? 'text-red-700' : 'text-slate-600')
                                              }`}>
                                                <p>
                                                  {postStatus === 'Colocado' && `Fecha de colocación: ${selectedPostulacion.fechaCol || selectedPostulacion.FechaCol || 'Registrada'}`}
                                                  {postStatus === 'Rechazado' && `Fecha de rechazo: ${selectedPostulacion.fechaRechazo || selectedPostulacion.FechaRechazo || 'Registrada'}`}
                                                  {postStatus === 'Cancelado' && `El proceso fue cancelado.`}
                                                </p>
                                                {selectedPostulacion.seguimientos && selectedPostulacion.seguimientos.length > 0 && (
                                                  <p className="font-mono bg-white/50 p-1.5 rounded border border-white/40 shadow-sm leading-relaxed whitespace-pre-wrap">
                                                    <span className="font-bold">Detalle de cierre:</span> {selectedPostulacion.seguimientos[0].observacion}
                                                  </p>
                                                )}
                                                {selectedPostulacion.causasLegacy && selectedPostulacion.causasLegacy.length > 0 && (
                                                  <p className="font-mono bg-white/50 p-1.5 rounded border border-amber-200/50 shadow-sm mt-1 text-amber-800">
                                                    <span className="font-bold text-amber-900">Causas (Registro Histórico):</span> {selectedPostulacion.causasLegacy.join(', ')}
                                                  </p>
                                                )}
                                              </div>
                                            </div>
                                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                                              postStatus === 'Colocado' ? 'bg-green-200 text-green-800' : (postStatus === 'Rechazado' ? 'bg-red-200 text-red-800' : 'bg-slate-200 text-slate-800')
                                            }`}>
                                              CERRADO
                                            </span>
                                          </div>
                                        );
                                      }
                                      return null;
                                    })()}

                                    {/* Timeline de Registros */}
                                    {!selectedPostulacion.seguimientos || selectedPostulacion.seguimientos.length === 0 ? (
                                      <div className="text-center text-slate-400 text-sm py-10 italic">
                                        No hay observaciones registradas aún para esta postulación.
                                      </div>
                                    ) : (
                                      <div className="relative border-l-2 border-[#bc955c]/30 ml-3 space-y-6">
                                        {selectedPostulacion.seguimientos.map((seg: any) => (
                                          <div key={seg.id} className="relative pl-5">
                                            {/* Punto de la línea de tiempo */}
                                            <div className="absolute w-3 h-3 bg-[#bc955c] rounded-full -left-[7px] top-1.5 shadow"></div>
                                            
                                            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                                              <div className="flex justify-between items-start mb-2">
                                                <span className="font-bold text-xs text-[#611232] bg-pink-50 px-2 py-0.5 rounded border border-pink-100">
                                                  Registro
                                                </span>
                                                <div className="flex gap-2 items-center">
                                                  <button 
                                                    type="button"
                                                    onClick={() => {
                                                      setEditObservacionId(seg.id);
                                                      setEditObservacionText(seg.observacion || '');
                                                    }}
                                                    className="text-slate-400 hover:text-[#bc955c] transition-colors cursor-pointer"
                                                    title="Editar observación"
                                                  >
                                                    <Edit2 size={12} />
                                                  </button>
                                                  <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                                                    {seg.fecha}
                                                  </span>
                                                </div>
                                              </div>
                                              {editObservacionId === seg.id ? (
                                                <div className="mt-2 space-y-2">
                                                  <textarea 
                                                    className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-[#bc955c]"
                                                    value={editObservacionText}
                                                    onChange={(e) => setEditObservacionText(e.target.value)}
                                                    rows={3}
                                                  />
                                                  <div className="flex justify-end gap-2">
                                                    <button 
                                                      type="button"
                                                      onClick={() => setEditObservacionId(null)} 
                                                      className="px-2 py-1 text-[10px] text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                                                    >
                                                      Cancelar
                                                    </button>
                                                    <button 
                                                      type="button"
                                                      onClick={() => handleUpdateAppObservacion(seg.id, editObservacionText)} 
                                                      className="px-2 py-1 text-[10px] bg-[#bc955c] text-white rounded hover:bg-[#a07c4c] cursor-pointer"
                                                    >
                                                      Guardar
                                                    </button>
                                                  </div>
                                                </div>
                                              ) : (
                                                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                                  {seg.observacion || <span className="italic text-slate-400">Sin detalles</span>}
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* COLUMNA DERECHA: REGISTRAR NUEVO SEGUIMIENTO */}
                                <div className="flex flex-col h-full border border-slate-200 rounded-lg overflow-hidden bg-white shadow-xs">
                                  <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 shrink-0">
                                    <h4 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
                                      <CheckCircle className="w-4 h-4 text-[#4a90e2]" />
                                      Registrar Nuevo Seguimiento
                                    </h4>
                                  </div>

                                  <form onSubmit={(e) => handleTabSubmitSeguimiento(e, selectedPostulacion)} className="flex-1 flex flex-col overflow-y-auto p-4">
                                    <div className="space-y-4 flex-1">
                                      {/* Selector de Estatus (4 Radio Cards) */}
                                      <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-700 uppercase">
                                          Estatus de Seguimiento <span className="text-red-500">*</span>
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                          {['Seguimiento', 'Colocado', 'Rechazado', 'Cancelado'].map(opt => {
                                            const isTerminal = selectedPostulacion.colocado === 'S' || selectedPostulacion.status === 4 || selectedPostulacion.fechaRechazo || selectedPostulacion.status === 3 || selectedPostulacion.status === 5;
                                            const disabled = isTerminal && opt !== 'Seguimiento';
                                            return (
                                              <label 
                                                key={opt} 
                                                className={`flex items-center gap-2 text-xs p-2 rounded border transition-colors ${
                                                  disabled 
                                                    ? 'opacity-60 cursor-not-allowed bg-slate-50 border-slate-200' 
                                                    : (seguimientoForm.opcion === opt 
                                                      ? 'border-[#611232] bg-[#611232]/5 cursor-pointer font-bold' 
                                                      : 'border-slate-200 hover:bg-slate-50 cursor-pointer')
                                                }`}
                                              >
                                                <input 
                                                  type="radio" 
                                                  name="tabSegOpcion" 
                                                  value={opt} 
                                                  checked={seguimientoForm.opcion === opt}
                                                  onChange={() => !disabled && handleOpcionChange(opt)}
                                                  disabled={disabled}
                                                  className={`accent-[#611232] w-3.5 h-3.5 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                                />
                                                <span className={`font-medium ${disabled ? 'text-slate-400' : (seguimientoForm.opcion === opt ? 'text-[#611232]' : 'text-slate-600')}`}>
                                                  {opt}
                                                </span>
                                              </label>
                                            );
                                          })}
                                        </div>
                                      </div>

                                      {/* Fecha & Vía */}
                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                          <label className="text-xs font-bold text-slate-700 uppercase">
                                            Fecha <span className="text-red-500">*</span>
                                          </label>
                                          <input 
                                            type="date"
                                            required
                                            value={seguimientoForm.fecha}
                                            onChange={(e) => setSeguimientoForm({...seguimientoForm, fecha: e.target.value})}
                                            className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"
                                          />
                                        </div>

                                        <div className="space-y-1">
                                          <label className="text-xs font-bold text-slate-700 uppercase">Vía</label>
                                          <select 
                                            value={seguimientoForm.viaSeguimiento}
                                            onChange={(e) => setSeguimientoForm({...seguimientoForm, viaSeguimiento: e.target.value})}
                                            className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"
                                          >
                                            <option value="">Seleccione...</option>
                                            {viasDisponibles.map((v: any) => (
                                              <option key={v.id} value={v.id}>{v.descripcion}</option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>

                                      {/* Contacto Empresarial */}
                                      <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-700 uppercase">Contacto Empresarial</label>
                                        <input 
                                          type="text"
                                          placeholder="Nombre de la persona contactada..."
                                          value={seguimientoForm.contacto}
                                          onChange={(e) => setSeguimientoForm({...seguimientoForm, contacto: e.target.value})}
                                          className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"
                                        />
                                      </div>

                                      {/* Causas condicionales */}
                                      {(seguimientoForm.opcion === 'Rechazado' || seguimientoForm.opcion === 'Colocado' || seguimientoForm.opcion === 'Cancelado') && (
                                        <div className="bg-amber-50/50 p-3 rounded-lg border border-amber-200/60 shadow-inner">
                                          <h4 className="text-xs font-bold text-amber-900 uppercase mb-2 flex items-center gap-1.5">
                                            <Info className="w-3.5 h-3.5 text-amber-600"/> Causas de {seguimientoForm.opcion}
                                          </h4>
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 gap-3">
                                              <div className="space-y-1">
                                                <label className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Categoría / Tipo</label>
                                                <select 
                                                  value={seguimientoForm.tipoCausa}
                                                  onChange={handleSeguimientoTipoCausaChange}
                                                  className="w-full bg-white border border-amber-200 rounded p-1.5 text-xs focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                                                >
                                                  {catClasificCausa.map(v => (
                                                    <option key={v.id} value={v.id}>{v.descripcion}</option>
                                                  ))}
                                                </select>
                                              </div>
                                              <div className="space-y-1">
                                                <label className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Causa Específica</label>
                                                <div className="flex gap-2">
                                                  <select 
                                                    value={seguimientoForm.causaSeleccionada}
                                                    onChange={(e) => setSeguimientoForm(prev => ({...prev, causaSeleccionada: e.target.value}))}
                                                    className="w-full bg-white border border-amber-200 rounded p-1.5 text-xs focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                                                  >
                                                    <option value="">Seleccione una causa...</option>
                                                    {catCausa.map(v => (
                                                      <option key={v.id} value={v.id}>{v.descripcion}</option>
                                                    ))}
                                                  </select>
                                                  <button
                                                    type="button"
                                                    onClick={handleAddCausa}
                                                    className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded font-bold text-xs shrink-0 cursor-pointer shadow-sm transition-colors"
                                                  >
                                                    Añadir
                                                  </button>
                                                </div>
                                              </div>
                                            </div>

                                            {seguimientoForm.causasRechazo.length > 0 && (
                                              <div className="mt-2 bg-white rounded border border-amber-200 p-2">
                                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Causas Seleccionadas:</label>
                                                <ul className="flex flex-col gap-1">
                                                  {seguimientoForm.causasRechazo.map(cId => {
                                                    const causaObj = catCausa.find(c => c.id === cId);
                                                    return (
                                                      <li key={cId} className="flex justify-between items-center bg-amber-50 px-2 py-1 border border-amber-100 rounded text-[11px]">
                                                        <span className="font-medium text-slate-700">{causaObj?.descripcion || `Causa #${cId}`}</span>
                                                        <button
                                                          type="button"
                                                          onClick={() => handleRemoveCausa(cId)}
                                                          className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer bg-white rounded shadow-sm"
                                                        >
                                                          <Trash2 className="w-3 h-3" />
                                                        </button>
                                                      </li>
                                                    );
                                                  })}
                                                </ul>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      )}

                                      {/* Observaciones */}
                                      <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-700 uppercase">Observaciones</label>
                                        <textarea
                                          value={seguimientoForm.observaciones}
                                          onChange={(e) => setSeguimientoForm({...seguimientoForm, observaciones: e.target.value})}
                                          className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] h-24 resize-none"
                                          placeholder="Detalles del seguimiento..."
                                        ></textarea>
                                      </div>
                                    </div>

                                    {/* Botones Cancelar & Guardar */}
                                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-4 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSeguimientoForm({
                                            opcion: 'Seguimiento',
                                            fecha: new Date().toISOString().split('T')[0],
                                            viaSeguimiento: catViaSeguimiento[0]?.id?.toString() || '',
                                            contacto: '',
                                            observaciones: '',
                                            tipoCausa: catClasificCausa[0]?.id || 1,
                                            causasRechazo: [],
                                            causaSeleccionada: ''
                                          });
                                        }}
                                        className="border border-slate-300 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer text-slate-600 bg-white"
                                      >
                                        Cancelar
                                      </button>
                                      <button
                                        type="submit"
                                        disabled={isSavingSeguimiento}
                                        className="bg-[#611232] hover:bg-[#8a1a48] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded shadow transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
                                      >
                                        <CheckCircle className="w-4 h-4" />
                                        {isSavingSeguimiento ? 'Guardando...' : 'Guardar'}
                                      </button>
                                    </div>
                                  </form>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 4. CONTENIDO: PERFIL DEL CANDIDATO */}
                        {candidateActiveTab === 'perfil' && (
                          <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
                              <div>
                                <h4 className="text-sm font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                                  <User className="w-4 h-4 text-[#611232]" />
                                  Expediente y Perfil Laboral del Candidato
                                </h4>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  Información general registrada en el sistema de Bolsa de Trabajo
                                </p>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                                {/* Botón Solicitud (Activa / Inactiva) */}
                                <button
                                  type="button"
                                  onClick={() => setShowSolicitudModal(true)}
                                  className={`font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-xs flex items-center gap-1.5 border shrink-0 ${
                                    hasActiveSolicitud
                                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800'
                                      : 'bg-amber-800 hover:bg-amber-900 text-white border-amber-900'
                                  }`}
                                  title="Ver y gestionar solicitudes de empleo del candidato"
                                >
                                  <FileText className="w-3.5 h-3.5 text-white" />
                                  {hasActiveSolicitud ? (
                                    <>
                                      <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
                                      Solicitud
                                    </>
                                  ) : (
                                    <>
                                      <span className="w-2 h-2 rounded-full bg-amber-300"></span>
                                      Sin Solicitud
                                    </>
                                  )}
                                </button>

                                {/* Botón Generar CV */}
                                <button
                                  type="button"
                                  onClick={handleOpenGenerarCvModal}
                                  className="bg-[#175247] hover:bg-[#0f3830] text-white font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-xs flex items-center gap-1.5 border border-emerald-600/30 shrink-0"
                                  title="Generar e imprimir Curriculum Vitae de Bolsa de Trabajo"
                                >
                                  <Printer className="w-3.5 h-3.5 text-white" />
                                  Generar CV
                                </button>

                                {/* Botón Editar Perfil */}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const fullProfile = await api.getBuscadorProfileById(token, proxyBuscador.id);
                                      setEditBuscadorForm({ ...proxyBuscador, ...fullProfile });
                                    } catch {
                                      setEditBuscadorForm({ ...proxyBuscador });
                                    }
                                    setShowEditBuscadorModal(true);
                                  }}
                                  className="bg-[#6f1827] hover:bg-[#53111d] text-white font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-xs flex items-center gap-1.5 shrink-0"
                                  title="Editar perfil y datos del candidato"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-amber-200" />
                                  Editar
                                </button>

                                {/* Botón Expediente */}
                                <button
                                  type="button"
                                  onClick={() => setShowExpedienteModal(true)}
                                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-xs flex items-center gap-1.5 shrink-0"
                                  title="Ver expediente completo del buscador"
                                >
                                  <FileText className="w-3.5 h-3.5 text-purple-200" />
                                  Expediente
                                </button>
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
                                    <span className="font-mono font-bold text-slate-800">{proxyBuscador.curp || '—'}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Folio de Solicitante</span>
                                    <span className="font-mono text-slate-800">{proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || '—'}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Municipio</span>
                                    <span className="text-slate-700 font-medium">{proxyBuscador.municipio?.nombre || '—'}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Email</span>
                                    <span className="text-slate-700 font-medium">{proxyBuscador.email || '—'}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Teléfono</span>
                                    <span className="text-slate-700 font-medium">{proxyBuscador.telefono || '—'}</span>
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
                                    <span className="text-slate-700 font-medium">{proxyBuscador.escolaridad?.descripcion || '—'}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Estatus de Solicitud</span>
                                    <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                                      hasActiveSolicitud ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                    }`}>
                                      {hasActiveSolicitud ? 'Solicitud Activa en Bolsa' : 'Sin Solicitud Activa'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Tarjeta: Habilidades */}
                              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 pb-1.5">
                                  Habilidades y Competencias
                                </h5>
                                <div className="text-xs text-slate-700 leading-relaxed">
                                  {proxyBuscador.habilidades ? (
                                    <div className="bg-white p-3 rounded border border-slate-200/80 text-[11px] leading-relaxed">
                                      {proxyBuscador.habilidades}
                                    </div>
                                  ) : (
                                    <p className="text-slate-400 italic">Sin habilidades registradas en el perfil.</p>
                                  )}
                                </div>
                              </div>

                              {/* Tarjeta / Fila: Perfilamiento y Dictamen */}
                              <div className="md:col-span-3 bg-gradient-to-r from-slate-50 to-[#bc955c]/10 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Perfilamiento Laboral:</span>
                                    <span className="font-bold text-xs text-slate-800">
                                      {proxyBuscador.cvePerfilamiento === 1
                                        ? 'VALPAR Aplicado'
                                        : proxyBuscador.cvePerfilamiento === 2
                                        ? 'Batería Psicométrica (TERMAN / ZAVIC / LIFO)'
                                        : proxyBuscador.cvePerfilamiento === 3
                                        ? 'Evaluación Integral Completa'
                                        : 'Sin Pruebas Previas'}
                                    </span>
                                    {proxyBuscador.cveEstatusPerfilamiento === 1 && (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3" /> Apto para Colocación
                                      </span>
                                    )}
                                    {proxyBuscador.cveEstatusPerfilamiento === 2 && (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 inline-flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" /> Requiere Taller / Capacitación
                                      </span>
                                    )}
                                  </div>
                                  {proxyBuscador.dictamenPerfilamiento && (
                                    <p className="text-xs text-slate-600 line-clamp-2 italic">
                                      "{proxyBuscador.dictamenPerfilamiento}"
                                    </p>
                                  )}
                                </div>

                                {(userInfo?.idRol === 3 || userInfo?.idRol === 1) && (
                                  <button
                                    type="button"
                                    onClick={() => setCandidateActiveTab('perfilamiento')}
                                    className="text-xs font-bold uppercase text-[#611232] hover:text-[#7e1c3a] bg-white border border-slate-300 hover:border-[#611232] px-3.5 py-1.5 rounded-lg shadow-2xs transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                                  >
                                    <Award className="w-3.5 h-3.5 text-[#bc955c]" />
                                    Ver Perfilamiento Completo
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 5. CONTENIDO: PERFILAMIENTO (PRUEBAS PSICOMÉTRICAS) */}
                        {(userInfo?.idRol === 3 || userInfo?.idRol === 1) && candidateActiveTab === 'perfilamiento' && proxyBuscador && (
                          <div className="space-y-6 animate-fade-in">
                            <div className="bg-[#f0f9ff] border border-[#bce0fd] p-4 rounded-lg shadow-xs flex items-start gap-4">
                              <div className="bg-[#4a90e2] text-white p-2.5 rounded-full shadow-sm mt-0.5">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-[#005c9e] font-bold text-base mb-1">Módulo de Perfilamiento Laboral</h4>
                                <p className="text-slate-600 text-xs leading-relaxed max-w-4xl font-medium">
                                  Este módulo es de uso exclusivo para profesionales de consejería de empleo. Los resultados registrados aquí ayudan a determinar el perfil cognitivo, valoral y de comportamiento del buscador.
                                </p>
                              </div>
                            </div>

                            <PsicometriaManager
                              token={token || ''}
                              seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante}
                              candidateName={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                              candidateCurp={proxyBuscador.curp || ''}
                              candidateEmail={proxyBuscador.email || ''}
                              candidateFolio={String(proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || '')}
                              canSave={userInfo?.idRol === 1 || !userInfo?.tareas || userInfo?.tareas?.includes('EVALUACIONES_GUARDAR')}
                            />
                          </div>
                        )}

                        {/* 6. CONTENIDO: CITAS PROGRAMADAS */}
                        {candidateActiveTab === 'citas' && (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-3">
                              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-[#611232]" />
                                Historial de Citas del Candidato ({proxyBuscadorAppointments.length})
                              </h4>

                              <button
                                type="button"
                                onClick={() => {
                                  setCitaForm({
                                    buscadorId: proxyBuscador?.id || 0,
                                    cveHorario: 1,
                                    fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                                    cveOrigen: 1,
                                    cveUserConsejero: userInfo?.id || 0,
                                    cveUnOperativa: centrosAtencion[0]?.id || 1,
                                    cveTipoCita: programasCitas[0]?.id || 1,
                                    chkEvento: 0,
                                    cveEvento: 0,
                                    cveEstatus: 1,
                                    observaciones: ''
                                  });
                                  handleSearchBuscadores(`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`);
                                  setShowNewCitaModal(true);
                                }}
                                className="bg-[#6f1827] hover:bg-[#58131e] text-white text-[10px] font-bold uppercase tracking-wider py-1.5 px-3.5 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5 shadow-xs"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Agendar Nueva Cita
                              </button>
                            </div>

                            {proxyBuscadorAppointments.length > 0 ? (
                              <div className="overflow-hidden rounded-xl border border-gob-border bg-slate-50 shadow-sm max-h-[70vh] overflow-y-auto p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {proxyBuscadorAppointments.map((c: any, i: number) => {
                                    const estatusBadge = c.estatus === 2
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                      : c.estatus === 3
                                      ? 'bg-red-100 text-red-800 border-red-200'
                                      : c.estatus === 4
                                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                                      : 'bg-blue-100 text-blue-800 border-blue-200';

                                    return (
                                      <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                                        <div className="space-y-2">
                                          <div className="flex justify-between items-start gap-2 border-b border-slate-100 pb-2">
                                            <div>
                                              <span className="text-[10px] font-mono text-slate-400">ID #{c.id}</span>
                                              <h5 className="font-bold text-slate-800 text-sm">{getTipoCitaName(c.tipoCita)}</h5>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${estatusBadge}`}>
                                              {getEstatusDesc(c.estatusDesc, c.estatus === 2 ? 'Atendida' : 'Programada')}
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                            <div>
                                              <span className="text-slate-400 block text-[9px] font-bold uppercase">Fecha y Hora</span>
                                              <span className="font-bold text-slate-700">{c.fecha} {c.hora ? `• ${c.hora}` : ''}</span>
                                            </div>
                                            <div>
                                              <span className="text-slate-400 block text-[9px] font-bold uppercase">Unidad</span>
                                              <span className="font-bold text-slate-700 truncate block" title={getUnidadName(c.unidadOperativa)}>{getUnidadName(c.unidadOperativa)}</span>
                                            </div>
                                            <div className="col-span-2">
                                              <span className="text-slate-400 block text-[9px] font-bold uppercase">Consejero</span>
                                              <span className="font-medium text-slate-700">{getConsejeroName(c.consejero) || '—'}</span>
                                            </div>
                                          </div>

                                          {c.observaciones && (
                                            <div className="text-[11px] text-slate-500 italic bg-amber-50/50 p-2 rounded border border-amber-100">
                                              {c.observaciones}
                                            </div>
                                          )}
                                        </div>

                                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 mt-3">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSelectedCitaExpediente(c);
                                              setShowCitaExpedienteModal(true);
                                            }}
                                            className="text-[10px] bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold uppercase px-2.5 py-1.5 rounded transition-colors inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                                          >
                                            Ver Detalles
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setCandidateActiveTab('seguimiento');
                                              setSeguimientoTabMode('cita');
                                            }}
                                            className="text-[10px] bg-[#175247] hover:bg-[#0f3830] text-white font-bold uppercase px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                                          >
                                            <ClipboardList className="w-3 h-3 text-emerald-200" />
                                            Seguimiento
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
                                <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                                <p className="text-xs text-slate-500 font-medium">Sin citas programadas para este candidato.</p>
                              </div>
                            )}
                          </div>
                        )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* ── SUB-VISTA EMPRESA (proxy) ── */}
              {consejeroSubView === 'empresa' && proxyEmpresa && (
                <div className="space-y-6 animate-fade-in text-slate-800">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-[#4a90e2]/5 rounded border border-[#4a90e2]/20">
                    <div>
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-[#4a90e2]/10 text-[#4a90e2] rounded border border-[#4a90e2]/20 uppercase tracking-wider font-mono">
                        Modo Gestión Consejero — Empresa
                      </span>
                      <h3 className="text-lg font-bold text-[#4a90e2] mt-1">{proxyEmpresa.nombre || proxyEmpresa.razonSocial}</h3>
                      <p className="text-[10px] text-slate-500 font-mono">RFC: {proxyEmpresa.rfc || '—'} | Tel: {proxyEmpresa.telefono || '—'}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          if (window.confirm(`¿Está seguro de que desea eliminar la empresa ${proxyEmpresa.nombre || proxyEmpresa.razonSocial} y todas sus vacantes permanentemente de la base de datos?`)) {
                            try {
                              await api.deleteCompany(token, proxyEmpresa.id);
                              alert("Empresa eliminada con éxito.");
                              setConsejeroSubView('menu');
                              setProxyEmpresa(null);
                            } catch (err: any) {
                              alert(err.message || "Error al eliminar la empresa.");
                            }
                          }
                        }}
                        className="bg-red-650 hover:bg-red-750 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Eliminar Empresa
                      </button>
                      <button
                        onClick={() => {
                          setConsejeroSubView('menu');
                          setProxyEmpresa(null);
                        }}
                        className="border border-gob-border hover:bg-slate-100 text-slate-655 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1 bg-white"
                      >
                        ← Volver al Menú
                      </button>
                    </div>
                  </div>

                  {/* Sub-Navigation Tabs inside Proxy Empresa */}
                  <div className="flex border-b border-gob-border gap-2 pb-px bg-[#f5f5f7] p-2 rounded-t border-t border-x border-gob-border text-left">
                    {hasPermission('ADMIN_OFERTAS') && (
                      <button
                        onClick={() => setEmpresaProxyTab('ofertas')}
                        className={`px-5 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-md cursor-pointer relative ${
                          empresaProxyTab === 'ofertas'
                            ? 'bg-[#4a90e2] text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                        }`}
                      >
                        Mis Ofertas Laborales
                      </button>
                    )}
                    <button
                      onClick={() => setEmpresaProxyTab('perfil')}
                      className={`px-5 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-md cursor-pointer relative ${
                        empresaProxyTab === 'perfil'
                          ? 'bg-[#4a90e2] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                      }`}
                    >
                      Datos de la Empresa
                    </button>
                  </div>

                  {/* TAB 1: Vacantes y Postulantes */}
                  {empresaProxyTab === 'ofertas' && hasPermission('ADMIN_OFERTAS') && (
                    <div className="space-y-6 animate-fade-in">
                      {/* Vacantes de la Empresa */}
                      <div className="bg-[#f5f5f7] p-5 rounded border border-gob-border space-y-3">
                        <div className="flex justify-between items-center border-b border-gob-border pb-2">
                          <h4 className="text-[10px] font-bold text-slate-650 uppercase tracking-wider">
                            Vacantes Publicadas del Año ({proxyEmpresaVacancies.filter((v:any) => v.createdAt ? new Date(v.createdAt).getFullYear() === new Date().getFullYear() : true).length})
                          </h4>
                          <button
                            onClick={handleOpenProxyVacancyModal}
                            className="bg-[#4a90e2] hover:bg-[#357abd] text-white text-[9px] uppercase tracking-wider font-extrabold px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            + Registrar Vacante
                          </button>
                        </div>
                        {proxyEmpresaVacancies.length > 0 ? (
                          <div className="overflow-hidden rounded border border-gob-border">
                            <table className="w-full text-left border-collapse text-xs bg-white">
                              <thead>
                                <tr className="bg-[#f5f5f7] text-slate-500 border-b border-gob-border font-bold uppercase tracking-wider text-[10px]">
                                  <th className="p-3">No. Vacante</th>
                                  <th className="p-3">Puesto</th>
                                  <th className="p-3">Plazas / Post.</th>
                                  <th className="p-3">Salario</th>
                                  <th className="p-3">Vigencia</th>
                                  <th className="p-3">Estatus</th>
                                  <th className="p-3 text-right">Acciones</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {proxyEmpresaVacancies.filter((v:any) => v.createdAt ? new Date(v.createdAt).getFullYear() === new Date().getFullYear() : true).map((v: any) => {
                                  const status = getVacancyStatusColor(v);
                                  const isExpanded = selectedVacancyForCandidates === v.id;
                                  const candidates = proxyEmpresaApplicants.filter((ap:any) => ap.vacante?.id == v.id);

                                  return (
                                  <Fragment key={v.id}>
                                  <tr 
                                    className={`transition-colors cursor-pointer ${isExpanded ? 'bg-[#4a90e2]/10' : 'hover:bg-[#4a90e2]/5'}`}
                                    onClick={() => setSelectedVacancyForCandidates(isExpanded ? null : v.id)}
                                  >
                                    <td className="p-3 font-mono text-[10px] text-slate-500">{v.noVacante}</td>
                                    <td className="p-3 font-bold text-slate-800">{v.puestoOfrecido}</td>
                                    <td className="p-3 font-medium text-slate-700">Plazas: {v.noPlazas || 1} <br/> <span className="text-[10px] text-slate-500">Postulados: {v.postuladosCount ?? candidates.length}</span></td>
                                    <td className="p-3 font-mono text-slate-700 font-semibold">{formatSalaryMXN(v.salario)}</td>
                                    <td className="p-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">{getVigenciaText(v.vigencia)}</td>
                                    <td className="p-3">
                                      {v.estatus === 3 ? (
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); setViewingCancelDetails(v); }}
                                          className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-300 uppercase cursor-pointer inline-flex items-center gap-1 transition-colors"
                                          title="Ver motivo de cancelación"
                                        >
                                          <span>Cancelada</span>
                                          <Info className="w-3 h-3 text-rose-600" />
                                        </button>
                                      ) : (
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${status.bg} ${status.text}`}>
                                          {status.label}
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-3 text-right space-x-1.5 font-sans" onClick={e => e.stopPropagation()}>
                                      {v.estatus === 1 && (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenMatchingCandidatesModal(v)}
                                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-emerald-200 cursor-pointer inline-flex items-center gap-1"
                                          title="Buscar e invitar candidatos con Match SNE"
                                        >
                                          <Zap className="w-2.5 h-2.5" />
                                          Match
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleEditVacancyClick(v)}
                                        className="bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-blue-200 cursor-pointer"
                                      >
                                        {v.estatus === 1 ? 'Editar' : 'Consultar'}
                                      </button>
                                      {v.estatus === 3 ? (
                                        <>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (confirm('¿Estás seguro de que deseas reactivar esta oferta?')) {
                                                handleReactivarVacante(v.id || v.cveVacante, { usuario: userInfo?.nombre || 'Usuario SIVILAB' });
                                              }
                                            }}
                                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-emerald-200 cursor-pointer"
                                            title="Reactivar Oferta de Empleo"
                                          >
                                            Reactivar
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); setViewingCancelDetails(v); }}
                                            className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-rose-200 cursor-pointer"
                                          >
                                            Ver Motivo
                                          </button>
                                        </>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenCancelModal(v)}
                                          className="bg-red-50 hover:bg-red-100 text-red-600 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-red-200 cursor-pointer"
                                        >
                                          Cancelar
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                  {isExpanded && (
                                    <tr className="bg-slate-50">
                                      <td colSpan={7} className="p-4 border-b border-gob-border shadow-inner">
                                        <div className="bg-white p-4 rounded border border-gob-border">
                                          <h5 className="text-[10px] font-bold text-slate-600 uppercase mb-3">Candidatos Canalizados ({candidates.length})</h5>
                                          {candidates.length > 0 ? (
                                            <table className="w-full text-left border-collapse text-xs">
                                              <thead>
                                                <tr className="bg-slate-50 text-slate-500 border-b border-gob-border font-bold uppercase tracking-wider text-[9px]">
                                                  <th className="p-2">Candidato</th>
                                                  <th className="p-2">Fecha</th>
                                                  <th className="p-2">Estatus</th>
                                                  <th className="p-2 text-right">Acciones</th>
                                                </tr>
                                              </thead>
                                              <tbody className="divide-y divide-slate-100">
                                                {candidates.map((ap: any) => (
                                                  <tr key={ap.id} className="hover:bg-slate-50">
                                                    <td className="p-2">
                                                      <p className="font-bold text-slate-800">{ap.buscador?.nombre} {ap.buscador?.paterno}</p>
                                                      <p className="text-[9px] text-slate-400 font-mono">{ap.buscador?.curp}</p>
                                                    </td>
                                                    <td className="p-2 font-mono text-[9px] text-slate-500">
                                                      <div>Envío: {ap.fechaEnvio}</div>
                                                      {(ap.colocado === 'S' || ap.status === 4) && ap.fechaCol && (
                                                        <div className="text-green-600 mt-1">Colocación: {ap.fechaCol}</div>
                                                      )}
                                                      {ap.fechaRechazo && (
                                                        <div className="text-red-600 mt-1">Rechazo: {ap.fechaRechazo}</div>
                                                      )}
                                                    </td>
                                                    <td className="p-2">
                                                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${ap.colocado === 'S' || ap.status === 4 ? 'bg-green-100 text-green-700' : (ap.fechaRechazo ? 'bg-red-100 text-red-700' : 'bg-yellow-50 text-yellow-700')}`}>
                                                        {ap.colocado === 'S' || ap.status === 4 ? 'Colocado' : (ap.fechaRechazo ? 'Rechazado' : 'En Proceso')}
                                                      </span>
                                                    </td>
                                                    <td className="p-2 text-right">
                                                      <button
                                                        type="button"
                                                        onClick={() => handleNavigateToManageBuscador(ap.buscador?.id)}
                                                        className="bg-[#4a90e2]/10 hover:bg-[#4a90e2]/20 text-[#4a90e2] font-bold text-[9px] uppercase px-2 py-1 rounded transition-colors cursor-pointer"
                                                      >
                                                        Gestionar
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => handleOpenSeguimiento(ap)}
                                                        className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[9px] uppercase px-2 py-1 rounded transition-colors cursor-pointer ml-1"
                                                      >
                                                        Seguimiento
                                                      </button>
                                                    </td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          ) : (
                                            <p className="text-xs text-slate-400 italic text-center py-4">Sin candidatos para esta vacante.</p>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                  </Fragment>
                                )})}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic text-center py-6">Esta empresa no tiene vacantes registradas.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Datos y Registro de la Empresa (proxy) */}
                  {empresaProxyTab === 'perfil' && proxyCompanyForm && (
                    <div className="bg-white p-6 rounded border border-gob-border space-y-6 animate-fade-in font-sans">
                      {proxyCompanySuccess && (
                        <div className="bg-emerald-50 text-emerald-800 p-3 rounded border border-emerald-200 text-xs font-bold flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-emerald-600" />
                          ¡Cambios de la empresa guardados con éxito por el consejero!
                        </div>
                      )}
                      
                      <div className="pb-3 border-b border-gob-border">
                        <h4 className="text-sm font-bold text-[#6f1827] uppercase tracking-wider">Datos de la Empresa</h4>
                      </div>

                      <form onSubmit={handleSaveProxyProfile} className="space-y-6 text-xs font-semibold">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 font-medium">
                          
                          {/* Folio SIISNE */}
                          <div className="flex flex-col gap-1 md:col-span-2">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Folio SIISNE</label>
                            <input
                              type="text"
                              placeholder="Ingrese Folio SIISNE"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.folioSIISNE || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, folioSIISNE: e.target.value })}
                            />
                          </div>

                          {/* Nombre */}
                          <div className="flex flex-col gap-1 md:col-span-2">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Nombre / Razón Social</label>
                            <input
                              type="text"
                              required
                              placeholder="Ingrese Nombre de la Empresa"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.nombre || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, nombre: e.target.value })}
                            />
                          </div>

                          {/* RFC */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">RFC</label>
                            <input
                              type="text"
                              required
                              placeholder="Ingrese RFC"
                              maxLength={13}
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 uppercase"
                              value={proxyCompanyForm.rfc || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, rfc: e.target.value.toUpperCase() })}
                            />
                          </div>

                          {/* Password */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Password Acceso</label>
                            <input
                              type="text"
                              required
                              placeholder="Ingrese Contraseña para la Empresa"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.password || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, password: e.target.value })}
                            />
                          </div>

                          {/* CP */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Código Postal (C.P.)</label>
                            <div className="relative">
                              <input
                                type="text"
                                maxLength={5}
                                placeholder="Ej. 96400"
                                className="w-full border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                                value={proxyCompanyForm.cp || ''}
                                onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, cp: e.target.value.replace(/\D/g, '') })}
                              />
                              {loadingProxyCP && (
                                <span className="absolute right-3 top-3 text-[10px] text-slate-400 font-mono">Buscando...</span>
                              )}
                            </div>
                          </div>

                          {/* Colonia */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Colonia</label>
                            {proxyColonias.length === 0 ? (
                              <input
                                type="text"
                                placeholder="Escriba la colonia"
                                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                                value={proxyCompanyForm.colonia || ''}
                                onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, colonia: e.target.value })}
                              />
                            ) : (
                              <select
                                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white font-medium cursor-pointer"
                                value={proxyCompanyForm.cveLocalidad || ''}
                                onChange={e => {
                                  const selId = Number(e.target.value);
                                  const name = proxyColonias.find(c => c.id === selId)?.nombre || '';
                                  setProxyCompanyForm({ ...proxyCompanyForm, cveLocalidad: selId, colonia: name });
                                }}
                              >
                                {proxyColonias.map((col) => (
                                  <option key={col.id} value={col.id}>{col.nombre}</option>
                                ))}
                              </select>
                            )}
                          </div>

                          {/* Estado */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Estado</label>
                            <input
                              type="text"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-[#f5f5f7] cursor-not-allowed"
                              value={proxyCompanyForm.estado || ''}
                              disabled
                            />
                          </div>

                          {/* Municipio */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Municipio / Alcaldía</label>
                            <input
                              type="text"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-[#f5f5f7] cursor-not-allowed"
                              value={proxyCompanyForm.municipio || ''}
                              disabled
                            />
                          </div>

                          {/* Dirección */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Calle / Dirección</label>
                            <input
                              type="text"
                              placeholder="Calle, Avenida..."
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.direccion || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, direccion: e.target.value })}
                            />
                          </div>

                          {/* No. Exterior */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">No. Exterior</label>
                            <input
                              type="text"
                              placeholder="No. Exterior"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.numExterior || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, numExterior: e.target.value })}
                            />
                          </div>

                          {/* Teléfono */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono</label>
                            <input
                              type="text"
                              required
                              placeholder="10 dígitos"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.telefono || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, telefono: e.target.value })}
                            />
                          </div>

                          {/* Email */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Email</label>
                            <input
                              type="email"
                              required
                              placeholder="correo@empresa.com"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.correo || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, correo: e.target.value })}
                            />
                          </div>

                          {/* Actividad Econo. */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Actividad Econo.</label>
                            <select
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                              value={proxyCompanyForm.cveActividad || 1}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, cveActividad: Number(e.target.value) })}
                            >
                              <option value={1}>Agricultura, Ganadería, Silvicultura, Caza y Pesca</option>
                              <option value={2}>Industrias Extractivas</option>
                              <option value={3}>Industrias de Transformación</option>
                              <option value={4}>Construcción</option>
                              <option value={5}>Electricidad, Gas y Agua</option>
                              <option value={6}>Comercio</option>
                              <option value={7}>Transportes, Comunicaciones y Servicios</option>
                            </select>
                          </div>

                          {/* No Trabajadores */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">No Trabajadores</label>
                            <select
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                              value={proxyCompanyForm.cveNoTrab || 1}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, cveNoTrab: Number(e.target.value) })}
                            >
                              <option value={1}>1 a 10 trabajadores</option>
                              <option value={2}>11 a 50 trabajadores</option>
                              <option value={3}>51 a 250 trabajadores</option>
                              <option value={4}>Más de 250 trabajadores</option>
                            </select>
                          </div>

                          {/* Solicita Servicio & Puesto */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Solicita Servicio (Nombre)</label>
                            <input
                              type="text"
                              placeholder="Nombre del Solicitante"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.contactoNombre || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, contactoNombre: e.target.value })}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto (Solicita)</label>
                            <input
                              type="text"
                              placeholder="Puesto del Solicitante"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.contactoPuesto || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, contactoPuesto: e.target.value })}
                            />
                          </div>

                          {/* Entrevista & Puesto */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Entrevista (Nombre)</label>
                            <input
                              type="text"
                              placeholder="Nombre del Entrevistador"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.entrevistador || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, entrevistador: e.target.value })}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto (Entrevista)</label>
                            <input
                              type="text"
                              placeholder="Puesto del Entrevistador"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.entrevistaPuesto || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, entrevistaPuesto: e.target.value })}
                            />
                          </div>

                          {/* Hrio. Entrevista & Días Entrevista */}
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Hrio. Entrevista</label>
                            <input
                              type="text"
                              placeholder="Ej. 09:00 a 14:00"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.horarioEntrevista || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, horarioEntrevista: e.target.value })}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 uppercase text-[9px] font-bold">Días Entrevista</label>
                            <input
                              type="text"
                              placeholder="Ej. Lunes a Viernes"
                              className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                              value={proxyCompanyForm.diasEntrevista || ''}
                              onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, diasEntrevista: e.target.value })}
                            />
                          </div>

                        </div>

                        <div className="flex justify-end pt-4 border-t border-gob-border">
                          <button
                            type="submit"
                            className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-xs uppercase px-5 py-2.5 rounded transition-all cursor-pointer shadow-sm"
                          >
                            Actualizar Registro de Empresa
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        </div>

      {/* Loading Overlays */}
      {(isLoadingProxyEmpresa || isLoadingProxyBuscador) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-md p-4 animate-fade-in font-sans">
          <div className="bg-white rounded-xl border border-[#bc955c]/30 p-8 max-w-xs w-full flex flex-col items-center text-center shadow-2xl overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#bc955c] via-[#611232] to-[#bc955c]"></div>
            <div className="relative w-16 h-16 mb-6">
              <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-[#611232] rounded-full border-t-transparent animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="w-2 h-2 bg-[#bc955c] rounded-full animate-pulse"></span>
              </div>
            </div>
            <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-widest mb-2">Preparando Gestión</h3>
            <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
              {isLoadingProxyEmpresa 
                ? "Cargando perfil institucional, vacantes activas y expedientes de candidatos..."
                : "Cargando perfil del candidato, recomendaciones y postulaciones..."}
            </p>
          </div>
        </div>
      )}

      {/* MODAL EDITAR PERFIL BUSCADOR POR CONSEJERO */}
      {showEditBuscadorModal && proxyBuscador && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-2 md:p-4 animate-fade-in text-slate-800 text-left">
          <div className="bg-white rounded-lg border border-gob-border w-[95vw] max-w-5xl flex flex-col p-4 md:p-6 space-y-4 shadow-xl h-[95vh] md:h-[85vh]">
            <div className="flex justify-between items-center border-b border-gob-border pb-3 shrink-0">
              <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                <User className="w-5 h-5 text-[#bc955c]" />
                Perfil del Candidato: {proxyBuscador.nombre}
              </h3>
              <button 
                onClick={() => setShowEditBuscadorModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
              <BuscadorProfileForm 
                formData={editBuscadorForm} 
                setFormData={setEditBuscadorForm} 
                token={token}
                isBuscadorView={false} 
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gob-border mt-4 shrink-0">
              <button 
                onClick={() => setShowEditBuscadorModal(false)}
                disabled={isSavingProxyBuscador}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded transition-colors uppercase cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button 
                disabled={isSavingProxyBuscador}
                onClick={async () => {
                  await handleUpdateProxyBuscador();
                  if (editBuscadorForm.solPuestoSol) {
                    try {
                      await api.createSolicitud(token, proxyBuscador.id, {
                        puestoSol: editBuscadorForm.solPuestoSol,
                        conocimientoyHabilidades: editBuscadorForm.solConocimiento,
                        salario: editBuscadorForm.solSalario,
                        viajar: editBuscadorForm.solViajar,
                        radicar: editBuscadorForm.solRadicar,
                        cveTipoEmp: editBuscadorForm.solTipoEmp,
                        cveTurno: editBuscadorForm.solTurno,
                        cveExperiencia: editBuscadorForm.solExperiencia,
                        fechaDisponible: editBuscadorForm.solFechaDisponible
                      });
                    } catch (e: any) {
                      console.error("Error al crear bitácora:", e);
                    }
                  }
                }}
                className="bg-[#6f1827] hover:bg-[#53111d] disabled:bg-slate-400 text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-all cursor-pointer shadow-sm flex items-center gap-2"
              >
                {isSavingProxyBuscador ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Guardando información del candidato...
                  </>
                ) : (
                  'Guardar Cambios y Bitácora'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 animate-bounce-short">
          <div className="bg-[#175247] text-white px-6 py-3.5 rounded-xl shadow-2xl border border-emerald-400/30 flex items-center gap-3.5 backdrop-blur-md">
            <div className="bg-[#50b5a3]/30 p-2 rounded-full border border-[#50b5a3]/50">
              <CheckCircle className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h5 className="font-extrabold text-xs uppercase tracking-wider text-emerald-100">{toastMessage.title}</h5>
              <p className="text-xs font-semibold text-white mt-0.5">{toastMessage.text}</p>
            </div>
          </div>
        </div>
      )}

      {/* 4-Tab Vacancy Registration Modal for Counselor (Proxy) */}
      {showNewVacancyModal && activeRole === 'CONSEJERO' && proxyEmpresa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-4xl w-full flex flex-col shadow-2xl overflow-hidden h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-[#6f1827] text-white p-4 flex justify-between items-center border-b border-[#bc955c]/30">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#bc955c]" />
                  {editingVacancyId ? 'Edición de Vacante' : 'Registro de Vacante'} (Consejero Proxy — {proxyEmpresa.nombre || proxyEmpresa.razonSocial})
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Registre ofertas de empleo vinculadas directamente a esta empresa
                </p>
              </div>
              <button 
                onClick={() => setShowNewVacancyModal(false)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex border-b border-gob-border bg-[#f5f5f7] p-2 gap-1.5 text-xs font-bold uppercase tracking-wider">
              <button
                onClick={() => setVacancyModalTab('generales')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  vacancyModalTab === 'generales' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <FileText className="w-4 h-4" />
                Datos Generales
              </button>
              <button
                onClick={() => setVacancyModalTab('prestaciones')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  vacancyModalTab === 'prestaciones' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Clock className="w-4 h-4" />
                Requisitos y Actividades
              </button>
              <button
                onClick={() => setVacancyModalTab('empresa')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  vacancyModalTab === 'empresa' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Empresa / Sucursal
              </button>
              <button
                onClick={() => setVacancyModalTab('complementaria')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  vacancyModalTab === 'complementaria' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Info className="w-4 h-4" />
                Inf. Complementaria
              </button>
            </div>

            {newVacancyForm.estatus === 3 && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mx-4 mt-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-full">
                    <Info className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <h4 className="text-red-800 font-bold text-sm uppercase">Oferta Cancelada (Solo Lectura)</h4>
                    <p className="text-red-600 text-xs mt-0.5">Esta vacante se encuentra cancelada y no puede ser modificada. Reactívela para habilitar su edición.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable Tab Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className={`space-y-6 ${newVacancyForm.estatus !== 1 ? 'pointer-events-none opacity-80' : ''}`}>
              
              {/* TAB 1: DATOS GENERALES */}
              {vacancyModalTab === 'generales' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Datos Personales y del Puesto
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Fecha de Registro</label>
                        <input
                          type="date"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.fechaRegistro}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, fechaRegistro: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Folio SILAP</label>
                        <input
                          type="text"
                          placeholder="SILAP-2026-X"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.folioSilap}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, folioSilap: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Vacante</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.tipoVacante}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoVacante: e.target.value })}
                        >
                          <option value="Normal">Normal</option>
                          <option value="Temporal">Temporal</option>
                          <option value="Capacitación">Capacitación mixta</option>
                          <option value="Prácticas">Prácticas profesionales</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Contrato</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.tipoContrato}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoContrato: e.target.value })}
                        >
                          <option value="Permanente">Permanente</option>
                          <option value="Por Tiempo Determinado">Por Tiempo Determinado</option>
                          <option value="Por Obra Determinada">Por Obra Determinada</option>
                          <option value="Honorarios">Honorarios</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Causa de Origen</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.causaOrigen}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, causaOrigen: e.target.value })}
                        >
                          <option value="Nueva Creación">Nueva Creación</option>
                          <option value="Vacante por Renuncia">Vacante por Renuncia</option>
                          <option value="Incremento de Producción">Incremento de Producción</option>
                          <option value="Incapacidad">Incapacidad</option>
                          <option value="Jubilación">Jubilación</option>
                          <option value="Otra">Otra</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Descripción de Oferta y Actividades */}
                  <div className="space-y-4 font-semibold">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Descripción de la Oferta y Actividades
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Clasificación de Ocupaciones</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.idClasificacionOcupacion}
                          onChange={e => {
                            const val = parseInt(e.target.value) || 1;
                            setNewVacancyForm({ ...newVacancyForm, idClasificacionOcupacion: val, idOcupacion: 0 }); // reset ocupacion
                          }}
                        >
                          <option value="0">Seleccione...</option>
                          {catClasificacionOcupaciones.map(c => (
                            <option key={c.id} value={c.id}>{c.descripcion}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Ocupación Específica</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.idOcupacion}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, idOcupacion: parseInt(e.target.value) || 0 })}
                        >
                          <option value="0">Seleccione...</option>
                          {catDetalleOcupaciones.map(d => (
                            <option key={d.id} value={d.id}>{d.descripcion}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="flex flex-col gap-1 md:col-span-3">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto Ofrecido</label>
                        <InclusiveJobTitleInput
                          value={newVacancyForm.puestoOfrecido}
                          onChange={val => setNewVacancyForm({ ...newVacancyForm, puestoOfrecido: val })}
                          token={token}
                          placeholder="Ej. Desarrollador Web Full Stack"
                          className="border border-gob-border p-2.5 rounded text-slate-800 w-full"
                          idOcupacion={newVacancyForm.idOcupacion}
                          onActividadesSuggestion={(actividades) => {
                            if (!newVacancyForm.actividadesRealizar) {
                              setNewVacancyForm((prev: any) => ({ ...prev, actividadesRealizar: actividades }));
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* Descripción General de la Oferta */}
                    <div className="flex flex-col gap-1 text-xs font-semibold">
                      <label className="text-slate-600 uppercase text-[9.5px] font-bold tracking-wide">
                        Descripción General de la Oferta (Resumen del Puesto)
                      </label>
                      <textarea
                        rows={5}
                        placeholder="Describa el propósito general y resumen objetivo del puesto de trabajo..."
                        className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white"
                        value={newVacancyForm.describeOferta}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, describeOferta: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold font-sans">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Salario Mensual (MXN)</label>
                        <input
                          type="number"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.salario}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, salario: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">No. Plazas</label>
                        <input
                          type="number"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.noPlazas}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, noPlazas: parseInt(e.target.value) || 1 })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRESTACIONES Y ACTIVIDADES */}
              {vacancyModalTab === 'prestaciones' && (
                <div className="space-y-6 animate-fade-in font-sans">
                  
                  {/* Requisitos del Puesto */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Requisitos del Puesto
                    </h4>
                    {/* Escolaridad y Acreditación */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Nivel de Escolaridad</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.idEscolaridadMin}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, idEscolaridadMin: parseInt(e.target.value) || 5 })}
                        >
                          <option value="1">Primaria</option>
                          <option value="2">Secundaria</option>
                          <option value="3">Preparatoria / Bachillerato</option>
                          <option value="4">Técnico Superior</option>
                          <option value="5">Licenciatura / Profesional</option>
                          <option value="6">Maestría / Doctorado</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Constancia / Documento</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.constanciaDocumento || 'No cuenta con constancia'}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, constanciaDocumento: e.target.value })}
                        >
                          <option value="No cuenta con constancia">No cuenta con constancia</option>
                          <option value="Constancia">Constancia</option>
                          <option value="Certificado">Certificado</option>
                          <option value="Título">Título</option>
                          <option value="Cédula Profesional">Cédula Profesional</option>
                          <option value="Carta Pasante">Carta Pasante</option>
                          <option value="Boleta de Calificaciones">Boleta de Calificaciones</option>
                        </select>
                      </div>
                    </div>

                    {/* Experiencia Laboral y Dominio Técnico */}
                    <div className="border border-gob-border/80 bg-slate-50/60 p-3.5 rounded-lg space-y-3 mt-1">
                      <div className="flex flex-col gap-1 text-xs font-semibold">
                        <label className="text-slate-600 uppercase text-[9.5px] font-extrabold tracking-wide">
                          Experiencia Laboral en el Puesto (Tiempo Requerido)
                        </label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.experienciaPuesto}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, experienciaPuesto: e.target.value })}
                        >
                          <option value="Ninguna">Ninguna / Prácticas</option>
                          <option value="6 meses - 1 año">6 meses - 1 año</option>
                          <option value="1 - 2 años">1 - 2 años</option>
                          <option value="2 - 5 años">2 - 5 años</option>
                          <option value="Más de 5 años">Más de 5 años</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1 text-xs font-semibold">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <label className="text-slate-600 uppercase text-[9.5px] font-extrabold tracking-wide">
                            Conocimientos y Herramientas (Relacionados con la Experiencia)
                          </label>
                          <span className="text-[9.5px] text-slate-500 font-normal italic">Manejo de software, herramientas o conocimientos clave desempeñados</span>
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Describa los conocimientos técnicos, herramientas y funciones clave vinculados a la experiencia laboral requerida en este puesto..."
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white"
                          value={newVacancyForm.habilidades}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, habilidades: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Actividades a Realizar */}
                    <div className="bg-slate-50/80 p-4 rounded-xl border border-gob-border space-y-2.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-gob-border/80 pb-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
                            ACTIVIDADES A REALIZAR (FUNCIONES Y TAREAS DIARIAS)
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-medium mt-0.5">
                            Especifique detalladamente las funciones principales y actividades que desempeñará el trabajador.
                          </p>
                        </div>
                        <span className="text-[10px] text-[#50b5a3] font-bold italic flex items-center gap-1">
                          ✨ Sugerencias automáticas por ocupación SNE
                        </span>
                      </div>
                      <textarea
                        rows={6}
                        placeholder="Describa detalladamente las funciones principales, tareas diarias y actividades específicas que desempeñará el trabajador..."
                        className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white w-full text-xs"
                        value={newVacancyForm.actividadesRealizar || ''}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, actividadesRealizar: e.target.value })}
                      />
                    </div>

                    {/* SECTION: IDIOMAS */}
                    <div className="bg-slate-50/80 p-4 rounded-xl border border-gob-border space-y-4 shadow-2xs">
                      <div className="border-b border-gob-border/80 pb-2">
                        <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
                          IDIOMAS
                        </h4>
                        <p className="text-[10.5px] text-rose-600 font-semibold mt-0.5">
                          (*) Datos requeridos
                        </p>
                      </div>

                      {/* Input Form Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                        {/* Idioma */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            IDIOMA <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={idiomaForm.idioma}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, idioma: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            <option value="">Selecciona...</option>
                            <option value="Inglés">Inglés</option>
                            <option value="Francés">Francés</option>
                            <option value="Alemán">Alemán</option>
                            <option value="Italiano">Italiano</option>
                            <option value="Portugués">Portugués</option>
                            <option value="Chino Mandarín">Chino Mandarín</option>
                            <option value="Japonés">Japonés</option>
                            <option value="Ruso">Ruso</option>
                            <option value="Lengua Indígena">Lengua Indígena (Tzotzil, Tzeltal, Ch'ol, etc.)</option>
                            <option value="Otro">Otro</option>
                          </select>
                        </div>

                        {/* Nivel */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            NIVEL <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={idiomaForm.nivel}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, nivel: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            <option value="">Selecciona nivel...</option>
                            <option value="Básico">Básico</option>
                            <option value="Intermedio">Intermedio</option>
                            <option value="Avanzado">Avanzado</option>
                            <option value="Nativo / Fluido">Nativo / Fluido</option>
                          </select>
                        </div>

                        {/* Certificación */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            CERTIFICACIÓN
                          </label>
                          <input
                            type="text"
                            value={idiomaForm.certificacion}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, certificacion: e.target.value })}
                            placeholder="Ej. TOEFL, Cambridge, DELF"
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          />
                        </div>

                        {/* Dirección electrónica de certificación */}
                        <div className="flex flex-col gap-1 md:col-span-3">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            DIRECCIÓN ELECTRÓNICA DE CERTIFICACIÓN
                          </label>
                          <input
                            type="text"
                            value={idiomaForm.urlCertificacion}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, urlCertificacion: e.target.value })}
                            placeholder="https://..."
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          />
                        </div>

                        <div className="md:col-span-3 flex justify-end">
                          <button
                            type="button"
                            onClick={handleAddIdioma}
                            className="bg-[#611232] hover:bg-[#4d0e28] text-white text-xs font-bold px-4 py-2 rounded transition-colors uppercase cursor-pointer shadow-xs"
                          >
                            + AGREGAR IDIOMA
                          </button>
                        </div>
                      </div>

                      {/* Registered Idiomas List */}
                      {(newVacancyForm.idiomasList || []).length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-gob-border/60">
                          <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Idiomas Requeridos Registrados ({(newVacancyForm.idiomasList || []).length})
                          </h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(newVacancyForm.idiomasList || []).map((item: any) => (
                              <div
                                key={item.id}
                                className="p-3 bg-white border border-gob-border rounded-lg flex items-center justify-between gap-3 shadow-2xs hover:bg-slate-50 transition-colors"
                              >
                                <div className="space-y-0.5">
                                  <h6 className="font-bold text-xs text-slate-800 flex items-center gap-2">
                                    <span>🌐 {item.idioma}</span>
                                    <span className="bg-[#bc955c]/20 text-[#611232] text-[10px] font-bold px-2 py-0.5 rounded border border-[#bc955c]/40">
                                      {item.nivel}
                                    </span>
                                  </h6>
                                  {item.certificacion && (
                                    <p className="text-[11px] text-slate-600">
                                      Certificación: <strong className="text-slate-700">{item.certificacion}</strong>
                                    </p>
                                  )}
                                  {item.urlCertificacion && (
                                    <a
                                      href={item.urlCertificacion}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[10px] text-blue-600 underline block truncate max-w-[200px]"
                                    >
                                      {item.urlCertificacion}
                                    </a>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveIdioma(item.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1.5 rounded transition-colors cursor-pointer"
                                  title="Eliminar idioma"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* COMPETENCIAS Y HABILIDADES */}
                    <div className="bg-slate-50/80 p-4 rounded-xl border border-gob-border space-y-3.5 shadow-2xs">
                      <div className="border-b border-gob-border/80 pb-2">
                        <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
                          COMPETENCIAS
                        </h4>
                        <ul className="text-[10.5px] text-slate-600 mt-1 space-y-0.5 font-medium leading-tight">
                          <li>- Para agregar una competencia, da <strong>[Clic]</strong> sobre el recuadro, busca la opción deseada y selecciónala.</li>
                          <li>- Para agregar una habilidad, teclea la palabra, luego, presiona <strong>[Enter] [Tab] ó [,]</strong></li>
                          <li className="text-rose-600 font-semibold mt-0.5">* Los cambios se guardarán en automático.</li>
                        </ul>
                      </div>

                      {/* Competencia(s) */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide">
                          COMPETENCIA(S):
                        </label>
                        <div className="p-2 border border-gob-border rounded bg-white min-h-[44px] flex flex-wrap items-center gap-2 focus-within:border-[#4a90e2]">
                          {(newVacancyForm.competencias || newVacancyForm.competenciasList || []).map((comp: string) => (
                            <span
                              key={comp}
                              className="bg-[#50b5a3]/20 text-[#0f463e] text-xs font-bold px-3 py-1 rounded border border-[#50b5a3]/50 flex items-center gap-1.5 shadow-2xs animate-fade-in"
                            >
                              {comp}
                              <button
                                type="button"
                                onClick={() => handleRemoveCompetencia(comp)}
                                className="hover:text-rose-700 font-bold text-sm ml-0.5 cursor-pointer leading-none"
                              >
                                &times;
                              </button>
                            </span>
                          ))}

                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAddCompetencia(e.target.value);
                              }
                            }}
                            className="bg-transparent text-xs text-slate-600 font-semibold focus:outline-none cursor-pointer border-none py-1 min-w-[180px]"
                          >
                            <option value="">+ Seleccionar competencia...</option>
                            {LISTA_COMPETENCIAS.filter(c => !(newVacancyForm.competencias || newVacancyForm.competenciasList || []).includes(c)).map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Habilidad(es) */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide">
                          HABILIDAD(ES):
                        </label>
                        <div className="p-2 border border-gob-border rounded bg-white min-h-[44px] flex flex-wrap items-center gap-2 focus-within:border-[#4a90e2]">
                          {(newVacancyForm.habilidadesList || []).map((hab: string) => (
                            <span
                              key={hab}
                              className="bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1 rounded border border-slate-300 flex items-center gap-1.5 shadow-2xs animate-fade-in"
                            >
                              {hab}
                              <button
                                type="button"
                                onClick={() => handleRemoveHabilidad(hab)}
                                className="hover:text-rose-600 font-bold text-sm ml-0.5 cursor-pointer leading-none"
                              >
                                &times;
                              </button>
                            </span>
                          ))}

                          <input
                            type="text"
                            value={habilidadInput}
                            onChange={(e) => setHabilidadInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === 'Tab' || e.key === ',') {
                                e.preventDefault();
                                handleAddHabilidadInput();
                              }
                            }}
                            onBlur={handleAddHabilidadInput}
                            placeholder="Agregar otra habilidad..."
                            className="bg-transparent text-xs text-slate-700 font-semibold focus:outline-none min-w-[170px] py-1"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Requisitos Generales y Perfil */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold pt-1">
                      {/* Rango de Edad */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Rango de Edad Requerido</label>
                        <div className="flex items-center gap-1.5 font-bold">
                          <input
                            type="number"
                            placeholder="Mín"
                            className="border border-gob-border p-2 rounded text-slate-800 w-16 text-center font-bold bg-white focus:outline-none focus:border-[#4a90e2]"
                            value={newVacancyForm.edadMin}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, edadMin: parseInt(e.target.value) || 18 })}
                          />
                          <span className="text-slate-400 font-normal text-xs">-</span>
                          <input
                            type="number"
                            placeholder="Máx"
                            className="border border-gob-border p-2 rounded text-slate-800 w-16 text-center font-bold bg-white focus:outline-none focus:border-[#4a90e2]"
                            value={newVacancyForm.edadMax}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, edadMax: parseInt(e.target.value) || 60 })}
                          />
                          <span className="text-slate-500 font-semibold text-[11px]">años</span>
                        </div>
                      </div>

                      {/* Género */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Género</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.genero}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, genero: e.target.value })}
                        >
                          <option value="Indistinto">Indistinto</option>
                          <option value="Masculino">Masculino</option>
                          <option value="Femenino">Femenino</option>
                        </select>
                      </div>

                      {/* Licencia de Manejo */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Licencia de Manejo</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.licenciaManejo}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, licenciaManejo: e.target.value })}
                        >
                          <option value="No requerida">No requerida</option>
                          <option value="Tipo A">Tipo A</option>
                          <option value="Tipo B">Tipo B</option>
                          <option value="Tipo C">Tipo C</option>
                          <option value="Tipo Federal">Tipo Federal</option>
                        </select>
                      </div>

                      {/* Cartilla Militar */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Cartilla Militar</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.cartilla}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, cartilla: e.target.value })}
                        >
                          <option value="No requerida">No requerida</option>
                          <option value="Liberada">Liberada</option>
                        </select>
                      </div>
                    </div>

                    {/* JORNADA Y HORARIO DE TRABAJO */}
                    <div className="bg-slate-50/90 p-4 rounded-xl border border-gob-border space-y-4 shadow-2xs font-sans mt-2">
                      <div className="border-b border-gob-border/80 pb-2 flex justify-between items-center">
                        <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
                          JORNADA Y HORARIO DE TRABAJO
                        </h4>
                        <span className="text-[10px] text-rose-600 font-semibold">* Campos requeridos</span>
                      </div>

                      {/* 1. Jornada Laboral */}
                      <div className="space-y-1.5">
                        <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide block">
                          JORNADA LABORAL <span className="text-rose-600">*</span>
                        </label>
                        <div className="flex flex-wrap gap-4 text-xs font-semibold">
                          {[
                            'Tiempo completo',
                            'Medio tiempo',
                            'Fines de semana',
                            'Teletrabajo',
                            'Modalidad mixta (presencial y teletrabajo)'
                          ].map((jornada) => (
                            <label key={jornada} className="flex items-center gap-2 cursor-pointer text-slate-800">
                              <input
                                type="radio"
                                name="jornadaLaboralConsejero"
                                value={jornada}
                                checked={(newVacancyForm.jornadaLaboral || 'Tiempo completo') === jornada}
                                onChange={e => setNewVacancyForm({ ...newVacancyForm, jornadaLaboral: e.target.value })}
                                className="text-[#611232] focus:ring-[#611232]"
                              />
                              <span>{jornada}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* 2. Horario - Días Laborales & Días Seleccionados */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                        {/* Días Laborales Dropdown */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            DÍAS LABORALES <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={newVacancyForm.diasLaboralesTipo || 'Lunes a Viernes'}
                            onChange={e => {
                              const tipo = e.target.value;
                              let newSeleccionados = newVacancyForm.diasSeleccionados || [];
                              if (tipo === 'Lunes a Viernes') {
                                newSeleccionados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
                              } else if (tipo === 'Lunes a Sábado') {
                                newSeleccionados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
                              } else if (tipo === 'Todos los días') {
                                newSeleccionados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
                              }
                              setNewVacancyForm({
                                ...newVacancyForm,
                                diasLaboralesTipo: tipo,
                                diasSeleccionados: newSeleccionados
                              });
                            }}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            <option value="Lunes a Viernes">Lunes a Viernes</option>
                            <option value="Lunes a Sábado">Lunes a Sábado</option>
                            <option value="Sólo algunos días">Sólo algunos días</option>
                            <option value="Todos los días">Todos los días</option>
                          </select>
                        </div>

                        {/* Selecciona los Días Checkboxes */}
                        <div className="flex flex-col gap-1 md:col-span-2">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            SELECCIONA LOS DÍAS
                          </label>
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                            {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia) => {
                              const current = newVacancyForm.diasSeleccionados || ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
                              const isChecked = current.includes(dia);
                              return (
                                <label key={dia} className="flex items-center gap-1.5 cursor-pointer text-slate-800 font-medium">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={e => {
                                      const updated = e.target.checked
                                        ? [...current, dia]
                                        : current.filter((d: string) => d !== dia);
                                      let autoTipo = 'Sólo algunos días';
                                      if (updated.length === 7) autoTipo = 'Todos los días';
                                      else if (updated.length === 5 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].every(d => updated.includes(d))) autoTipo = 'Lunes a Viernes';
                                      else if (updated.length === 6 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].every(d => updated.includes(d))) autoTipo = 'Lunes a Sábado';

                                      setNewVacancyForm({ ...newVacancyForm, diasLaboralesTipo: autoTipo, diasSeleccionados: updated });
                                    }}
                                    className="rounded text-[#50b5a3] focus:ring-[#50b5a3] w-4 h-4 cursor-pointer"
                                  />
                                  <span>{dia}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        {/* Horario de entrada */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            HORARIO DE ENTRADA <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={newVacancyForm.horarioDe || '07:00'}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, horarioDe: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            {['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                        </div>

                        {/* Horario de salida */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            HORARIO DE SALIDA <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={newVacancyForm.horarioA || '15:00'}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, horarioA: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            {['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00'].map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* 3. Aclaraciones de horario */}
                      <div className="flex flex-col gap-1 text-xs font-semibold">
                        <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                          ACLARACIONES DE HORARIO
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Ej. EL DIA DE DESCANSO ES ROTATIVO"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white"
                          value={newVacancyForm.aclaracionesHorario || ''}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, aclaracionesHorario: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Requirements Checkboxes */}
                    <div className="border border-gob-border p-3.5 rounded bg-slate-50 flex flex-wrap gap-x-6 gap-y-2 mt-4 text-xs font-bold">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.disponibilidadViajar}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, disponibilidadViajar: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Disponibilidad para Viajar
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.disponibilidadRadicarFuera}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, disponibilidadRadicarFuera: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Disponibilidad para Radicar Fuera
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.licenciaMotociclista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, licenciaMotociclista: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Licencia de Motociclista
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.pasaporte}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, pasaporte: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Pasaporte
                      </label>
                    </div>
                  </div>
                  
                  {/* Prestaciones Ofrecidas */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Prestaciones Ofrecidas
                    </h4>
                    <div className="border border-gob-border p-3.5 rounded bg-slate-50 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.prestacionesLey}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, prestacionesLey: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Prestaciones de Ley
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.capacitacionEntrenamiento}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, capacitacionEntrenamiento: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Capacitación/Entrenamiento
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPlanta}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPlanta: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Posibilidades de Planta
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPromocion}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPromocion: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Posibilidades de Promoción
                      </label>
                    </div>

                    <div className="flex flex-col gap-1 text-xs font-semibold">
                      <label className="text-slate-500 uppercase text-[9px] font-bold">Otras Prestaciones</label>
                      <textarea
                        rows={2}
                        placeholder="Describa vales de despensa, fondo de ahorro, etc..."
                        className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                        value={newVacancyForm.otrasPrestaciones}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, otrasPrestaciones: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Vigencia y Estatus */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-500 uppercase text-[9px] font-bold">Vigencia de Oferta</label>
                      <input
                        type="date"
                        className="border border-gob-border p-2.5 rounded text-slate-800"
                        value={newVacancyForm.vigencia}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, vigencia: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-500 uppercase text-[9px] font-bold">Estatus Inicial</label>
                      <select
                        className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                        value={newVacancyForm.estatus}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, estatus: parseInt(e.target.value) || 1 })}
                      >
                        <option value="1">Vigente / Activa</option>
                        <option value="2">Cerrada</option>
                        <option value="3">Cancelada</option>
                        <option value="4">Vencida</option>
                        <option value="5">Colocada</option>
                      </select>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 3: EMPRESA */}
              {vacancyModalTab === 'empresa' && (
                <div className="space-y-6 animate-fade-in text-xs font-semibold">
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Razón Social Empleadora (Proxy)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Nombre / Razón Social</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-850 bg-[#f5f5f7] cursor-not-allowed font-bold"
                          value={newVacancyForm.empresaNombre}
                          disabled
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono Corporativo</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-850 bg-[#f5f5f7] cursor-not-allowed font-medium"
                          value={newVacancyForm.empresaTelefono}
                          disabled
                        />
                      </div>
                      <div className="flex flex-col gap-1 md:col-span-3">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Dirección Fiscal</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-855 bg-[#f5f5f7] cursor-not-allowed font-medium"
                          value={newVacancyForm.empresaDireccion}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Contacto de la Vacante</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.solicitaNombre}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, solicitaNombre: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto de Contacto</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.solicitaPuesto}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, solicitaPuesto: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Persona que Entrevista</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.entrevistaNombre}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, entrevistaNombre: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto de Entrevistador</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.entrevistaPuesto}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, entrevistaPuesto: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Horario de Entrevista</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.horarioEntrevista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, horarioEntrevista: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Días de Entrevista</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.diasEntrevista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, diasEntrevista: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ubicación de la Vacante */}
                  <div className="space-y-4 border-t border-gob-border pt-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
                      Ubicación de la Vacante (Centro de Trabajo)
                    </h4>

                    {/* Selector: ¿Mismo domicilio o cambia? */}
                    <div className="bg-slate-50/90 border border-gob-border p-3.5 rounded-lg space-y-3 font-sans">
                      <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide block">
                        ¿El centro de trabajo es el mismo domicilio registrado de la empresa?
                      </label>
                      <div className="flex flex-col sm:flex-row gap-3 text-xs font-semibold">
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          esMismoDomicilio ? 'bg-white border-[#611232] shadow-xs text-[#611232]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioConsejero"
                            checked={esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(true)}
                            className="text-[#611232] focus:ring-[#611232]"
                          />
                          <span>Sí, es el mismo domicilio de la empresa</span>
                        </label>
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          !esMismoDomicilio ? 'bg-white border-[#611232] shadow-xs text-[#611232]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioConsejero"
                            checked={!esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(false)}
                            className="text-[#611232] focus:ring-[#611232]"
                          />
                          <span>No, cambia domicilio (Nuevo centro de trabajo)</span>
                        </label>
                      </div>

                      {esMismoDomicilio ? (
                        <div className="bg-white p-3 rounded border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5 shadow-2xs mt-2">
                          <Building className="w-4 h-4 text-[#611232] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-slate-800">Domicilio Oficial de la Empresa Se Utilizará Para Esta Vacante:</p>
                            <p className="font-medium text-slate-600 mt-0.5">
                              {[
                                newVacancyForm.ubicacionCalleNum || proxyEmpresa?.direccion || proxyEmpresa?.calleNum,
                                (typeof newVacancyForm.ubicacionColonia === 'object' ? newVacancyForm.ubicacionColonia?.nombre : newVacancyForm.ubicacionColonia) || (typeof proxyEmpresa?.colonia === 'object' ? proxyEmpresa?.colonia?.nombre : proxyEmpresa?.colonia),
                                (typeof newVacancyForm.ubicacionMunicipioNombre === 'object' ? newVacancyForm.ubicacionMunicipioNombre?.nombre : newVacancyForm.ubicacionMunicipioNombre) || (typeof proxyEmpresa?.municipio === 'object' ? proxyEmpresa?.municipio?.nombre : proxyEmpresa?.municipio),
                                (typeof newVacancyForm.ubicacionEstadoNombre === 'object' ? newVacancyForm.ubicacionEstadoNombre?.nombre : newVacancyForm.ubicacionEstadoNombre) || (typeof proxyEmpresa?.estado === 'object' ? proxyEmpresa?.estado?.nombre : proxyEmpresa?.estado),
                                newVacancyForm.ubicacionCP ? `C.P. ${newVacancyForm.ubicacionCP}` : null
                              ].filter(Boolean).map(v => typeof v === 'object' ? (v?.nombre || '') : String(v)).join(', ') || 'Dirección registrada en el perfil de la empresa.'}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-1 text-[11px] text-slate-500 font-medium italic">
                          Ingrese a continuación la información completa de la nueva ubicación donde laborará el candidato.
                        </div>
                      )}
                    </div>

                    {/* Desplegable de Campos de Domicilio */}
                    {(!esMismoDomicilio || true) && (
                      <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 font-sans transition-all ${
                        esMismoDomicilio ? 'opacity-70' : 'opacity-100'
                      }`}>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Código Postal (C.P.)</label>
                          <div className="relative">
                            <input
                              type="text"
                              maxLength={5}
                              placeholder="Ej. 96400"
                              disabled={esMismoDomicilio}
                              className="w-full border border-gob-border p-2.5 rounded text-slate-800 font-medium disabled:bg-[#f5f5f7] disabled:cursor-not-allowed"
                              value={newVacancyForm.ubicacionCP || ''}
                              onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionCP: e.target.value.replace(/\D/g, '') })}
                            />
                            {loadingVacancyCP && (
                              <span className="absolute right-3 top-3 text-[10px] text-slate-400 font-mono">Buscando...</span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Estado</label>
                          <input
                            type="text"
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-[#f5f5f7] cursor-not-allowed font-medium"
                            value={typeof newVacancyForm.ubicacionEstadoNombre === 'object' ? (newVacancyForm.ubicacionEstadoNombre?.nombre || '') : (newVacancyForm.ubicacionEstadoNombre || '')}
                            disabled
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Municipio</label>
                          <input
                            type="text"
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-[#f5f5f7] cursor-not-allowed font-medium"
                            value={typeof newVacancyForm.ubicacionMunicipioNombre === 'object' ? (newVacancyForm.ubicacionMunicipioNombre?.nombre || '') : (newVacancyForm.ubicacionMunicipioNombre || '')}
                            disabled
                          />
                        </div>
                        <div className="flex flex-col gap-1 md:col-span-3">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Colonia</label>
                          <select
                            disabled={esMismoDomicilio}
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-white flex-1 font-medium cursor-pointer disabled:bg-[#f5f5f7] disabled:cursor-not-allowed"
                            value={typeof newVacancyForm.ubicacionColonia === 'object' ? (newVacancyForm.ubicacionColonia?.nombre || '') : (newVacancyForm.ubicacionColonia || '')}
                            onChange={e => {
                              const val = e.target.value;
                              const col = (vacancyColonias || []).find(c => c && c.nombre === val);
                              setNewVacancyForm({
                                ...newVacancyForm,
                                ubicacionColonia: val,
                                ubicacionLocalidad: col ? col.id : null
                              });
                            }}
                          >
                            {(vacancyColonias || []).length === 0 ? (
                              <option value={typeof newVacancyForm.ubicacionColonia === 'object' ? (newVacancyForm.ubicacionColonia?.nombre || '') : (newVacancyForm.ubicacionColonia || '')}>
                                {typeof newVacancyForm.ubicacionColonia === 'object' ? (newVacancyForm.ubicacionColonia?.nombre || 'Seleccione...') : (newVacancyForm.ubicacionColonia || 'Seleccione...')}
                              </option>
                            ) : (
                              (vacancyColonias || []).map((col, idx) => (
                                <option key={idx} value={col?.nombre}>{col?.nombre}</option>
                              ))
                            )}
                          </select>
                        </div>

                        <div className="flex flex-col gap-1 md:col-span-3">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Calle y Número</label>
                          <input
                            type="text"
                            disabled={esMismoDomicilio}
                            placeholder="Calle y no. exterior"
                            className="border border-gob-border p-2.5 rounded text-slate-800 font-medium disabled:bg-[#f5f5f7] disabled:cursor-not-allowed"
                            value={newVacancyForm.ubicacionCalleNum}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionCalleNum: e.target.value })}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono de Enlace</label>
                          <input
                            type="text"
                            placeholder="Ej. 921-123-4567"
                            className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                            value={newVacancyForm.ubicacionTelefono}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionTelefono: e.target.value })}
                          />
                        </div>
                        <div className="flex flex-col gap-1 md:col-span-2">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Correo Electrónico de Vacante</label>
                          <input
                            type="email"
                            placeholder="Ej. vacantes@empresa.com"
                            className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                            value={newVacancyForm.ubicacionCorreo}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionCorreo: e.target.value })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: INF. COMPLEMENTARIA */}
              {vacancyModalTab === 'complementaria' && (
                <div className="space-y-6 animate-fade-in font-sans">
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Información de Vinculación e Inclusión
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">¿Cómo se enteró del SNE?</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.comoEnteroSne}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, comoEnteroSne: e.target.value })}
                        >
                          <option value="Redes Sociales">Redes Sociales</option>
                          <option value="Feria de Empleo">Feria de Empleo</option>
                          <option value="Radio/TV">Radio/TV</option>
                          <option value="Periódico">Periódico</option>
                          <option value="Recomendación">Recomendación</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Discapacidad Admitida (Inclusión)</label>
                        <div className="flex gap-2">
                          <select
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-white flex-1 font-medium"
                            value={newVacancyForm.tipoDiscapacidadSeleccionada}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoDiscapacidadSeleccionada: e.target.value })}
                          >
                            <option value="Ninguna">Ninguna / No aplica</option>
                            <option value="Motriz">Motriz</option>
                            <option value="Visual">Visual</option>
                            <option value="Auditiva">Auditiva</option>
                            <option value="Intelectual">Intelectual</option>
                            <option value="Mental">Mental</option>
                          </select>
                          <button
                            type="button"
                            onClick={handleAddDiscapacidad}
                            className="bg-[#13322e] hover:bg-[#0f2825] text-white font-bold text-xs uppercase px-4 py-2.5 rounded cursor-pointer transition-colors"
                          >
                            Agregar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-slate-500 uppercase text-[9px] font-bold block">Lista de Discapacidades Aceptadas</span>
                    <div className="border border-gob-border rounded overflow-hidden bg-white max-w-lg">
                      <table className="w-full text-left border-collapse text-xs bg-white">
                        <thead>
                          <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold">
                            <th className="p-3">Discapacidad</th>
                            <th className="p-3 text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {newVacancyForm.discapacidades && newVacancyForm.discapacidades.length > 0 ? (
                            newVacancyForm.discapacidades.map((dis: string, index: number) => (
                              <tr key={index} className="hover:bg-slate-50">
                                <td className="p-3 text-slate-800">{dis}</td>
                                <td className="p-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDiscapacidad(dis)}
                                    className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={2} className="p-4 text-center text-slate-400 italic">
                                Ninguna discapacidad cargada.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 text-xs font-semibold">
                    <label className="text-slate-500 uppercase text-[9px] font-bold">Observaciones Generales</label>
                    <textarea
                      rows={3}
                      placeholder="Ingrese especificaciones adicionales..."
                      className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                      value={newVacancyForm.observaciones}
                      onChange={e => setNewVacancyForm({ ...newVacancyForm, observaciones: e.target.value })}
                    />
                  </div>
                </div>
              )}

              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-[#f5f5f7] p-4 flex justify-end gap-3 border-t border-gob-border">
              <button 
                onClick={() => setShowNewVacancyModal(false)}
                className="border border-gob-border hover:bg-slate-100 font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer text-slate-600 bg-white"
              >
                Cancelar
              </button>
              <button 
                onClick={handleCreateVacante}
                disabled={newVacancyForm.estatus !== 1}
                className={`${newVacancyForm.estatus !== 1 ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-[#6f1827] hover:bg-[#53111d] text-white cursor-pointer shadow-sm'} font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-all flex items-center gap-1.5`}
              >
                <CheckCircle className={`w-4 h-4 ${newVacancyForm.estatus !== 1 ? 'text-slate-400' : 'text-[#bc955c]'}`} />
                Guardar Vacante
              </button>
            </div>
          </div>
        </div>
      )}
      {showSeguimientoModal && seguimientoCandidatoInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-6xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex justify-between items-center border-b border-gob-border pb-3">
              <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#bc955c]" />
                Seguimiento y Colocación - {seguimientoCandidatoInfo.buscador?.nombre || seguimientoCandidatoInfo.candidatoNombre || seguimientoCandidatoInfo.solicitanteNombre || seguimientoCandidatoInfo.nombre || ''} {seguimientoCandidatoInfo.buscador?.paterno || seguimientoCandidatoInfo.paterno || ''}
              </h3>
              <button 
                onClick={() => setShowSeguimientoModal(false)}
                className="text-slate-400 hover:text-slate-650 text-xl font-bold cursor-pointer font-sans"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[70vh]">
              {/* Left Column: History */}
              <div className="flex flex-col h-full border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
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
                              {seguimientoCandidatoInfo.seguimientos && seguimientoCandidatoInfo.seguimientos.length > 0 && (
                                <p className="font-mono bg-white/50 p-1.5 rounded border border-white/40 shadow-sm leading-relaxed whitespace-pre-wrap">
                                  <span className="font-bold">Detalle de cierre:</span> {seguimientoCandidatoInfo.seguimientos[0].observacion}
                                </p>
                              )}
                              {seguimientoCandidatoInfo.causasLegacy && seguimientoCandidatoInfo.causasLegacy.length > 0 && (
                                <p className="font-mono bg-white/50 p-1.5 rounded border border-amber-200/50 shadow-sm mt-1 text-amber-800">
                                  <span className="font-bold text-amber-900">Causas (Registro Histórico):</span> {seguimientoCandidatoInfo.causasLegacy.join(', ')}
                                </p>
                              )}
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
                          {/* Timeline dot */}
                          <div className="absolute w-3 h-3 bg-[#bc955c] rounded-full -left-[7px] top-1.5 shadow"></div>
                          
                          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <span className="font-bold text-xs text-[#611232] bg-pink-50 px-2 py-0.5 rounded border border-pink-100">Registro</span>
                                <div className="flex gap-2 items-center">
                                  {(userInfo?.id === seg.cveUser || userInfo?.idRol === 1) && (
                                    <button 
                                      onClick={() => {
                                        setEditObservacionId(seg.id);
                                        setEditObservacionText(seg.observacion || '');
                                      }}
                                      className="text-slate-400 hover:text-[#bc955c] transition-colors"
                                      title="Editar observación"
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                  )}
                                  <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">{seg.fecha}</span>
                                </div>
                              </div>
                              {editObservacionId === seg.id ? (
                                <div className="mt-2 space-y-2">
                                  <textarea 
                                    className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-[#bc955c]"
                                    value={editObservacionText}
                                    onChange={(e) => setEditObservacionText(e.target.value)}
                                    rows={3}
                                  />
                                  <div className="flex justify-end gap-2">
                                    <button onClick={() => setEditObservacionId(null)} className="px-2 py-1 text-[10px] text-slate-500 hover:bg-slate-100 rounded">Cancelar</button>
                                    <button onClick={() => updateObservacion(seg.id)} className="px-2 py-1 text-[10px] bg-[#bc955c] text-white rounded hover:bg-[#a07c4c]">Guardar</button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                  {seg.observacion || <span className="italic text-slate-400">Sin detalles</span>}
                                </p>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: New Tracking Form */}
              <div className="flex flex-col h-full border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 shrink-0">
                  <h4 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-[#4a90e2]" />
                    Registrar Nuevo Seguimiento
                  </h4>
                </div>
                
                <form onSubmit={submitSeguimiento} className="flex-1 flex flex-col overflow-y-auto p-4">
                  <div className="space-y-5 flex-1">
                    {/* Option Selector */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Estatus de Seguimiento <span className="text-red-500">*</span></label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Seguimiento', 'Colocado', 'Rechazado', 'Cancelado'].map(opt => {
                          const isTerminal = seguimientoCandidatoInfo.colocado === 'S' || seguimientoCandidatoInfo.status === 4 || seguimientoCandidatoInfo.fechaRechazo || seguimientoCandidatoInfo.status === 3 || seguimientoCandidatoInfo.status === 5;
                          const disabled = isTerminal && opt !== 'Seguimiento';
                          return (
                          <label key={opt} className={`flex items-center gap-2 text-xs p-2 rounded border transition-colors ${disabled ? 'opacity-60 cursor-not-allowed bg-slate-50 border-slate-200' : (seguimientoForm.opcion === opt ? 'border-[#611232] bg-[#611232]/5 cursor-pointer' : 'border-slate-200 hover:bg-slate-50 cursor-pointer')}`}>
                            <input 
                              type="radio" 
                              name="opcion" 
                              value={opt} 
                              checked={seguimientoForm.opcion === opt}
                              onChange={() => !disabled && handleOpcionChange(opt)}
                              disabled={disabled}
                              className={`accent-[#611232] w-3.5 h-3.5 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                            />
                            <span className={`font-medium ${disabled ? 'text-slate-400' : (seguimientoForm.opcion === opt ? 'text-[#611232]' : 'text-slate-600')}`}>{opt}</span>
                          </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Basic Info */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 uppercase">Fecha <span className="text-red-500">*</span></label>
                        <input 
                          type="date"
                          required
                          value={seguimientoForm.fecha}
                          onChange={(e) => setSeguimientoForm({...seguimientoForm, fecha: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 uppercase">Vía</label>
                        <select 
                          value={seguimientoForm.viaSeguimiento}
                          onChange={(e) => setSeguimientoForm({...seguimientoForm, viaSeguimiento: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"
                        >
                          <option value="">Seleccione...</option>
                          {catViaSeguimiento.map(v => (
                            <option key={v.id} value={v.id}>{v.descripcion}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 uppercase">Contacto Empresarial</label>
                      <input 
                        type="text"
                        placeholder="Nombre de la persona contactada..."
                        value={seguimientoForm.contacto}
                        onChange={(e) => setSeguimientoForm({...seguimientoForm, contacto: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"
                      />
                    </div>

                    {/* Causes (Conditional) */}
                    {(seguimientoForm.opcion === 'Rechazado' || seguimientoForm.opcion === 'Colocado') && (
                      <div className="bg-amber-50/50 p-3 rounded-lg border border-amber-200/60 shadow-inner">
                        <h4 className="text-xs font-bold text-amber-900 uppercase mb-2 flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 text-amber-600"/> Causas de {seguimientoForm.opcion}
                        </h4>
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Categoría / Tipo</label>
                              <select 
                                value={seguimientoForm.tipoCausa}
                                onChange={handleSeguimientoTipoCausaChange}
                                className="w-full bg-white border border-amber-200 rounded p-1.5 text-xs focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                              >
                                {catClasificCausa.map(v => (
                                  <option key={v.id} value={v.id}>{v.descripcion}</option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Causa Específica</label>
                              <div className="flex gap-2">
                                <select 
                                  value={seguimientoForm.causaSeleccionada}
                                  onChange={(e) => setSeguimientoForm(prev => ({...prev, causaSeleccionada: e.target.value}))}
                                  className="w-full bg-white border border-amber-200 rounded p-1.5 text-xs focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                                >
                                  <option value="">Seleccione una causa...</option>
                                  {catCausa.map(v => (
                                    <option key={v.id} value={v.id}>{v.descripcion}</option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={handleAddCausa}
                                  className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded font-bold text-xs shrink-0 cursor-pointer shadow-sm transition-colors"
                                >
                                  Añadir
                                </button>
                              </div>
                            </div>
                          </div>

                          {seguimientoForm.causasRechazo.length > 0 && (
                            <div className="mt-2 bg-white rounded border border-amber-200 p-2">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Causas Seleccionadas:</label>
                              <ul className="flex flex-col gap-1">
                                {seguimientoForm.causasRechazo.map(cId => {
                                  const causaObj = catCausa.find(c => c.id === cId);
                                  return (
                                    <li key={cId} className="flex justify-between items-center bg-amber-50 px-2 py-1 border border-amber-100 rounded text-[11px]">
                                      <span className="font-medium text-slate-700">{causaObj?.descripcion || `Causa #${cId}`}</span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveCausa(cId)}
                                        className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer bg-white rounded shadow-sm"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 uppercase">Observaciones</label>
                      <textarea
                        value={seguimientoForm.observaciones}
                        onChange={(e) => setSeguimientoForm({...seguimientoForm, observaciones: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c] h-20 resize-none"
                        placeholder="Detalles del seguimiento..."
                      ></textarea>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-4 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSeguimientoModal(false)}
                      className="border border-slate-300 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer text-slate-600 bg-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="bg-[#611232] hover:bg-[#8a1a48] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded shadow transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Guardar
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
      {showNewCompanyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-4xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex justify-between items-center border-b border-gob-border pb-3">
              <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#bc955c]" />
                Registrar Nueva Empresa
              </h3>
              <button 
                onClick={() => setShowNewCompanyModal(false)}
                className="text-slate-400 hover:text-slate-650 text-xl font-bold cursor-pointer font-sans"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateEmpresaSubmit} className="space-y-6 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 font-medium">
                {/* Folio SIISNE */}
                <div className="flex flex-col gap-1 md:col-span-2">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Folio SIISNE</label>
                  <input
                    type="text"
                    placeholder="Ingrese Folio SIISNE"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.folioSIISNE}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, folioSIISNE: e.target.value })}
                  />
                </div>

                {/* Nombre */}
                <div className="flex flex-col gap-1 md:col-span-2">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Nombre / Razón Social</label>
                  <input
                    type="text"
                    required
                    placeholder="Ingrese Nombre de la Empresa"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.nombre}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, nombre: e.target.value })}
                  />
                </div>

                {/* RFC */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">RFC</label>
                  <input
                    type="text"
                    required
                    placeholder="Ingrese RFC"
                    maxLength={13}
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 uppercase"
                    value={newCompanyForm.rfc}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, rfc: e.target.value.toUpperCase() })}
                  />
                </div>

                {/* Password */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Password Acceso</label>
                  <input
                    type="text"
                    required
                    placeholder="Ingrese Contraseña para la Empresa"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.password}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, password: e.target.value })}
                  />
                </div>

                {/* CP */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Código Postal (C.P.)</label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="Ej. 96400"
                      className="w-full border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                      value={newCompanyForm.codigoPostal || ''}
                      onChange={e => setNewCompanyForm({ ...newCompanyForm, codigoPostal: e.target.value.replace(/\D/g, '') })}
                    />
                    {loadingNewCompanyCP && (
                      <span className="absolute right-3 top-3 text-[10px] text-slate-400 font-mono">Buscando...</span>
                    )}
                  </div>
                </div>

                {/* Colonia */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Colonia</label>
                  {newCompanyColonias.length === 0 ? (
                    <input
                      type="text"
                      placeholder="Escriba la colonia"
                      className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                      value={newCompanyForm.colonia || ''}
                      onChange={e => setNewCompanyForm({ ...newCompanyForm, colonia: e.target.value })}
                    />
                  ) : (
                    <select
                      className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white font-medium cursor-pointer"
                      value={newCompanyForm.cveLocalidad || ''}
                      onChange={e => {
                        const selId = Number(e.target.value);
                        const name = newCompanyColonias.find(c => c.id === selId)?.nombre || '';
                        setNewCompanyForm({ ...newCompanyForm, cveLocalidad: selId, colonia: name });
                      }}
                    >
                      {newCompanyColonias.map((col) => (
                        <option key={col.id} value={col.id}>{col.nombre}</option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Estado */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Estado</label>
                  <input
                    type="text"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-[#f5f5f7] cursor-not-allowed"
                    value={newCompanyForm.estado || ''}
                    disabled
                  />
                </div>

                {/* Municipio */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Municipio / Alcaldía</label>
                  <input
                    type="text"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-[#f5f5f7] cursor-not-allowed"
                    value={newCompanyForm.municipio || ''}
                    disabled
                  />
                </div>

                {/* Dirección */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Calle / Dirección</label>
                  <input
                    type="text"
                    placeholder="Calle, Avenida..."
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.direccion || ''}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, direccion: e.target.value })}
                  />
                </div>

                {/* No. Exterior */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">No. Exterior</label>
                  <input
                    type="text"
                    placeholder="No. Exterior"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.numExterior || ''}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, numExterior: e.target.value })}
                  />
                </div>

                {/* Teléfono */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono</label>
                  <input
                    type="text"
                    required
                    placeholder="10 dígitos"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.telefono}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, telefono: e.target.value })}
                  />
                </div>

                {/* Email */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Email</label>
                  <input
                    type="email"
                    required
                    placeholder="correo@empresa.com"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.email}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, email: e.target.value })}
                  />
                </div>

                {/* Actividad Econo. */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Actividad Econo.</label>
                  <select
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                    value={newCompanyForm.cveActividad}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, cveActividad: Number(e.target.value) })}
                  >
                    <option value={1}>Agricultura, Ganadería, Silvicultura, Caza y Pesca</option>
                    <option value={2}>Industrias Extractivas</option>
                    <option value={3}>Industrias de Transformación</option>
                    <option value={4}>Construcción</option>
                    <option value={5}>Electricidad, Gas y Agua</option>
                    <option value={6}>Comercio</option>
                    <option value={7}>Transportes, Comunicaciones y Servicios</option>
                  </select>
                </div>

                {/* No Trabajadores */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">No Trabajadores</label>
                  <select
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                    value={newCompanyForm.cveNoTrab}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, cveNoTrab: Number(e.target.value) })}
                  >
                    <option value={1}>1 a 10 trabajadores</option>
                    <option value={2}>11 a 50 trabajadores</option>
                    <option value={3}>51 a 250 trabajadores</option>
                    <option value={4}>Más de 250 trabajadores</option>
                  </select>
                </div>

                {/* Solicita Servicio & Puesto */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Solicita Servicio (Nombre)</label>
                  <input
                    type="text"
                    placeholder="Nombre del Solicitante"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.psServicio}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, psServicio: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto (Solicita)</label>
                  <input
                    type="text"
                    placeholder="Puesto del Solicitante"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.puestoPSS}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, puestoPSS: e.target.value })}
                  />
                </div>

                {/* Entrevista & Puesto */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Entrevista (Nombre)</label>
                  <input
                    type="text"
                    placeholder="Nombre del Entrevistador"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.entrevistador}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, entrevistador: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto (Entrevista)</label>
                  <input
                    type="text"
                    placeholder="Puesto del Entrevistador"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.puestoEntr}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, puestoEntr: e.target.value })}
                  />
                </div>

                {/* Hrio. Entrevista & Días Entrevista */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Hrio. Entrevista</label>
                  <input
                    type="text"
                    placeholder="Ej. 09:00 a 14:00"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.horarioEntr}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, horarioEntr: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Días Entrevista</label>
                  <input
                    type="text"
                    placeholder="Ej. Lunes a Viernes"
                    className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    value={newCompanyForm.diaEntr}
                    onChange={e => setNewCompanyForm({ ...newCompanyForm, diaEntr: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gob-border mt-4">
                <button
                  type="button"
                  onClick={() => setShowNewCompanyModal(false)}
                  className="border border-gob-border hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer text-slate-655 bg-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[#6f1827] hover:bg-[#53111d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm"
                >
                  Guardar Empresa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SOLICITUDES DE EMPLEO BUSCADOR */}
      {showSolicitudModal && proxyBuscador && (
        <BuscadorSolicitudModal
          isOpen={showSolicitudModal}
          onClose={() => setShowSolicitudModal(false)}
          token={token}
          seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante}
          seekerName={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`}
          onSolicitudUpdated={refreshSeekerSolicitudes}
        />
      )}
      {/* MODAL GENERAR CV DE BOLSA DE TRABAJO (IMPRESIÓN / VISTA PREVIA) */}
      {showGenerarCvModal && proxyBuscador && (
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
                    Formato oficial de expediente laboral para el candidato {proxyBuscador.nombre} {proxyBuscador.paterno}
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
                    Plantilla Clasica (Guinda)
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
                          <title>Curriculum Vitae - ${proxyBuscador?.nombre || ''} ${proxyBuscador?.paterno || ''}</title>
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
                  const puestoSolicitado = cvActiveSolicitud?.puestoSol || editBuscadorForm.puestoSolicitado || proxyBuscador.ocupacionPrincipal?.descripcion || editBuscadorForm.habilidades || 'Puesto de Interés no especificado';

                  const escolaridadNombre = editBuscadorForm.escolaridad?.descripcion || proxyBuscador.escolaridad?.descripcion || cvActiveSolicitud?.escolaridad?.descripcion || 'No especificada';

                  const cpVal = editBuscadorForm.cp || proxyBuscador.cp || '';
                  const coloniaNombre = editBuscadorForm.colonia?.nombre || proxyBuscador.colonia?.nombre || editBuscadorForm.direccion || proxyBuscador.direccion || '';
                  const municipioNombre = editBuscadorForm.municipio?.nombre || proxyBuscador.municipio?.nombre || editBuscadorForm.municipioName || '';
                  const estadoNombre = editBuscadorForm.estado?.nombre || proxyBuscador.estado?.nombre || '';

                  const uParts: string[] = [];
                  if (coloniaNombre) uParts.push(coloniaNombre);
                  if (cpVal) uParts.push(`C.P. ${cpVal}`);
                  if (municipioNombre) uParts.push(municipioNombre);
                  if (estadoNombre) uParts.push(estadoNombre);
                  const ubicacionCompleta = uParts.length > 0 ? uParts.join(', ') : 'Chiapas, México';

                  const targetEscId = editBuscadorForm.cveEscuela || proxyBuscador.cveEscuela;
                  const escMatch = cvCatEscuelas.find((e: any) => Number(e.cveEscuela ?? e.id) === Number(targetEscId));
                  const escuelaNombre = escMatch?.nombre || escMatch?.descripcion || editBuscadorForm.escuela?.descripcion || proxyBuscador.escuela?.descripcion || (targetEscId ? 'Clave de Escuela: ' + targetEscId : 'No registrada');

                  const targetCarId = editBuscadorForm.cveCarreras || proxyBuscador.cveCarreras;
                  const carMatch = cvCatCarreras.find((c: any) => Number(c.cveCarrera ?? c.id) === Number(targetCarId));
                  const carreraNombre = carMatch?.nombre || carMatch?.descripcion || editBuscadorForm.carrera?.descripcion || proxyBuscador.carrera?.descripcion || (targetCarId ? 'Clave de Carrera: ' + targetCarId : 'No registrada');

                  const salarioDeseado = cvActiveSolicitud?.salario ?? editBuscadorForm.ingresomensual ?? proxyBuscador.ingresomensual ?? 0;
                  const habsText = cvActiveSolicitud?.conocimientoyHabilidades || editBuscadorForm.habilidades || proxyBuscador.habilidades || 'Conocimientos generales acordes al perfil profesional.';

                  return (
                    <>
                      {/* ENCABEZADO ESTILO 1: CLÁSICO GUINDA GOB */}
                      {cvStyleTemplate === 'classic' && (
                        <div className="border-b-4 border-[#611232] pb-6 mb-6">
                          <div className="flex justify-between items-start">
                            <div>
                              <h1 className="text-3xl font-extrabold text-[#611232] uppercase tracking-wide">
                                {editBuscadorForm.nombre || proxyBuscador.nombre} {editBuscadorForm.paterno || proxyBuscador.paterno} {editBuscadorForm.materno || proxyBuscador.materno}
                              </h1>
                              <h2 className="text-sm font-bold text-[#bc955c] uppercase tracking-widest mt-1">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </h2>
                            </div>
                            <div className="text-right text-[11px] font-mono text-slate-500">
                              <div className="font-bold text-[#611232]">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
                              <div>Folio SIVILAB: {editBuscadorForm.folio || proxyBuscador.cveSolicitante || 'SIV-2026'}</div>
                              <div>CURP: {editBuscadorForm.curp || proxyBuscador.curp || '—'}</div>
                            </div>
                          </div>

                          {/* Barra de Datos Rápidos de Contacto */}
                          <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-slate-700 font-medium">
                            <div><strong className="text-slate-900 block text-[10px] uppercase font-bold text-slate-500">Teléfono:</strong> {editBuscadorForm.telefono || proxyBuscador.telefono || 'No registrado'}</div>
                            <div><strong className="text-slate-900 block text-[10px] uppercase font-bold text-slate-500">Correo Electrónico:</strong> {editBuscadorForm.email || proxyBuscador.email || 'No registrado'}</div>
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
                                {editBuscadorForm.nombre || proxyBuscador.nombre} {editBuscadorForm.paterno || proxyBuscador.paterno} {editBuscadorForm.materno || proxyBuscador.materno}
                              </h1>
                              <p className="text-emerald-200 font-bold text-sm uppercase tracking-widest mt-0.5">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-xs p-3 rounded text-right text-xs font-mono border border-white/20">
                              <div className="font-bold text-emerald-100">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
                              <div className="text-[11px] opacity-90">CURP: {editBuscadorForm.curp || proxyBuscador.curp || '—'}</div>
                            </div>
                          </div>
                          <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-emerald-50">
                            <div>📍 {ubicacionCompleta}</div>
                            <div>📞 {editBuscadorForm.telefono || proxyBuscador.telefono || 'Sin Teléfono'}</div>
                            <div>✉️ {editBuscadorForm.email || proxyBuscador.email || 'Sin Correo'}</div>
                            <div>🎓 {escolaridadNombre}</div>
                          </div>
                        </div>
                      )}

                      {/* SECCIÓN: SEMBLANZA Y RESUMEN CURRICULAR */}
                      {editBuscadorForm.otrosestudios && (
                        <div className="mb-6">
                          <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b-2 border-[#611232]/20 pb-1 mb-2">
                            Semblanza Profesional / Resumen Curricular
                          </h3>
                          <div 
                            className="text-xs text-slate-700 leading-relaxed font-sans prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: editBuscadorForm.otrosestudios }}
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
                              <span className="font-semibold text-slate-700">{(cvActiveSolicitud?.viajar === 1 || editBuscadorForm.solViajar === 1) ? 'SÍ' : 'NO'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="font-bold text-slate-900">Disponibilidad para Radicar Fuera:</span>
                              <span className="font-semibold text-slate-700">{(cvActiveSolicitud?.radicar === 1 || editBuscadorForm.solRadicar === 1) ? 'SÍ' : 'NO'}</span>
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
                          Documento generado a través de la Plataforma Digital SIVILAB | Folio de Expediente #{editBuscadorForm.folio || proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || editBuscadorForm.id}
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
      {/* Modal para Cancelar Vacante / Oferta de Empleo en Consejero View */}
      {cancelingVacante && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-lg w-full flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-[#6f1827] text-white p-4 flex justify-between items-center border-b border-[#bc955c]/30">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#bc955c]" />
                  Cancelar Oferta de Empleo
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Especifique la fecha, usuario y motivo de cancelación
                </p>
              </div>
              <button 
                onClick={() => setCancelingVacante(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-semibold">
              <div className="bg-amber-50 border border-amber-200 rounded p-3 text-amber-800 text-xs">
                <p className="font-bold">⚠️ Atención:</p>
                <p className="mt-1">
                  Está por cambiar el estatus de la vacante <span className="font-extrabold font-mono">"{cancelingVacante.puestoOfrecido}"</span> (No. {cancelingVacante.noVacante}) a <span className="font-bold text-rose-700">CANCELADA</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Fecha de Cancelación</label>
                  <input
                    type="date"
                    className="border border-gob-border p-2.5 rounded text-slate-800 font-mono font-medium focus:outline-none focus:border-[#4a90e2]"
                    value={cancelForm.fechaCancelacion}
                    onChange={e => setCancelForm({ ...cancelForm, fechaCancelacion: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Usuario que Cancela</label>
                  <input
                    type="text"
                    className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                    placeholder="Nombre del usuario"
                    value={cancelForm.usuarioCancelacion}
                    onChange={e => setCancelForm({ ...cancelForm, usuarioCancelacion: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[9px] font-bold">Motivo Principal de Cancelación</label>
                <select
                  className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                  value={cancelForm.motivoPreset}
                  onChange={e => setCancelForm({ ...cancelForm, motivoPreset: e.target.value })}
                >
                  <option value="Plaza cubierta por otros medios">Plaza cubierta por otros medios</option>
                  <option value="Cubierta con candidato SNE / SIVILAB">Cubierta con candidato SNE / SIVILAB</option>
                  <option value="Cancelada por decisión de la empresa">Cancelada por decisión de la empresa</option>
                  <option value="Presupuesto no disponible / Congelado">Presupuesto no disponible / Congelado</option>
                  <option value="Cambio de perfil o requerimientos del puesto">Cambio de perfil o requerimientos del puesto</option>
                  <option value="Oferta duplicada o con errores">Oferta duplicada o con errores</option>
                  <option value="Otro motivo">Otro motivo</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[9px] font-bold">Aclaraciones o Detalle del Motivo</label>
                <textarea
                  rows={3}
                  placeholder="Escriba aquí observaciones adicionales sobre por qué se canceló esta oferta..."
                  className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                  value={cancelForm.motivoDetalle}
                  onChange={e => setCancelForm({ ...cancelForm, motivoDetalle: e.target.value })}
                />
              </div>
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end gap-3 border-t border-gob-border">
              <button 
                onClick={() => setCancelingVacante(null)}
                className="border border-gob-border hover:bg-slate-100 font-bold text-xs uppercase px-4 py-2 rounded transition-all cursor-pointer text-slate-600 bg-white"
              >
                Regresar
              </button>
              <button 
                onClick={handleConfirmCancelationSubmit}
                className="bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs uppercase px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                🚫 Confirmar Cancelación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Ver Detalle de Cancelación en Consejero View */}
      {viewingCancelDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-md w-full flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-rose-900 text-white p-4 flex justify-between items-center border-b border-rose-700">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Info className="w-5 h-5 text-rose-300" />
                  Detalle de Cancelación de Oferta
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Información registrada sobre la baja de la vacante
                </p>
              </div>
              <button 
                onClick={() => setViewingCancelDetails(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Puesto de la Oferta</span>
                <span className="text-sm font-extrabold text-slate-800">{viewingCancelDetails.puestoOfrecido}</span>
                <span className="text-xs text-slate-500 font-mono block">No. Vacante: {viewingCancelDetails.noVacante}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[9px] uppercase text-slate-400 font-bold block">Fecha de Cancelación</span>
                  <span className="text-xs font-bold text-rose-800 font-mono">
                    {viewingCancelDetails.fechaCancelacion || 'No registrada'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase text-slate-400 font-bold block">Usuario que Canceló</span>
                  <span className="text-xs font-bold text-slate-700">
                    {viewingCancelDetails.usuarioCancelacion || 'No especificado'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Motivo de Cancelación</span>
                <div className="bg-rose-50 border border-rose-200 rounded p-3 mt-1 text-slate-800 font-medium text-xs leading-relaxed whitespace-pre-wrap">
                  {viewingCancelDetails.motivoCancelacion || 'Sin motivo registrado.'}
                </div>
              </div>
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end border-t border-gob-border">
              <button 
                onClick={() => setViewingCancelDetails(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs uppercase px-5 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Match Vacantes (Recomendaciones para el Buscador) */}
      {matchingBuscadorModal && proxyBuscador && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-emerald-700 text-white p-5 flex justify-between items-center shrink-0">
              <div className="flex flex-col">
                <h3 className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-5 h-5 text-emerald-200" />
                  Match Vacantes Recomendadas
                </h3>
                <p className="text-xs text-white/80 font-medium mt-1">
                  Candidato: <span className="font-bold text-white uppercase">{proxyBuscador.nombre} {proxyBuscador.paterno}</span> (Folio: {proxyBuscador.id})
                </p>
              </div>
              <button 
                onClick={() => setMatchingBuscadorModal(false)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors p-2"
                title="Cerrar ventana"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              {proxyBuscadorJobs && proxyBuscadorJobs.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {proxyBuscadorJobs.map((rec: any, idx: number) => {
                    const vacante = rec.vacante;
                    const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                    const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';

                    return (
                      <div key={vacante?.id || idx} className="bg-white p-4 rounded-lg border border-gob-border hover:border-emerald-500 hover:shadow-md transition-all flex flex-col sm:flex-row gap-4 relative group items-center">
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="text-sm font-bold text-slate-800 uppercase truncate" title={vacante?.puestoOfrecido}>{vacante?.puestoOfrecido}</h4>
                              <p className="text-xs text-slate-500 font-bold mt-0.5">{vacante?.empresa?.nombre}</p>
                            </div>
                            <span className={`px-2.5 py-1 text-[11px] font-extrabold font-mono rounded border shadow-sm shrink-0 ml-3 ${matchBg}`}>
                              ⚡ {scoreTotal}% MATCH
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-4 text-xs mt-3">
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <span className="font-medium text-slate-400">Sueldo:</span>
                              <span className="font-bold font-mono text-emerald-700">{formatSalaryMXN(vacante?.salario)}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <span className="font-medium text-slate-400">Municipio:</span>
                              <span className="font-bold">{vacante?.municipio?.nombre}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <span className="font-medium text-slate-400">Escolaridad:</span>
                              <span className="font-bold max-w-[120px] truncate" title={vacante?.escolaridad?.descripcion}>
                                {vacante?.escolaridad?.descripcion}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto mt-4 sm:mt-0">
                          <button
                            onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] uppercase tracking-wider py-2 px-4 rounded transition-all cursor-pointer border border-indigo-200 inline-flex justify-center items-center gap-1"
                            title="Ver desglose completo de compatibilidad"
                          >
                            <Info className="w-3.5 h-3.5" />
                            Desglose
                          </button>
                          
                          <button
                            onClick={() => {
                              api.canalizarManual(token, proxyBuscador.id, vacante?.id).then((res) => { if (res.envioId) setPrintEnvioId(res.envioId);
                                toast.success(`Canalización registrada para: ${vacante?.puestoOfrecido}`);
                              }).catch((err) => toast.error(err.message || 'Ocurrió un error al canalizar al buscador.'));
                            }}
                            className="bg-[#6f1827] hover:bg-[#53111d] text-white font-bold text-[10px] uppercase tracking-wider py-2 px-4 rounded transition-all cursor-pointer shadow-sm inline-flex justify-center items-center gap-1"
                            title="Canalizar / Vincular directamente a esta vacante"
                          >
                            Canalizar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-center px-4 bg-white rounded-lg border border-dashed border-slate-300">
                  <AlertCircle className="w-10 h-10 text-slate-300 mb-3" />
                  <p className="text-slate-500 font-medium text-sm">Sin recomendaciones disponibles para este candidato.</p>
                  <p className="text-slate-400 text-xs mt-1">Verifica que tenga registrado un puesto de interés, ocupación y escolaridad.</p>
                </div>
              )}
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-between items-center border-t border-gob-border shrink-0">
              <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">
                Mostrando {proxyBuscadorJobs?.length || 0} resultados del SNE Match Engine
              </span>
              <button 
                onClick={() => setMatchingBuscadorModal(false)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-[11px] uppercase tracking-wider px-6 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Match Candidatos (Recomendaciones del Motor SNE) */}
      {matchingVacancyModal && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-[#13322b] text-white p-5 flex justify-between items-center shrink-0">
              <div className="flex flex-col">
                <h3 className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-5 h-5 text-emerald-400" />
                  Candidatos Compatibles (Match Engine)
                </h3>
                <p className="text-xs text-white/80 font-medium mt-1">
                  Recomendaciones para: <span className="font-bold text-white uppercase">{matchingVacancyModal.puestoOfrecido}</span> (Vacante: {matchingVacancyModal.noVacante})
                </p>
              </div>
              <button 
                onClick={() => setMatchingVacancyModal(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors p-2"
                title="Cerrar ventana"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              {isLoadingMatchingCandidates ? (
                <div className="flex flex-col items-center justify-center h-48 space-y-4">
                  <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                  <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Ejecutando motor de emparejamiento...</p>
                </div>
              ) : matchingCandidatesList && matchingCandidatesList.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {matchingCandidatesList.map((matchInfo, idx) => {
                    const seeker = matchInfo.buscador;
                    const scoreTotal = matchInfo.match?.scoreTotal ?? matchInfo.score ?? 0;
                    const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';

                    return (
                      <div key={seeker.id || seeker.cveSolicitante || idx} className="bg-white p-4 rounded-lg border border-gob-border hover:border-emerald-500 hover:shadow-md transition-all flex flex-col relative group">
                        
                        <div className="flex justify-between items-start mb-3 border-b border-slate-100 pb-3">
                          <div>
                            <h4 className="text-sm font-bold text-slate-800 uppercase">{seeker.nombre} {seeker.paterno} {seeker.materno}</h4>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5">{seeker.curp}</p>
                          </div>
                          <span className={`px-2.5 py-1 text-[11px] font-extrabold font-mono rounded border shadow-sm ${matchBg}`}>
                            ⚡ {scoreTotal}% MATCH
                          </span>
                        </div>

                        <div className="space-y-2 mb-4 flex-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-medium">Ocupación:</span>
                            <span className="font-bold text-slate-700 max-w-[180px] truncate" title={seeker.ocupacionPrincipal?.descripcion}>
                              {seeker.ocupacionPrincipal?.descripcion || 'No especificada'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-medium">Escolaridad:</span>
                            <span className="font-bold text-slate-700 max-w-[180px] truncate" title={seeker.escolaridad?.descripcion}>
                              {seeker.escolaridad?.descripcion || 'No especificada'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-medium">Municipio:</span>
                            <span className="font-bold text-slate-700">
                              {seeker.municipio?.nombre || 'Desconocido'}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-auto pt-3 border-t border-slate-100">
                          <button
                            onClick={() => setViewingMatchDetails({ ...matchInfo, vacante: matchingVacancyModal })}
                            className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] uppercase tracking-wider py-2 rounded transition-all cursor-pointer border border-indigo-200 inline-flex justify-center items-center gap-1"
                            title="Ver desglose completo de compatibilidad"
                          >
                            <Info className="w-3.5 h-3.5" />
                            Ver Desglose
                          </button>
                          
                          <button
                            onClick={() => handleVincularCandidateToVacante(seeker.id || seeker.cveSolicitante)}
                            disabled={linkingCandidateId === (seeker.id || seeker.cveSolicitante)}
                            className={`flex-1 font-bold text-[10px] uppercase tracking-wider py-2 rounded transition-all cursor-pointer border shadow-sm inline-flex justify-center items-center gap-1
                              ${linkingCandidateId === (seeker.id || seeker.cveSolicitante) 
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' 
                                : 'bg-[#175247] hover:bg-[#0f3830] text-white border-emerald-800'}`}
                            title="Canalizar / Vincular directamente al candidato a esta vacante"
                          >
                            {linkingCandidateId === (seeker.id || seeker.cveSolicitante) ? (
                              <span className="flex items-center gap-1"><span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> Vinculando...</span>
                            ) : (
                              <><CheckCircle className="w-3.5 h-3.5 text-emerald-300" /> Vincular Candidato</>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-center px-4 bg-white rounded-lg border border-dashed border-slate-300">
                  <AlertCircle className="w-10 h-10 text-slate-300 mb-3" />
                  <p className="text-slate-500 font-medium text-sm">No se encontraron candidatos con perfiles compatibles.</p>
                  <p className="text-slate-400 text-xs mt-1">El motor requiere similitud en ocupación, habilidades o escolaridad.</p>
                </div>
              )}
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-between items-center border-t border-gob-border shrink-0">
              <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">
                Mostrando {matchingCandidatesList.length} resultados del SNE Match Engine
              </span>
              <button 
                onClick={() => setMatchingVacancyModal(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-[11px] uppercase tracking-wider px-6 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Desglose Match Score - Consejero */}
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
                  Candidato: {viewingMatchDetails.buscador?.nombre} {viewingMatchDetails.buscador?.paterno}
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
      {showNewVacancyModal && <VacanteFormModal isReadOnly={isVacancyReadOnly} />}
      
      {showInscribirEventoModal && proxyBuscador && (
        <InscribirEventoModal
          token={token || ''}
          buscadorId={proxyBuscador.id}
          hasActiveSession={!!currentSession && currentSession.buscadorId === proxyBuscador.id}
          onClose={() => setShowInscribirEventoModal(false)}
        />
      )}

      {printEnvioId && (
        <TalonControlModal 
          envioId={printEnvioId} 
          onClose={() => setPrintEnvioId(null)} 
        />
      )}
      {showCitaExpedienteModal && selectedCitaExpediente && (
        <CitaExpedienteModal
          cita={selectedCitaExpediente}
          onClose={() => {
            setShowCitaExpedienteModal(false);
            setSelectedCitaExpediente(null);
          }}
          onUpdateCita={updateCita}
          onUpdateObservacion={updateObservacion}
        />
      )}
    </div>
  );
}
