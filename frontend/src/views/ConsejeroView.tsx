import React, { useState, useEffect, useRef, Fragment } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { api } from '../services/api';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import { useAppContext } from '../context/AppContext';
import { User, LogOut, CheckCircle2, ChevronRight, ChevronDown, ChevronUp, LayoutGrid, List, XCircle, Search, Building, Building2, Briefcase, Plus, Users, FileText, Settings, Key, AlertCircle, Info, Clock, CheckCircle, Trash2, Printer, Zap, PanelLeftClose, PanelLeftOpen, Calendar, Edit2, CalendarPlus, FolderOpen, Activity, BarChart2, GraduationCap, MapPin, Mail, Phone, PhoneCall, Award, Sparkles, ArrowLeft, Shield, ShieldCheck, Star, Share2, EyeOff, MoreHorizontal, MoreVertical, DollarSign, RefreshCw, Eye, CalendarCheck, UserX, FileCheck, X, Bell, Send, AlertTriangle, Check, MessageSquare, RotateCcw, Loader2, Filter, Copy, MessageCircle, CheckSquare, Square, QrCode } from 'lucide-react';
import { InclusiveJobTitleInput } from '../components/InclusiveJobTitleInput';
import { BuscadorProfileForm } from '../components/BuscadorProfileForm';
import { BuscadorSolicitudModal } from '../components/BuscadorSolicitudModal';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { TalonControlModal } from '../components/TalonControlModal';
import InscribirEventoModal from '../components/InscribirEventoModal';
import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';
import RegistrarLlamadaExpedienteModal from '../components/RegistrarLlamadaExpedienteModal';
import InhabilitarExpedienteModal from '../components/InhabilitarExpedienteModal';
import AperturaExpedienteModal from '../components/AperturaExpedienteModal';
import { SeguimientoCandidato } from '../components/SeguimientoCandidato';
import { PsicometriaManager } from '../components/PsicometriaManager';
import { BuscadorSearchSelector } from '../components/BuscadorSearchSelector';
import { NuevoBuscadorModal } from '../components/NuevoBuscadorModal';
import { EmpresaSearchSelector } from '../components/EmpresaSearchSelector';
import { EmpresaModal } from '../components/EmpresaModal';
import { ConsejeroDashboard } from '../components/ConsejeroDashboard';
import CitaExpedienteModal from '../components/CitaExpedienteModal';
import { CallCenterProspectosTab } from '../components/CallCenterProspectosTab';
import { FormatoAtencionModal, type FormatoAtencionData } from '../components/FormatoAtencionModal';
import { ChatInternoConsejeros } from '../components/ChatInternoConsejeros';
import { CarteraCompartidaModal } from '../components/CarteraCompartidaModal';
import { QrOfertaModal } from '../components/QrOfertaModal';
import { WhatsAppPlantillasModal } from '../components/WhatsAppPlantillasModal';
import { DistintivoEmpresaModal } from '../components/DistintivoEmpresaModal';
import { MatchInstantaneoPanel } from '../components/MatchInstantaneoPanel';
import { SolicitudesEmpresaModal } from '../components/SolicitudesEmpresaModal';
import { OfertaCertificacionMenu, EmpresaCertificacionMenu } from '../components/OfertaCertificacionMenu';
import { OfertasVigentesTab } from '../components/OfertasVigentesTab';


import { parseVacancyToForm, isOfertaVerificadaBuet, isOfertaCertificada, isCandidatoVerificadoBuet, getCanalizacionBuetError, LICENCIAS_MANEJO_MEXICO } from '../utils/vacancyUtils';

import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const vacancyMarkerIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const candidateMarkerIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, 13, { duration: 0.8, easeLinearity: 0.25 });
      map.invalidateSize();
      const t1 = setTimeout(() => map.invalidateSize(), 200);
      const t2 = setTimeout(() => map.invalidateSize(), 600);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [center[0], center[1], map]);
  return null;
}

function MapQuickActions({ vacantePos, candidatePos }: { vacantePos: [number, number]; candidatePos?: [number, number] | null }) {
  const map = useMap();
  return (
    <div className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 pointer-events-auto">
      <button 
        type="button"
        onClick={() => map.flyTo(vacantePos, 14, { duration: 0.6 })}
        className="bg-white/95 hover:bg-white text-slate-700 hover:text-red-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-md border border-slate-200 flex items-center gap-1 transition-all"
        title="Centrar mapa en la oferta de trabajo"
      >
        🏢 Ver Vacante
      </button>
      {candidatePos && (
        <>
          <button 
            type="button"
            onClick={() => map.flyTo(candidatePos, 14, { duration: 0.6 })}
            className="bg-white/95 hover:bg-white text-slate-700 hover:text-blue-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-md border border-slate-200 flex items-center gap-1 transition-all"
            title="Centrar mapa en el candidato"
          >
            👤 Ver Candidato
          </button>
          <button 
            type="button"
            onClick={() => map.fitBounds([vacantePos, candidatePos], { padding: [50, 50], maxZoom: 14 })}
            className="bg-[#003B5C] hover:bg-[#00283f] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-md flex items-center gap-1 transition-all"
            title="Ajustar zoom para ver ambos puntos y la distancia entre ellos"
          >
            🗺️ Ver Ambos
          </button>
        </>
      )}
    </div>
  );
}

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

export interface CarteraCompartidaHistorialItem {
  id: string;
  vacanteId: number;
  noVacante: string;
  puestoOfrecido: string;
  empresaNombre: string;
  salario?: number;
  municipio?: string;
  fecha: string;
  hora: string;
  timestamp: number;
  consejeroNombre?: string;
  vacante: any;
  candidatos: any[];
}

const cleanTextSnippet = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const renderObservacionHtml = (htmlContent: string) => {
  if (!htmlContent) return null;
  const clean = htmlContent.replace(/&nbsp;/g, ' ');
  return (
    <div 
      className="quill-content [&_p]:mb-1 [&_p:last-child]:mb-0 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:pl-4 [&_ol]:list-decimal leading-relaxed break-words overflow-wrap-anywhere not-italic font-normal"
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(clean) }}
    />
  );
};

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
    refreshAppointments,
    citasFilterOffice,
    setCitasFilterOffice,
    citasFilterConsejero,
    setCitasFilterConsejero,
    citasFilterSoloCanalizadas,
    setCitasFilterSoloCanalizadas,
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
    setProxyBuscador,
    proxyBuscadorJobs,
    setProxyBuscadorJobs,
    proxyBuscadorApplications,
    proxyBuscadorAppointments,
    proxyEmpresa,
    proxyEmpresaVacancies,
    proxyEmpresaApplicants,
    setProxyEmpresaApplicants,
    handleSearchBuscadores,
    handleSearchEmpresas,
    handleSelectProxyBuscador,
    handleSelectProxyEmpresa,
    isLoadingProxyEmpresa,
    isLoadingProxyBuscador,
    handleNavigateToManageBuscador,
    handleCreateCitaSubmit,
    isCreatingCita,
    handleStartAttention,
    handleFinalizeAttention,
    citaForm,
    setCitaForm,
    setShowNewCitaModal,
    seguimientoVinculados,
    setSeguimientoVinculados,
    seguimientoSinVinculacion,
    setSeguimientoSinVinculacion,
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
    handleReactivarVacante,
    palette
  } = useAppContext();

  const isJade = palette === 'jade';

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1) return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  const [consejerosListFilter, setConsejerosListFilter] = useState<any[]>([]);

  useEffect(() => {
    if (token && (userInfo?.idRol === 1 || hasPermission('VER_FILTROS_OFICINA_CONSEJERO') || hasPermission('VER_FILTRO_CANALIZADAS'))) {
      api.getConsejerosEmpleo(token, citasFilterOffice > 0 ? citasFilterOffice : undefined)
        .then(data => setConsejerosListFilter(Array.isArray(data) ? data.filter(Boolean) : []))
        .catch(() => setConsejerosListFilter([]));
    }
  }, [token, citasFilterOffice, userInfo]);

  const handleQuickFilter = (type: 'today' | 'week' | 'month' | 'all') => {
    if (type === 'today') {
      const today = new Date().toISOString().split('T')[0];
      setCitasFilterDateStart(today);
      setCitasFilterDateEnd(today);
    } else if (type === 'week') {
      const now = new Date();
      const day = now.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      setCitasFilterDateStart(monday.toISOString().split('T')[0]);
      setCitasFilterDateEnd(sunday.toISOString().split('T')[0]);
    } else if (type === 'month') {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const fYear = firstDay.getFullYear();
      const fMonth = String(firstDay.getMonth() + 1).padStart(2, '0');
      const fDay = String(firstDay.getDate()).padStart(2, '0');
      const lYear = lastDay.getFullYear();
      const lMonth = String(lastDay.getMonth() + 1).padStart(2, '0');
      const lDay = String(lastDay.getDate()).padStart(2, '0');
      setCitasFilterDateStart(`${fYear}-${fMonth}-${fDay}`);
      setCitasFilterDateEnd(`${lYear}-${lMonth}-${lDay}`);
    } else if (type === 'all') {
      setCitasFilterDateStart('');
      setCitasFilterDateEnd('');
    }
  };

  const todayDateStr = new Date().toISOString().split('T')[0];
  const isCitasTodayActive = citasFilterDateStart === todayDateStr && citasFilterDateEnd === todayDateStr;
  const isCitasAllActive = !citasFilterDateStart && !citasFilterDateEnd;

  const [showNewCompanyModal, setShowNewCompanyModal] = useState(false);
  const [showInscribirEventoModal, setShowInscribirEventoModal] = useState(false);
  const [proxyCompanyForm, setProxyCompanyForm] = useState<any>(null);
  const [proxyCompanySuccess, setProxyCompanySuccess] = useState(false);
  const [selectedVacancyForCandidates, setSelectedVacancyForCandidates] = useState<number | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedVacancyForQr, setSelectedVacancyForQr] = useState<any>(null);
  const [openCertMenuKey, setOpenCertMenuKey] = useState<string | null>(null);
  const [certifyingVacancyId, setCertifyingVacancyId] = useState<number | null>(null);
  const [certifyingEmpresaId, setCertifyingEmpresaId] = useState<number | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-cert-menu="true"]')) {
        setOpenCertMenuKey(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [selectedEmpresaForQr, setSelectedEmpresaForQr] = useState<any>(null);
  const [showWhatsAppPanel, setShowWhatsAppPanel] = useState(false);
  const [whatsappTemplate, setWhatsappTemplate] = useState<any>(null);
  const [showDistintivoModal, setShowDistintivoModal] = useState(false);
  const [selectedEmpresaForDistintivo, setSelectedEmpresaForDistintivo] = useState<any>(null);
  const [showSolicitudesEmpresaModal, setShowSolicitudesEmpresaModal] = useState(false);
  const [inlineSearchEmpresaModal, setInlineSearchEmpresaModal] = useState<{ open: boolean; empresa: any | null }>({ open: false, empresa: null });
  const [nuevasSolicitudesEmpresaCount, setNuevasSolicitudesEmpresaCount] = useState(0);
  const [matchInstantaneoData, setMatchInstantaneoData] = useState<{ total: number; vacante: any } | null>(null);
  const matchPanelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleVacanteGuardada = async (e: Event) => {
      const vacanteGuardada = (e as CustomEvent<any>)?.detail;
      if (!vacanteGuardada) return;
      try {
        const res = await api.getCandidatosCompatibles({
          cveMunicipio: vacanteGuardada.cveMunicipio,
          cveEscolaridad: vacanteGuardada.cveEscolaridad,
          puestoKeyword: vacanteGuardada.puestoOfrecido
        });
        const total = Number(res?.totalCompatibles ?? 0);
        setMatchInstantaneoData({ total, vacante: vacanteGuardada });
        if (matchPanelTimerRef.current) {
          clearTimeout(matchPanelTimerRef.current);
        }
        matchPanelTimerRef.current = setTimeout(() => {
          setMatchInstantaneoData(null);
        }, 8000);
      } catch (err) {
        console.warn('Error consultando candidatos compatibles:', err);
      }
    };

    window.addEventListener('sivilab:vacante-guardada', handleVacanteGuardada);
    return () => {
      window.removeEventListener('sivilab:vacante-guardada', handleVacanteGuardada);
      if (matchPanelTimerRef.current) {
        clearTimeout(matchPanelTimerRef.current);
      }
    };
  }, []);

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
  const [vacancyMatchSearchQuery, setVacancyMatchSearchQuery] = useState('');
  const [isSearchingMatchVacancies, setIsSearchingMatchVacancies] = useState(false);
  const [initialMatchJobsBackup, setInitialMatchJobsBackup] = useState<any[] | null>(null);
  const [matchSearchResultsFeedback, setMatchSearchResultsFeedback] = useState<{ count: number; query: string } | null>(null);
  const [isVacancyReadOnly, setIsVacancyReadOnly] = useState(false);

  // Estados y funciones para Guardar Favoritos y Compartir Ofertas
  const [favoriteJobIds, setFavoriteJobIds] = useState<Set<number | string>>(() => {
    try {
      const saved = localStorage.getItem('sivilab_consejero_favoritos');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [filterOnlyFavorites, setFilterOnlyFavorites] = useState(false);
  const [sharingVacancy, setSharingVacancy] = useState<any | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const toggleFavoriteJob = (vacante: any) => {
    const id = vacante?.cveVacante || vacante?.id;
    if (!id) return;
    setFavoriteJobIds(prev => {
      const next = new Set(prev);
      const isFav = next.has(id);
      if (isFav) {
        next.delete(id);
        toast.info(`Oferta #${id} retirada de favoritos.`);
      } else {
        next.add(id);
        toast.success(`⭐ ¡Oferta #${id} guardada en favoritos!`);
      }
      try {
        localStorage.setItem('sivilab_consejero_favoritos', JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  };

  const getVacancyShareSummary = (vacante: any) => {
    if (!vacante) return '';
    const folio = vacante.cveVacante || vacante.id || '';
    const puesto = vacante.puestoOfrecido || 'Vacante';
    const empresa = vacante.empresa?.nombre || 'Empresa Registrada';
    const sueldo = vacante.salario ? `$${vacante.salario.toLocaleString()}` : 'No especificado';
    const ubicacion = vacante.municipio?.nombre || 'Chiapas';
    const escolaridad = vacante.escolaridad?.descripcion || (typeof vacante.escolaridad === 'string' ? vacante.escolaridad : '') || 'No especificada';
    const eMin = vacante.edadMinima ?? vacante.edadMin ?? vacante.edad1;
    const eMax = vacante.edadMaxima ?? vacante.edadMax ?? vacante.edad2;
    const edad = eMin && eMax ? `${eMin} a ${eMax} años` : eMin ? `Desde ${eMin} años` : eMax ? `Hasta ${eMax} años` : '18 a 60 años';

    return `💼 *OPORTUNIDAD LABORAL - SIVILAB*\n` +
           `📌 *Puesto:* ${puesto}\n` +
           `🏢 *Empresa:* ${empresa}\n` +
           `🔢 *Folio de Oferta:* #${folio}\n` +
           `💰 *Sueldo Ofrecido:* ${sueldo}\n` +
           `📍 *Ubicación:* ${ubicacion}\n` +
           `🎓 *Escolaridad requerida:* ${escolaridad}\n` +
           `👥 *Edad requerida:* ${edad}\n\n` +
           `Consulta y postúlate a través de la Bolsa Digital de Empleo del SNE Chiapas.`;
  };

  const handleShareWhatsApp = (vacante: any) => {
    const text = encodeURIComponent(getVacancyShareSummary(vacante));
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleCopyVacancyShare = (vacante: any) => {
    const text = getVacancyShareSummary(vacante);
    navigator.clipboard.writeText(text);
    setCopiedShare(true);
    toast.success('¡Ficha de la oferta copiada al portapapeles!');
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleNativeShare = async (vacante: any) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Oferta SIVILAB: ${vacante.puestoOfrecido}`,
          text: getVacancyShareSummary(vacante)
        });
      } catch {
        // Cancelado por el usuario
      }
    } else {
      handleCopyVacancyShare(vacante);
    }
  };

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

  const handleSearchMatchVacancies = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = vacancyMatchSearchQuery.trim();
    if (!query) {
      toast.error('Ingrese un puesto, folio o empresa a buscar.');
      return;
    }
    if (!proxyBuscador?.id) return;

    setIsSearchingMatchVacancies(true);
    try {
      // Guardar respaldo de la lista inicial de recomendaciones si no se ha guardado
      if (!initialMatchJobsBackup && proxyBuscadorJobs && proxyBuscadorJobs.length > 0) {
        setInitialMatchJobsBackup(proxyBuscadorJobs);
      }

      const results = await api.buscarVacantesMatch(token, proxyBuscador.id, query);
      if (results && Array.isArray(results) && results.length > 0) {
        setProxyBuscadorJobs(results);
        setSelectedProxyJobIndex(0);
        setMatchSearchResultsFeedback({ count: results.length, query });
        toast.success(`Se encontraron ${results.length} vacantes con regla de Match evaluada.`);
      } else {
        toast.info(`No se encontraron vacantes activas que coincidan con "${query}".`);
      }
    } catch (err: any) {
      toast.error(err.message || 'Error al buscar vacantes para match.');
    } finally {
      setIsSearchingMatchVacancies(false);
    }
  };

  const handleResetMatchVacanciesSearch = () => {
    if (initialMatchJobsBackup) {
      setProxyBuscadorJobs(initialMatchJobsBackup);
      setInitialMatchJobsBackup(null);
    }
    setVacancyMatchSearchQuery('');
    setMatchSearchResultsFeedback(null);
    setSelectedProxyJobIndex(0);
    toast.info('Se restauraron las recomendaciones de Match inicial.');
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
  const [seguimientoExpedienteItems, setSeguimientoExpedienteItems] = useState<any[]>([]);
  const [isLoadingSeguimientoExpediente, setIsLoadingSeguimientoExpediente] = useState(false);
  const [seguimientoLeftTab, setSeguimientoLeftTab] = useState<'expediente' | 'observaciones'>('expediente');
  const [editObservacionId, setEditObservacionId] = useState<number | null>(null);
  const [editObservacionText, setEditObservacionText] = useState<string>('');
  const [showFormatoAtencionSessionModal, setShowFormatoAtencionSessionModal] = useState(false);
  const [formatoAtencionSessionData, setFormatoAtencionSessionData] = useState<FormatoAtencionData | null>(null);

  // --- Seguimiento Bandejas Principales (Buscadores, Ofertas y Notificaciones) ---
  const [seguimientoMainTab, setSeguimientoMainTab] = useState<'buscadores' | 'ofertas' | 'notificaciones'>('buscadores');
  const [seguimientoBuscadoresSubTab, setSeguimientoBuscadoresSubTab] = useState<'citados-sin-postulacion' | 'citados-eventos' | 'postulados-proceso' | 'postulados-rechazados' | 'postulados-colocados'>('citados-sin-postulacion');
  const [seguimientoOfertasSubTab, setSeguimientoOfertasSubTab] = useState<'con-postulaciones' | 'sin-postulaciones' | 'caducadas-sin-postulaciones'>('con-postulaciones');
  
  const [seguimientoBuscadoresList, setSeguimientoBuscadoresList] = useState<any[]>([]);
  const [seguimientoOfertasList, setSeguimientoOfertasList] = useState<any[]>([]);
  const [isLoadingSeguimientoData, setIsLoadingSeguimientoData] = useState<boolean>(false);

  // --- Estados de Notificaciones y Alertas del Sistema ---
  const [notifResumen, setNotifResumen] = useState<{
    citasVencidas: number;
    postulacionesSinSeg: number;
    ofertasSinPostulantes: number;
    psicometriaCount: number;
    notificacionesNoLeidas: number;
    totalAlertas: number;
  }>({ citasVencidas: 0, postulacionesSinSeg: 0, ofertasSinPostulantes: 0, psicometriaCount: 0, notificacionesNoLeidas: 0, totalAlertas: 0 });
  
  const [notifAlertas, setNotifAlertas] = useState<any[]>([]);
  const [isLoadingNotifs, setIsLoadingNotifs] = useState<boolean>(false);
  const [notifFilterTipo, setNotifFilterTipo] = useState<string>('ALL');
  const [notifSearchTerm, setNotifSearchTerm] = useState<string>('');
  const [sendingGuiaId, setSendingGuiaId] = useState<number | null>(null);

  // Estados de Filtros Temporales y de Consejero para Notificaciones
  const [notifPeriodo, setNotifPeriodo] = useState<'MES' | 'HOY' | 'RANGO' | 'HISTORICO'>('MES');
  const [notifMonth, setNotifMonth] = useState<string>(() => new Date().toISOString().slice(0, 7)); // Default: Mes en curso YYYY-MM
  const [notifFechaInicio, setNotifFechaInicio] = useState<string>(() => `${new Date().toISOString().slice(0, 7)}-01`);
  const [notifFechaFin, setNotifFechaFin] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [notifConsejeroId, setNotifConsejeroId] = useState<string | number>('ALL');
  const [notifInfoBandeja, setNotifInfoBandeja] = useState<{ esAdmin?: boolean; consejeroId?: number | null }>({});
  const [notifSubTab, setNotifSubTab] = useState<'alertas' | 'chat'>('alertas');

  const [guiaEmailModal, setGuiaEmailModal] = useState<{
    open: boolean;
    alerta: any | null;
    email: string;
    tipoPrueba: string;
  }>({ open: false, alerta: null, email: '', tipoPrueba: '' });

  const isFetchingNotifResumenRef = useRef(false);
  const isFetchingNotifsRef = useRef(false);

  const getActiveNotifFilters = (
    tipoOverride?: string,
    customPeriodo?: string,
    customMonth?: string,
    customInicio?: string,
    customFin?: string,
    customConsejero?: string | number
  ) => {
    const p = customPeriodo !== undefined ? customPeriodo : notifPeriodo;
    const m = customMonth !== undefined ? customMonth : notifMonth;
    const fi = customInicio !== undefined ? customInicio : notifFechaInicio;
    const ff = customFin !== undefined ? customFin : notifFechaFin;
    const cid = customConsejero !== undefined ? customConsejero : notifConsejeroId;
    const t = tipoOverride !== undefined ? tipoOverride : notifFilterTipo;

    const filters: any = {
      tipo: t === 'ALL' ? undefined : t,
      periodo: p
    };

    if (p === 'MES') {
      filters.mes = m;
    } else if (p === 'RANGO') {
      filters.fechaInicio = fi;
      filters.fechaFin = ff;
    }

    if (cid !== 'ALL' && cid !== '' && cid !== undefined) {
      filters.consejeroId = Number(cid);
    }

    return filters;
  };

  const loadNotificacionesResumen = async (filtersOverride?: any) => {
    if (isFetchingNotifResumenRef.current) return;
    isFetchingNotifResumenRef.current = true;
    try {
      const f = filtersOverride || getActiveNotifFilters();
      const res = await api.getNotificacionesResumen(token, {
        periodo: f.periodo,
        mes: f.mes,
        fechaInicio: f.fechaInicio,
        fechaFin: f.fechaFin,
        consejeroId: f.consejeroId
      });
      if (res) {
        const alertasOperativas = (res.citasVencidas ?? 0) + (res.postulacionesSinSeg ?? 0) + (res.ofertasSinPostulantes ?? 0) + (res.psicometriaCount ?? 0);
        setNotifResumen({
          citasVencidas: res.citasVencidas ?? 0,
          postulacionesSinSeg: res.postulacionesSinSeg ?? 0,
          ofertasSinPostulantes: res.ofertasSinPostulantes ?? 0,
          psicometriaCount: res.psicometriaCount ?? 0,
          notificacionesNoLeidas: res.notificacionesNoLeidas ?? 0,
          totalAlertas: alertasOperativas
        });
        setNotifInfoBandeja({ esAdmin: res.esAdmin, consejeroId: res.consejeroId });
      }
    } catch (e) {
      console.error('Error al cargar resumen de alertas:', e);
    } finally {
      isFetchingNotifResumenRef.current = false;
    }
  };

  const loadNotificacionesList = async (tipo: string = notifFilterTipo, filtersOverride?: any) => {
    if (isFetchingNotifsRef.current) return;
    isFetchingNotifsRef.current = true;
    setIsLoadingNotifs(true);
    try {
      const f = filtersOverride || getActiveNotifFilters(tipo);
      const data = await api.getAlertasSistema(token, {
        ...f,
        tipo: tipo === 'ALL' ? undefined : tipo
      });
      setNotifAlertas(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Error al cargar alertas del sistema:', e);
    } finally {
      setIsLoadingNotifs(false);
      isFetchingNotifsRef.current = false;
    }
  };

  useEffect(() => {
    const handleOpenNotifTab = () => {
      setConsejeroTab('seguimiento');
      setSeguimientoMainTab('notificaciones');
      const params = new URLSearchParams(window.location.search);
      if (params.get('subtab') === 'chat') {
        setNotifSubTab('chat');
      }
      loadNotificacionesResumen();
      loadNotificacionesList('ALL');
    };

    window.addEventListener('sivilab_open_notificaciones_tab', handleOpenNotifTab);

    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'notificaciones') {
      handleOpenNotifTab();
    }

    return () => {
      window.removeEventListener('sivilab_open_notificaciones_tab', handleOpenNotifTab);
    };
  }, []);

  const handleApplyNotifFilters = (override?: {
    periodo?: 'MES' | 'HOY' | 'RANGO' | 'HISTORICO';
    mes?: string;
    fechaInicio?: string;
    fechaFin?: string;
    consejeroId?: string | number;
    tipo?: string;
  }) => {
    const newPeriodo = override?.periodo !== undefined ? override.periodo : notifPeriodo;
    const newMonth = override?.mes !== undefined ? override.mes : notifMonth;
    const newInicio = override?.fechaInicio !== undefined ? override.fechaInicio : notifFechaInicio;
    const newFin = override?.fechaFin !== undefined ? override.fechaFin : notifFechaFin;
    const newConsejero = override?.consejeroId !== undefined ? override.consejeroId : notifConsejeroId;
    const newTipo = override?.tipo !== undefined ? override.tipo : notifFilterTipo;

    if (override?.periodo !== undefined) setNotifPeriodo(override.periodo);
    if (override?.mes !== undefined) setNotifMonth(override.mes);
    if (override?.fechaInicio !== undefined) setNotifFechaInicio(override.fechaInicio);
    if (override?.fechaFin !== undefined) setNotifFechaFin(override.fechaFin);
    if (override?.consejeroId !== undefined) setNotifConsejeroId(override.consejeroId);
    if (override?.tipo !== undefined) setNotifFilterTipo(override.tipo);

    const f = getActiveNotifFilters(newTipo, newPeriodo, newMonth, newInicio, newFin, newConsejero);
    loadNotificacionesResumen(f);
    loadNotificacionesList(newTipo, f);
  };

  const handleEnviarGuiaPsicometria = async (seekerId: number, email?: string, tipoPrueba?: string) => {
    if (!email || !email.includes('@')) {
      toast.error('El candidato no cuenta con un correo electrónico válido registrado.');
      return;
    }
    setSendingGuiaId(seekerId);
    try {
      const res = await api.enviarGuiaPsicometria(token, {
        seekerId,
        email,
        tipoPrueba: tipoPrueba || 'Batería Psicométrica'
      });
      toast.success(res?.message || `Guía oficial enviada exitosamente a ${email}`);
      setGuiaEmailModal({ open: false, alerta: null, email: '', tipoPrueba: '' });
      setNotifAlertas(prev => prev.filter(a => !(a.tipo === 'PSICOMETRIA_ASIGNADA' && a.idReferencia === seekerId)));
      setNotifResumen(prev => ({
        ...prev,
        psicometriaCount: Math.max(0, prev.psicometriaCount - 1),
        totalAlertas: Math.max(0, prev.totalAlertas - 1)
      }));
      loadNotificacionesResumen();
      loadNotificacionesList(notifFilterTipo);
    } catch (err: any) {
      console.error('Error enviando guía:', err);
      toast.error(err?.message || 'Error al enviar la guía psicométrica.');
    } finally {
      setSendingGuiaId(null);
    }
  };

  const handleMarcarGuiaEnviada = async (seekerId: number, email?: string) => {
    try {
      await api.marcarGuiaEnviada(token, { seekerId, email });
      toast.success('Notificación psicométrica retirada tras marcarse como enviada.');
      setGuiaEmailModal({ open: false, alerta: null, email: '', tipoPrueba: '' });
      setNotifAlertas(prev => prev.filter(a => !(a.tipo === 'PSICOMETRIA_ASIGNADA' && a.idReferencia === seekerId)));
      setNotifResumen(prev => ({
        ...prev,
        psicometriaCount: Math.max(0, prev.psicometriaCount - 1),
        totalAlertas: Math.max(0, prev.totalAlertas - 1)
      }));
      loadNotificacionesResumen();
      loadNotificacionesList(notifFilterTipo);
    } catch (err: any) {
      console.error('Error al marcar guía enviada:', err);
      toast.error(err?.message || 'Error al actualizar el estado de la notificación.');
    }
  };

  const handleMarcarTodasNotifsLeidas = async () => {
    try {
      await api.markTodasNotificacionesLeidas(token);
      toast.success('Todas las notificaciones directas fueron marcadas como leídas.');
      setNotifResumen(prev => ({ ...prev, notificacionesNoLeidas: 0 }));
      loadNotificacionesResumen();
    } catch (e) {
      console.error(e);
      toast.error('No se pudieron marcar como leídas las notificaciones.');
    }
  };

  // Estados para Expediente abierto desde Citados para Eventos
  const [expedienteFromCitadosEventos, setExpedienteFromCitadosEventos] = useState<boolean>(false);
  const [selectedExpedienteBuscador, setSelectedExpedienteBuscador] = useState<{ id: number; nombre: string } | null>(null);

  // Modal para ver postulados de una oferta seleccionada
  const [selectedOfertaForPostulados, setSelectedOfertaForPostulados] = useState<any | null>(null);
  const [ofertaPostuladosList, setOfertaPostuladosList] = useState<any[]>([]);
  const [isLoadingOfertaPostulados, setIsLoadingOfertaPostulados] = useState<boolean>(false);

  const handleOpenCitaForCitado = async (item: any) => {
    try {
      const atencionId = item.cveAtencion || item.ultimaCita?.cveAtencion;
      const citas = await api.getCitas(token, { seekerId: item.id });
      const found = citas?.find((c: any) => c.id === atencionId || c.cveAtencion === atencionId) || citas?.[0];
      if (found) {
        setSelectedCitaExpediente(found);
        setShowCitaExpedienteModal(true);
        return;
      }
    } catch (e) {
      console.error("Error al cargar cita:", e);
    }
    const citaObj = {
      id: item.cveAtencion || item.id,
      cveAtencion: item.cveAtencion || item.id,
      fecha: item.ultimaCita?.fecha || '',
      hora: item.ultimaCita?.hora || '',
      cveEstatusCita: item.ultimaCita?.cveEstatusCita || 1,
      estatusDesc: item.ultimaCita?.estatus || 'Registrado',
      buscador: {
        id: item.id,
        nombre: `${item.nombre} ${item.paterno} ${item.materno || ''}`.trim(),
        curp: item.curp,
        folio: item.folio,
        telefono: item.telefono,
        email: item.email
      },
      cveSolicitante: item.id,
      cveUnOperativa: seguimientoFilterOffice || userInfo?.cveUnOperativa || 1,
      observacionesList: item.ultimaObservacionTexto ? [
        {
          id: 1,
          observacion: item.ultimaObservacionTexto,
          fecha: item.ultimaObservacionFecha || item.ultimaCita?.fecha,
          hora: item.ultimaCita?.hora
        }
      ] : []
    };
    setSelectedCitaExpediente(citaObj);
    setShowCitaExpedienteModal(true);
  };

  const handleOpenNuevaCitaForCitado = (item: any) => {
    const seekerId = item.id || item.buscador?.id || item.cveSolicitante;
    const seekerNombre = (item.nombre || item.buscador?.nombre || '').trim();
    const seekerPaterno = (item.paterno || item.buscador?.paterno || '').trim();
    const seekerMaterno = (item.materno || item.buscador?.materno || '').trim();
    const seekerFullName = `${seekerNombre} ${seekerPaterno} ${seekerMaterno}`.trim();

    setCitaForm({
      buscadorId: seekerId,
      cveHorario: 1,
      fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      cveOrigen: 1,
      cveUserConsejero: userInfo?.id || 0,
      cveUnOperativa: seguimientoFilterOffice || centrosAtencion[0]?.id || userInfo?.cveUnOperativa || 1,
      cveTipoCita: programasCitas[0]?.id || 1,
      chkEvento: item.cveEvento ? 1 : 0,
      cveEvento: item.cveEvento || 0,
      cveEstatus: 1,
      observaciones: `Cita de seguimiento (${item.nombreEvento || 'Evento Institucional'})`
    });
    if (seekerFullName) {
      handleSearchBuscadores(seekerFullName);
    }
    setShowNewCitaModal(true);
  };

  const loadSeguimientoContent = async (
    mainTab = seguimientoMainTab,
    subTabBusc = seguimientoBuscadoresSubTab,
    subTabOfert = seguimientoOfertasSubTab,
    office = seguimientoFilterOffice,
    month = seguimientoFilterMonth,
    isManualSearch = false
  ) => {
    if (!token) return;
    if (!month || !month.trim()) {
      setSeguimientoBuscadoresList([]);
      setSeguimientoOfertasList([]);
      setIsLoadingSeguimientoData(false);
      if (isManualSearch) {
        toast.info("Por favor seleccione un Mes de Atención para realizar la búsqueda.");
      }
      return;
    }
    setIsLoadingSeguimientoData(true);
    try {
      if (mainTab === 'buscadores') {
        const data = await api.getSeguimientoBuscadores(token, subTabBusc, office, month);
        setSeguimientoBuscadoresList(data || []);
      } else if (mainTab === 'ofertas') {
        const data = await api.getSeguimientoOfertas(token, subTabOfert, office, month);
        setSeguimientoOfertasList(data || []);
      }
    } catch (err) {
      console.error("Error al obtener listados de seguimiento:", err);
      toast.error("Error al cargar listados de seguimiento.");
    } finally {
      setIsLoadingSeguimientoData(false);
    }
  };

  const handleOpenOfertaPostulados = async (oferta: any) => {
    setSelectedOfertaForPostulados(oferta);
    setIsLoadingOfertaPostulados(true);
    try {
      const data = await api.getOfertaPostulados(token, oferta.id || oferta.cveVacante);
      setOfertaPostuladosList(data || []);
    } catch (err) {
      console.error("Error al cargar postulados de la vacante:", err);
      toast.error("Error al cargar candidatos de la oferta.");
      setOfertaPostuladosList([]);
    } finally {
      setIsLoadingOfertaPostulados(false);
    }
  };

  // Cargar resumen de notificaciones sólo una vez al montar o cambiar token
  const notifResumenMountedRef = useRef(false);
  useEffect(() => {
    if (token && !notifResumenMountedRef.current) {
      notifResumenMountedRef.current = true;
      loadNotificacionesResumen();
    }
  }, [token]);

  useEffect(() => {
    if (consejeroTab === 'seguimiento') {
      if (seguimientoMainTab === 'notificaciones') {
        const f = getActiveNotifFilters();
        loadNotificacionesResumen(f);
        loadNotificacionesList(notifFilterTipo, f);
      } else if (seguimientoFilterMonth && seguimientoFilterMonth.trim()) {
        loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, seguimientoFilterOffice, seguimientoFilterMonth);
      } else {
        setSeguimientoBuscadoresList([]);
        setSeguimientoOfertasList([]);
        setIsLoadingSeguimientoData(false);
      }
    }
  }, [consejeroTab, seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab]);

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

      if (seguimientoCandidatoInfo && seguimientoCandidatoInfo.seguimientos) {
        setSeguimientoCandidatoInfo((prev: any) => ({
          ...prev,
          seguimientos: prev.seguimientos.map((s: any) => s.id === id ? { ...s, observacion: text } : s)
        }));
      }

      setSeguimientoExpedienteItems((prev: any[]) =>
        prev.map(item => item.cveAtencion === id || item.id === id ? { ...item, descripcion: text } : item)
      );

      if (typeof handleSearchBuscadores === 'function') {
         const resp = await api.getCitas(token);
         setCounselorAppointments(resp);
      }
    } catch (error: any) {
      toast.error(error.message || 'Error al actualizar observación');
    }
  };

  const handleCancelarCita = async (citaId: number) => {
    const { value: motivo, isConfirmed } = await Swal.fire({
      title: '¿Cancelar Cita?',
      text: 'Indique el motivo de la cancelación (opcional):',
      input: 'textarea',
      inputPlaceholder: 'Escriba aquí el motivo...',
      showCancelButton: true,
      confirmButtonText: 'Sí, Cancelar Cita',
      cancelButtonText: 'Regresar',
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      try {
        await api.cancelarCita(token, citaId, motivo || 'Cancelada por el usuario');
        Swal.fire({
          icon: 'success',
          title: 'Cita Cancelada',
          text: 'La cita ha sido marcada como cancelada exitosamente.',
          confirmButtonColor: '#235b4e'
        });
        const resp = await api.getCitas(token);
        setCounselorAppointments(resp);
        if (selectedCitaExpediente?.id === citaId) {
          setShowCitaExpedienteModal(false);
          setSelectedCitaExpediente(null);
        }
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Error al cancelar',
          text: err.message || 'No se pudo cancelar la cita',
          confirmButtonColor: '#235b4e'
        });
      }
    }
  };

  const handleEliminarCita = async (citaId: number) => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Eliminar Cita?',
      text: 'Esta acción dará de baja la cita del sistema. ¿Desea continuar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      try {
        await api.eliminarCita(token, citaId, 'Eliminada por el usuario');
        Swal.fire({
          icon: 'success',
          title: 'Cita Eliminada',
          text: 'La cita ha sido eliminada correctamente.',
          confirmButtonColor: '#235b4e'
        });
        const resp = await api.getCitas(token);
        setCounselorAppointments(resp);
        if (selectedCitaExpediente?.id === citaId) {
          setShowCitaExpedienteModal(false);
          setSelectedCitaExpediente(null);
        }
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Error al eliminar',
          text: err.message || 'No se pudo eliminar la cita',
          confirmButtonColor: '#235b4e'
        });
      }
    }
  };

  // --- Match Candidatos State ---
  const [matchingBuscadorModal, setMatchingBuscadorModal] = useState<boolean>(false);
  const [matchingVacancyModal, setMatchingVacancyModal] = useState<any>(null);
    const [selectedProxyJobIndex, setSelectedProxyJobIndex] = useState<number>(0);
    const [matchUnidadFilter, setMatchUnidadFilter] = useState<string>((userInfo as any)?.cveUnOperativa ? String((userInfo as any)?.cveUnOperativa) : '');
    const [matchMunicipioFilter, setMatchMunicipioFilter] = useState<string>('');
    const [matchEscolaridadFilter, setMatchEscolaridadFilter] = useState<string>('');
    const [matchEdadFilter, setMatchEdadFilter] = useState<string>('');
    const [activeMapJobId, setActiveMapJobId] = useState<number | null>(null);
  const [matchingCandidatesList, setMatchingCandidatesList] = useState<any[]>([]);
  const [isLoadingMatchingCandidates, setIsLoadingMatchingCandidates] = useState(false);
  const [linkingCandidateId, setLinkingCandidateId] = useState<number | null>(null);
  const [viewingMatchDetails, setViewingMatchDetails] = useState<any>(null);
  const [selectedCandidateForProfile, setSelectedCandidateForProfile] = useState<any | null>(null);
  const [selectedCandidateForSolicitud, setSelectedCandidateForSolicitud] = useState<any | null>(null);

  // Estados e Historial para Cartera Compartida
  const [selectedCandidateIdsForCartera, setSelectedCandidateIdsForCartera] = useState<number[]>([]);
  const [isSharingCartera, setIsSharingCartera] = useState(false);
  const [showCarteraConfirmModal, setShowCarteraConfirmModal] = useState(false);
  const [carterasHistory, setCarterasHistory] = useState<CarteraCompartidaHistorialItem[]>(() => {
    try {
      const saved = localStorage.getItem('sivilab_carteras_compartidas_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showHistorialCarterasModal, setShowHistorialCarterasModal] = useState(false);
  const [searchCarterasHistory, setSearchCarterasHistory] = useState('');
  const [matchingModalTab, setMatchingModalTab] = useState<'match' | 'carteras'>('match');

  const [carteraModalData, setCarteraModalData] = useState<{
    isOpen: boolean;
    vacante: any;
    candidatos: any[];
  }>({
    isOpen: false,
    vacante: null,
    candidatos: []
  });

  const toggleCandidateForCartera = (candidateId: number) => {
    setSelectedCandidateIdsForCartera(prev =>
      prev.includes(candidateId) ? prev.filter(id => id !== candidateId) : [...prev, candidateId]
    );
  };

  const handleToggleSelectAllCandidates = () => {
    if (!matchingCandidatesList || matchingCandidatesList.length === 0) return;
    const allIds = matchingCandidatesList
      .map((c: any) => Number(c.seekerId || c.id || c.cveSolicitante))
      .filter(id => id > 0);

    if (selectedCandidateIdsForCartera.length === allIds.length) {
      setSelectedCandidateIdsForCartera([]);
    } else {
      setSelectedCandidateIdsForCartera(allIds);
    }
  };

  const handleOpenCarteraConfirm = () => {
    if (!matchingVacancyModal) return;
    if (selectedCandidateIdsForCartera.length === 0) {
      toast.error('Por favor, seleccione al menos un candidato para compartir en la cartera.');
      return;
    }
    setShowCarteraConfirmModal(true);
  };

  const handleRegenerarCartera = (item: CarteraCompartidaHistorialItem) => {
    setCarteraModalData({
      isOpen: true,
      vacante: item.vacante,
      candidatos: item.candidatos
    });
  };

  const handleDeleteCarteraHistorial = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!window.confirm('¿Desea retirar esta cartera compartida de su historial?')) return;
    setCarterasHistory(prev => {
      const updated = prev.filter(item => item.id !== id);
      try {
        localStorage.setItem('sivilab_carteras_compartidas_history', JSON.stringify(updated));
      } catch (err) {
        console.warn(err);
      }
      return updated;
    });
    toast.success('Cartera retirada del historial.');
  };

  const executeCompartirCartera = async () => {
    if (!matchingVacancyModal) return;
    if (selectedCandidateIdsForCartera.length === 0) return;

    const candidatosSeleccionados = matchingCandidatesList.filter(c => {
      const id = Number(c.seekerId || c.id || c.cveSolicitante);
      return selectedCandidateIdsForCartera.includes(id);
    });

    setIsSharingCartera(true);
    try {
      const vacancyId = matchingVacancyModal.id || matchingVacancyModal.cveVacante;
      try {
        await api.vincularCandidatosBatch(token, vacancyId, selectedCandidateIdsForCartera);
      } catch (batchErr) {
        console.warn('Fallback a vinculación individual:', batchErr);
        for (const seekerId of selectedCandidateIdsForCartera) {
          try {
            await api.vincularCandidatoToVacante(token, vacancyId, seekerId);
          } catch (e) {
            console.warn(`Candidato ${seekerId} ya estaba vinculado o error:`, e);
          }
        }
      }

      // Refrescar listado de postulantes/canalizados y vacantes de la empresa en memoria
      const targetEmpId = proxyEmpresa?.id || proxyEmpresa?.cveEmpresa || matchingVacancyModal?.cveEmpresa || matchingVacancyModal?.empresa?.id || matchingVacancyModal?.empresa?.cveEmpresa;
      if (targetEmpId) {
        try {
          const [freshApplicantsRes, freshVacanciesRes] = await Promise.allSettled([
            api.getEmpresaPostulantesById(token, targetEmpId),
            api.getEmpresaVacantesById(token, targetEmpId)
          ]);
          if (freshApplicantsRes.status === 'fulfilled' && Array.isArray(freshApplicantsRes.value)) {
            setProxyEmpresaApplicants(freshApplicantsRes.value);
          }
          if (freshVacanciesRes.status === 'fulfilled' && Array.isArray(freshVacanciesRes.value)) {
            setProxyEmpresaVacancies(freshVacanciesRes.value);
          }
        } catch (reloadErr) {
          console.warn('Error refrescando postulantes/vacantes tras vincular:', reloadErr);
        }
      }

      // Guardar en el historial de carteras compartidas
      const nuevaCartera: CarteraCompartidaHistorialItem = {
        id: `cartera_${vacancyId}_${Date.now()}`,
        vacanteId: Number(vacancyId),
        noVacante: matchingVacancyModal.noVacante || `VAC-${vacancyId}`,
        puestoOfrecido: matchingVacancyModal.puestoOfrecido || matchingVacancyModal.nombrePuesto || 'Puesto no especificado',
        empresaNombre: matchingVacancyModal.empresa?.nombre || matchingVacancyModal.empresa?.razonSocial || matchingVacancyModal.nombreEmpresa || matchingVacancyModal.empresa || 'Empresa Registrada',
        salario: matchingVacancyModal.salario,
        municipio: matchingVacancyModal.municipio?.nombre || matchingVacancyModal.municipio,
        fecha: new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
        hora: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
        consejeroNombre: userInfo ? `${userInfo.nombre || ''} ${userInfo.paterno || ''}`.trim() : undefined,
        vacante: matchingVacancyModal,
        candidatos: candidatosSeleccionados
      };

      setCarterasHistory(prev => {
        const updated = [nuevaCartera, ...prev.filter(item => item.id !== nuevaCartera.id)];
        try {
          localStorage.setItem('sivilab_carteras_compartidas_history', JSON.stringify(updated));
        } catch (storageErr) {
          console.warn('Error al persistir historial de cartera:', storageErr);
        }
        return updated;
      });

      toast.success(`Se vincularon ${selectedCandidateIdsForCartera.length} candidato(s) exitosamente a la oferta.`);
      setShowCarteraConfirmModal(false);

      // Abrir modal oficial de Cartera Compartida con generación y descarga de PDF
      setCarteraModalData({
        isOpen: true,
        vacante: matchingVacancyModal,
        candidatos: candidatosSeleccionados
      });
    } catch (err: any) {
      console.error('Error al compartir cartera:', err);
      toast.error('Ocurrió un error al vincular y compartir la cartera: ' + (err.message || 'Error desconocido'));
    } finally {
      setIsSharingCartera(false);
    }
  };

  const handleOpenMatchingCandidatesModal = async (vacante: any) => {
    setMatchingVacancyModal(vacante);
    setMatchingModalTab('match');
    setIsLoadingMatchingCandidates(true);
    setMatchingCandidatesList([]);
    setSelectedCandidateIdsForCartera([]);
    try {
      const candidates = await api.getVacancyMatchingCandidates(token, vacante.id || vacante.cveVacante);
      setMatchingCandidatesList(candidates);
      if (Array.isArray(candidates)) {
        const ids = candidates
          .map((c: any) => Number(c.seekerId || c.id || c.cveSolicitante))
          .filter(id => id > 0);
        setSelectedCandidateIdsForCartera(ids);
      }
      return candidates;
    } catch (err) {
      console.error('Error al cargar candidatos compatibles:', err);
      return [];
    } finally {
      setIsLoadingMatchingCandidates(false);
    }
  };

  const handleEnviarACarteraInmediata = async (vacante: any) => {
    const candidates = await handleOpenMatchingCandidatesModal(vacante);
    if (Array.isArray(candidates) && candidates.length > 0) {
      setShowCarteraConfirmModal(true);
    } else {
      toast.info('Aún no hay candidatos disponibles en el motor de coincidencia para enviar a cartera.');
    }
  };

  const handleVincularCandidateToVacante = async (candidateId: number) => {
    if (!matchingVacancyModal) return;
    const matchItem = matchingCandidatesList.find((c: any) => {
      const s = c?.buscador || c;
      return Number(s?.id || s?.cveSolicitante || s?.seekerId) === Number(candidateId);
    });
    const candidateObj = matchItem?.buscador || matchItem;
    const buetError = getCanalizacionBuetError(matchingVacancyModal, candidateObj);
    if (buetError) {
      toast.error(buetError);
      await Swal.fire({
        icon: 'warning',
        title: 'Certificación BUET Requerida',
        text: buetError,
        confirmButtonColor: '#235b4e',
        confirmButtonText: 'Entendido'
      });
      return;
    }
    setLinkingCandidateId(candidateId);
    try {
      await api.vincularCandidatoToVacante(token, matchingVacancyModal.id || matchingVacancyModal.cveVacante, candidateId);
      toast.success('¡Candidato vinculado/canalizado exitosamente!');
      handleOpenMatchingCandidatesModal(matchingVacancyModal); // Recargar la lista
    } catch (err: any) {
      console.error('Error al vincular candidato:', err);
      const errMsg = err?.message || 'Hubo un error al vincular el candidato.';
      toast.error(errMsg);
      Swal.fire({
        icon: 'error',
        title: 'No se pudo canalizar',
        text: errMsg,
        confirmButtonColor: '#235b4e'
      });
    } finally {
      setLinkingCandidateId(null);
    }
  };

  const handleOpenCandidateProfileFromMatch = async (seeker: any) => {
    const seekerId = Number(seeker.id || seeker.cveSolicitante || seeker.seekerId);
    if (!seekerId) return;
    const initialData = { ...seeker, id: seekerId, cveSolicitante: seekerId };
    setSelectedCandidateForProfile(initialData);
    try {
      const fullProfile = await api.getBuscadorProfileById(token, seekerId);
      if (fullProfile) {
        setSelectedCandidateForProfile((prev: any) => ({
          ...prev,
          ...fullProfile,
          id: seekerId,
          cveSolicitante: seekerId
        }));
      }
    } catch (e) {
      console.warn("No se pudo cargar perfil extendido, usando datos disponibles:", e);
    }
  };

  const handleOpenCandidateSolicitudFromMatch = (seeker: any) => {
    const seekerId = Number(seeker.id || seeker.cveSolicitante || seeker.seekerId);
    if (!seekerId) return;
    setSelectedCandidateForSolicitud({ ...seeker, id: seekerId, cveSolicitante: seekerId });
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
  const [showNewBuscadorModal, setShowNewBuscadorModal] = useState(false);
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
  const [buscadorProxyTab, setBuscadorProxyTab] = useState<'perfil' | 'ofertas' | 'eventos' | 'evaluaciones' | 'seguimiento'>('perfil');

  // Expediente Buscador State
  const [showExpedienteModal, setShowExpedienteModal] = useState(false);
  const [showRegistrarLlamadaExpediente, setShowRegistrarLlamadaExpediente] = useState(false);
  const [showInhabilitarModal, setShowInhabilitarModal] = useState(false);
  const [showAperturaModal, setShowAperturaModal] = useState(false);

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

  const quillModules = {
  toolbar: [
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    ['clean']
  ]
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

  const handleOpenSeguimiento = async (candidato: any) => {
    setSeguimientoCandidatoInfo(candidato);
    setSeguimientoExpedienteItems([]);
    setSeguimientoLeftTab('expediente');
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

    const seekerId = candidato.cveSolicitante || 
                     candidato.CveSolicitante || 
                     candidato.solicitanteId || 
                     candidato.buscadorId || 
                     candidato.buscador?.id || 
                     candidato.buscador?.cveSolicitante || 
                     candidato.idSecundario || 
                     candidato.id;

    if (seekerId && token) {
      setIsLoadingSeguimientoExpediente(true);
      try {
        const [expedienteData, postulacionesData] = await Promise.all([
          api.getExpedienteBuscador(token, seekerId).catch(() => []),
          api.getBuscadorPostulacionesForConsejero(token, seekerId).catch(() => [])
        ]);

        const expList = Array.isArray(expedienteData) ? expedienteData : [];
        setSeguimientoExpedienteItems(expList);

        let allSeguimientos: any[] = candidato.seguimientos && Array.isArray(candidato.seguimientos) 
          ? [...candidato.seguimientos] 
          : [];

        if (Array.isArray(postulacionesData)) {
          postulacionesData.forEach((post: any) => {
            if (post.seguimientos && Array.isArray(post.seguimientos)) {
              post.seguimientos.forEach((s: any) => {
                if (!allSeguimientos.some((ex: any) => ex.id === s.id)) {
                  allSeguimientos.push({
                    ...s,
                    vacantePuesto: post.vacante?.puestoOfrecido,
                    empresaNombre: post.vacante?.empresa?.nombre
                  });
                }
              });
            }
          });
        }

        expList.forEach((exp: any) => {
          if ((exp.tipo === 'CITA' || exp.tipo === 'SEGUIMIENTO DE CITA') && exp.descripcion && exp.descripcion !== 'Cita registrada sin observaciones') {
            const citaKey = `${exp.tipo}-${exp.cveAtencion || exp.fecha}`;
            if (!allSeguimientos.some((s: any) => s.observacion === exp.descripcion)) {
              allSeguimientos.push({
                id: exp.cveAtencion ? -exp.cveAtencion : citaKey,
                fecha: exp.fecha ? exp.fecha.split('T')[0] : '',
                observacion: exp.descripcion,
                cveUser: 0,
                origen: exp.origenAtencion || (exp.tipo === 'SEGUIMIENTO DE CITA' ? 'Seguimiento de Cita' : 'Atención Ciudadana / Cita')
              });
            }
          }
        });

        setSeguimientoCandidatoInfo((prev: any) => ({
          ...prev,
          seguimientos: allSeguimientos
        }));
      } catch (e) {
        console.error("Error al cargar expediente de candidato en seguimiento:", e);
      } finally {
        setIsLoadingSeguimientoExpediente(false);
      }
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
    const cleanObs = (seguimientoForm.observaciones || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanObs) observacionCompleta += ` | Obs: ${cleanObs}`;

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
      toast.success('Seguimiento registrado exitosamente.');
      setShowSeguimientoModal(false);
      if (proxyEmpresa) {
        handleSelectProxyEmpresa(proxyEmpresa);
      }
      loadNotificacionesResumen();
      loadNotificacionesList();
      fetchSeguimientoBandejas();
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar el seguimiento');
    }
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
          setProxyCompanyForm((prev: any) => {
            if (!prev) return prev;
            const matchedColonia = res.colonias?.find((c: any) => Number(c.id) === Number(prev.cveLocalidad));
            return {
              ...prev,
              cveEstados: res.estadoId || prev.cveEstados,
              cveMunicipios: res.municipioId || prev.cveMunicipios,
              cveLocalidad: matchedColonia ? matchedColonia.id : (res.colonias[0]?.id || prev.cveLocalidad || 1),
              estado: res.estadoNombre || prev.estado || '',
              municipio: res.municipioNombre || prev.municipio || '',
              colonia: matchedColonia ? matchedColonia.nombre : (res.colonias[0]?.nombre || prev.colonia || '')
            };
          });
          setProxyColonias(res.colonias || []);
          setIsNuevaColoniaProxy((res.colonias || []).length === 0);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setProxyColonias([]);
        })
        .finally(() => setLoadingProxyCP(false));
    }
  }, [proxyCompanyForm?.cp, proxyEmpresa?.id, token]);

  const handleCreateEmpresaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCompany(token, newCompanyForm);
      toast.success("Empresa registrada con éxito en el catálogo del sistema.");
      setShowNewCompanyModal(false);
      if (empresaSearch.length >= 2) {
        handleSearchEmpresas(empresaSearch);
      }
    } catch (err: any) {
      toast.error(err.message || "Error al registrar la empresa.");
    }
  };

  const handleEditVacancyClick = async (vArg: any, asTemplate: boolean = false) => {
    setIsVacancyReadOnly(false);
    let v = vArg;
    if (v.id) {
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

    const jornadaFromMods = (v.modalidades || []).find((m: string) =>
      ['Tiempo completo', 'Medio tiempo', 'Fines de semana', 'Teletrabajo', 'Modalidad mixta'].some(j => m.startsWith(j))
    );
    const parsedJornadaLaboral = jornadaFromMods
      ? (jornadaFromMods.startsWith('Modalidad mixta') ? 'Modalidad mixta (presencial y teletrabajo)' : jornadaFromMods)
      : (v.jornadaLaboral || 'Tiempo completo');

    setNewVacancyForm({
      puestoOfrecido: v.puestoOfrecido || '',
      idClasificacionOcupacion: Number(v.cveClasificacionOcupacion || v.idClasificacionOcupacion) || 0,
      idOcupacion: Number(v.cveOcupacion || v.idOcupacion) || 0,
      noPlazas: v.noPlazas || 1,
      maxPostulaciones: v.maxPostulaciones && Number(v.maxPostulaciones) > 0 ? Number(v.maxPostulaciones) : '',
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
      competencias: competenciasList,
      competenciasList: competenciasList,
      habilidadesList: habilidadesList,
      constanciaDocumento: v.constanciaDocumento || v.documentoAcredita || 'No cuenta con constancia',
      idiomasList: Array.isArray(v.idiomas)
        ? v.idiomas.map((i: any, idx: number) => ({
            id: i.id || Date.now() + idx,
            idioma: i.idioma || '',
            nivel: i.nivel || '',
            certificacion: i.certificacion || '',
            urlCertificacion: i.urlCertificacion || ''
          }))
        : [],
      modalidades: v.modalidades || ['Presencial'],

      fechaRegistro: asTemplate
        ? new Date().toISOString().split('T')[0]
        : (v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
      folioSilap: asTemplate ? '' : (v.folioSilap || ''),
      tipoVacante: v.tipoVacante || 'Normal',
      tipoContrato: v.tipoContrato || 'Planta',
      turnoLaboral: v.turnoLaboral || 'Matutino',
      causaOrigen: v.causaOrigen || 'Nueva Creación',
      horarioDeCompleto: parsedHorarioDe,
      horarioACompleto: parsedHorarioA,
      edoCivil: v.edoCivil || 'Indistinto',
      genero: v.genero || 'Indistinto',
      licenciaManejo: (!v.licenciaManejo || v.licenciaManejo === 'Ninguna') ? 'No requerida' : v.licenciaManejo,
      jornadaLaboral: parsedJornadaLaboral,
      cartilla: v.cartilla || 'No requerida',
      disponibilidadViajar: v.modalidades?.includes('Disponibilidad para Viajar') || false,
      disponibilidadRadicarFuera: v.modalidades?.includes('Disponibilidad para Radicar Fuera') || false,
      licenciaMotociclista: v.modalidades?.includes('Licencia de Motociclista') || false,
      pasaporte: v.modalidades?.includes('Pasaporte') || false,
      describeOferta: v.resumenOferta || v.describeOferta || '',
      actividadesRealizar: v.actividadesRealizar || v.actividades || '',
      otrasPrestaciones: v.otrasPrestaciones || '',
      vigencia: asTemplate
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        : (v.vigencia || (v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0])),
      estatus: asTemplate ? 1 : (v.estatus || 1),
      experienciaAños: v.experienciaAños || 'Sin experiencia',
      experienciaPuesto: v.experienciaPuesto || 'Ninguna',
      comoEnteroSne: v.comoEnteroSne || 'Redes Sociales',
      discapacidades: v.discapacidades || [],
      tipoDiscapacidadSeleccionada: 'Ninguna',
      observacionDiscapacidad: v.observacionDiscapacidad || '',
      observaciones: v.observaciones || '',

      prestacionesLey: v.prestacionesLey !== undefined ? v.prestacionesLey : true,
      capacitacionEntrenamiento: v.capacitacionEntrenamiento !== undefined ? v.capacitacionEntrenamiento : false,
      posibilidadesPlanta: v.posibilidadesPlanta !== undefined ? v.posibilidadesPlanta : false,
      posibilidadesPromocion: v.posibilidadesPromocion !== undefined ? v.posibilidadesPromocion : false,

      ubicacionCP: v.cpUbicacion ? String(v.cpUbicacion) : (v.empresa?.codigoPostal ? String(v.empresa.codigoPostal) : (v.empresa?.cp ? String(v.empresa.cp) : (proxyEmpresa?.codigoPostal ? String(proxyEmpresa.codigoPostal) : (proxyEmpresa?.cp ? String(proxyEmpresa.cp) : '')))),
      ubicacionEstado: v.cveEstado || v.empresa?.cveEstado || proxyEmpresa?.cveEstado || 30,
      ubicacionMunicipio: v.cveMunicipio || v.empresa?.cveMunicipio || proxyEmpresa?.cveMunicipio || 1,
      ubicacionEstadoNombre: v.cveEstado === 7 ? 'Chiapas' : (v.cveEstado === 30 ? 'Veracruz' : (v.empresa?.estado?.nombre || proxyEmpresa?.estado?.nombre || '')),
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
      ubicacionCorreo: v.ubicacionCorreo || v.empresa?.email || proxyEmpresa?.email || '',
      origenBuet: Boolean(!asTemplate && v.origenBuet)
    });

    setEditingVacancyId(asTemplate ? null : v.id);
    setShowNewVacancyModal(true);
    setVacancyModalTab('generales');
    if (asTemplate) {
      toast.info('Oferta cargada como plantilla. Ajusta los datos y guarda para registrar una nueva oferta.');
    }
  };

  const handleUseVacancyAsTemplate = (vArg: any) => handleEditVacancyClick(vArg, true);

  const [seguimientoSubTab, setSeguimientoSubTab] = useState<'vinculados' | 'sin-vinculacion'>('vinculados');
  const [empresaProxyTab, setEmpresaProxyTab] = useState<'perfil' | 'ofertas'>('perfil');
  const [empresaVacancyViewMode, setEmpresaVacancyViewMode] = useState<'cards' | 'table'>('cards');
  const [empresaVacancyFilter, setEmpresaVacancyFilter] = useState<'todas' | 'proximas' | 'vencidas' | 'sin_postulaciones' | 'salario_alto'>('todas');
  const [empresaVacancyYearFilter, setEmpresaVacancyYearFilter] = useState<'todos' | 'actual'>('todos');
  const [empresaVacancySearch, setEmpresaVacancySearch] = useState<string>('');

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
      const nextCp = proxyEmpresa.codigoPostal || proxyEmpresa.cp || '';
      setProxyCompanyForm((prev: any) => ({
        nombre: proxyEmpresa.nombre || proxyEmpresa.razonSocial || '',
        rfc: proxyEmpresa.rfc || '',
        correo: proxyEmpresa.email || proxyEmpresa.correo || '',
        telefono: proxyEmpresa.telefono || '',
        cveEstados: proxyEmpresa.cveEstados || 30,
        cveMunicipios: proxyEmpresa.cveMunicipios || 1,
        cveLocalidad: proxyEmpresa.cveLocalidad || 1,
        estado: prev?.cp === nextCp ? (prev?.estado || '') : '',
        municipio: prev?.cp === nextCp ? (prev?.municipio || '') : '',
        colonia: prev?.cp === nextCp ? (prev?.colonia || '') : '',
        direccion: proxyEmpresa.direccion || '',
        numExterior: proxyEmpresa.numExterior || '',
        cp: nextCp,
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
      }));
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
      numExterior: proxyCompanyForm.numExterior || '',
      codigoPostal: proxyCompanyForm.cp || '',
      cveActividad: Number(proxyCompanyForm.cveActividad) || 1,
      cveNoTrab: Number(proxyCompanyForm.cveNoTrab) || 1,
      psServicio: proxyCompanyForm.contactoNombre || '',
      puestoPSS: proxyCompanyForm.contactoPuesto || '',
      entrevistador: proxyCompanyForm.entrevistador || '',
      puestoEntr: proxyCompanyForm.entrevistaPuesto || '',
      horarioEntr: proxyCompanyForm.horarioEntrevista || '',
      diaEntr: proxyCompanyForm.diasEntrevista || '',
      folioSIISNE: proxyCompanyForm.folioSIISNE || '',
      publicarBUE: proxyEmpresa?.publicarBUE ?? false
    };

    try {
      const empresaId = proxyEmpresa.id || proxyEmpresa.cveEmpresa;
      await api.updateCompanyProfile(token, empresaId, payload);
      setProxyCompanySuccess(true);
      setTimeout(() => setProxyCompanySuccess(false), 4000);
      const updated = await api.getCompanyProfileById(token, empresaId);
      setProxyEmpresa(updated);
      toast.success('Expediente de la empresa actualizado correctamente.');
    } catch (err: any) {
      alert(err.message || "Error al actualizar la empresa.");
    }
  };

  const handleCambiarCertificacionVacante = async (v: any, newStatus: number) => {
    setOpenCertMenuKey(null);
    const vacId = Number(v.id || v.cveVacante);
    if (!vacId || !token) return;

    const config =
      newStatus === 8
        ? {
            title: '¿Certificar oferta para BUET?',
            html: `<p class="text-sm text-slate-600">La vacante <strong>${v.puestoOfrecido || `#${vacId}`}</strong> será certificada para <strong>BUET (Estatus 8)</strong> y registrada en el Buzón BUET, habilitando su Código QR y Distintivo Digital.</p>`,
            confirmText: 'Sí, certificar BUET',
            toastMsg: 'Oferta certificada para BUET (Sello Oficial · Estatus 8).',
          }
        : newStatus === 7
          ? {
              title: '¿Certificar como Solo Colocación?',
              html: `<p class="text-sm text-slate-600">La vacante <strong>${v.puestoOfrecido || `#${vacId}`}</strong> quedará marcada como <strong>Solo Colocación SNE (Estatus 7)</strong> para vinculación exclusiva por consejero.</p>`,
              confirmText: 'Sí, Solo Colocación',
              toastMsg: 'Oferta certificada como Solo Colocación (Estatus 7).',
            }
          : newStatus === 9
            ? {
                title: '¿Certificar para Bolsa Interna?',
                html: `<p class="text-sm text-slate-600">La vacante <strong>${v.puestoOfrecido || `#${vacId}`}</strong> quedará certificada para <strong>Bolsa Interna SIVILAB (Estatus 9)</strong>.</p>`,
                confirmText: 'Sí, Bolsa Interna',
                toastMsg: 'Oferta certificada para Bolsa Interna (Estatus 9).',
              }
            : {
                title: '¿Revocar certificación de la oferta?',
                html: `<p class="text-sm text-slate-600">La vacante <strong>${v.puestoOfrecido || `#${vacId}`}</strong> perderá su certificación actual y regresará a <strong>Estatus 1 (Vigente)</strong>.</p>`,
                confirmText: 'Sí, revocar certificación',
                toastMsg: 'Certificación revocada. La oferta regresó a Estatus 1 (Vigente).',
              };

    const confirm = await Swal.fire({
      title: config.title,
      html: config.html,
      icon: newStatus === 1 ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonColor: newStatus === 1 ? '#be123c' : '#235b4e',
      cancelButtonColor: '#64748b',
      confirmButtonText: config.confirmText,
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    setCertifyingVacancyId(vacId);
    try {
      const willPublish = newStatus === 8;
      await api.updateOfertaEstatus(token, vacId, newStatus, willPublish);
      toast.success(config.toastMsg);
      const targetEmpId = proxyEmpresa?.id || proxyEmpresa?.cveEmpresa;
      if (targetEmpId) {
        const freshVacancies = await api.getEmpresaVacantesById(token, targetEmpId);
        if (Array.isArray(freshVacancies)) {
          setProxyEmpresaVacancies(freshVacancies);
          return;
        }
      }
      setProxyEmpresaVacancies((prev: any[]) =>
        prev.map((item: any) => (Number(item.id || item.cveVacante) === vacId ? { ...item, estatus: newStatus, publicarBUE: willPublish } : item))
      );
    } catch (err: any) {
      toast.error(err?.message || 'No se pudo actualizar la certificación de la vacante.');
    } finally {
      setCertifyingVacancyId(null);
    }
  };

  const handleCambiarCertificacionEmpresa = async (
    empresa: any,
    tipo: 'BUET' | 'BOLSA_INTERNA' | 'REVOCAR'
  ) => {
    setOpenCertMenuKey(null);
    const empId = Number(empresa?.id || empresa?.cveEmpresa || 0);
    if (!empId) return;

    const nextPublicarBUE = tipo === 'BUET';
    const nextCertTipo = tipo === 'REVOCAR' ? null : tipo;

    setCertifyingEmpresaId(empId);
    try {
      await api.verificarEmpresa(token, empId, nextPublicarBUE, tipo);
      toast.success(
        tipo === 'BUET'
          ? `Empresa "${empresa.nombre || empresa.razonSocial}" certificada en BUET.`
          : tipo === 'BOLSA_INTERNA'
            ? `Empresa "${empresa.nombre || empresa.razonSocial}" certificada en Bolsa Interna.`
            : `Certificación de "${empresa.nombre || empresa.razonSocial}" revocada.`
      );
      setProxyEmpresa((prev: any) =>
        prev && Number(prev.id || prev.cveEmpresa) === empId
          ? { ...prev, publicarBUE: nextPublicarBUE, certificacionTipo: nextCertTipo }
          : prev
      );
      setProxyEmpresaVacancies((prev: any[]) =>
        prev.map((v: any) =>
          Number(v.cveEmpresa || v.empresa?.id || empId) === empId
            ? {
                ...v,
                empresaVerificada: nextPublicarBUE,
                empresaCertificacionTipo: nextCertTipo,
                empresa: v.empresa
                  ? { ...v.empresa, publicarBUE: nextPublicarBUE, certificacionTipo: nextCertTipo }
                  : v.empresa
              }
            : v
        )
      );
    } catch (err: any) {
      toast.error(err?.message || 'Error al actualizar la certificación de la empresa.');
    } finally {
      setCertifyingEmpresaId(null);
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
    if (v.origenBuet) return { bg: 'bg-indigo-100', text: 'text-indigo-900 font-black border-indigo-300', label: 'Origen: BUET' };
    if (v.estatus === 8 || v.publicarBUE) return { bg: 'bg-gradient-to-r from-amber-100 to-yellow-100', text: 'text-amber-950 font-black border-amber-300', label: 'Verificada BUET' };
    if (v.estatus === 7) return { bg: 'bg-blue-100', text: 'text-blue-900 font-bold border-blue-300', label: 'Solo Colocación' };
    if (v.estatus === 9) return { bg: 'bg-emerald-100', text: 'text-[#13322e] font-bold border-emerald-300', label: 'Bolsa Interna' };
    if (v.estatus === 4) return { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Vencida' };
    if (v.estatus === 5) return { bg: 'bg-green-100', text: 'text-green-800', label: 'Colocada' };
    if (v.estatus === 6) return { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Privada' };
    if (v.estatus === 3) return { bg: 'bg-red-100', text: 'text-red-700', label: 'Cancelada' };
    if (v.estatus === 2) return { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Cerrada' };
    if (v.estatus !== 1 && v.estatus !== 7 && v.estatus !== 8 && v.estatus !== 9 && v.estatus !== null && v.estatus !== undefined) return { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Inactiva' };
    const targetVacId = Number(v.id || v.cveVacante);
    const placedCount = proxyEmpresaApplicants.filter((a: any) => Number(a.vacante?.id || a.vacante?.cveVacante || a.cveVacante) === targetVacId && (a.colocado === 'S' || a.status === 4)).length;
    const matchedApplicantsCount = proxyEmpresaApplicants.filter((a: any) => Number(a.vacante?.id || a.vacante?.cveVacante || a.cveVacante) === targetVacId).length;
    const applicantCount = matchedApplicantsCount > 0 ? matchedApplicantsCount : (v.postuladosCount ?? 0);
    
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
    <div className="space-y-5 sm:space-y-8 animate-fade-in gob-card p-3 sm:p-6 md:p-8 bg-white text-left">
      <div className="pb-6 border-b border-gob-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#545454]">Bandeja de Atención</h2>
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
            className="bg-[#9f2241] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> Finalizar Sesión Activa
          </button>
        )}
      </div>

      {/* Expediente Buscador Modal */}
      {showExpedienteModal && (selectedExpedienteBuscador || proxyBuscador) && (!(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') || Boolean(selectedExpedienteBuscador)) && (
        <ExpedienteBuscadorModal
          token={token || ''}
          buscadorId={selectedExpedienteBuscador ? selectedExpedienteBuscador.id : (proxyBuscador.id || proxyBuscador.cveSolicitante)}
          buscadorNombre={selectedExpedienteBuscador ? selectedExpedienteBuscador.nombre : `${proxyBuscador.nombre} ${proxyBuscador.paterno} ${proxyBuscador.materno || ''}`}
          fromCitadosEventos={expedienteFromCitadosEventos}
          onBuscadorStatusChanged={() => {
            if (seguimientoFilterMonth) {
              loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, seguimientoFilterOffice, seguimientoFilterMonth);
            }
          }}
          onClose={() => {
            setShowExpedienteModal(false);
            setSelectedExpedienteBuscador(null);
            setExpedienteFromCitadosEventos(false);
          }}
        />
      )}

      {/* Registrar Llamada Expediente Modal */}
      {showRegistrarLlamadaExpediente && proxyBuscador && !(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') && (
        <RegistrarLlamadaExpedienteModal
          token={token || ''}
          solicitanteId={proxyBuscador.id || proxyBuscador.cveSolicitante}
          candidatoNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
          candidatoCurp={proxyBuscador.curp}
          candidatoTelefono={proxyBuscador.telefono}
          candidatoEmail={proxyBuscador.email}
          onClose={() => setShowRegistrarLlamadaExpediente(false)}
          onLlamadaRegistrada={() => {
            showToast('Llamada Registrada', 'La llamada se registró correctamente como atención libre en el expediente.');
          }}
        />
      )}

      {/* Inhabilitar Expediente Modal */}
      {showInhabilitarModal && proxyBuscador && !(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') && (
        <InhabilitarExpedienteModal
          token={token || ''}
          solicitanteId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
          buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
          candidatoNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
          buscadorNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
          candidatoCurp={proxyBuscador.curp}
          candidatoTelefono={proxyBuscador.telefono}
          candidatoEmail={proxyBuscador.email}
          onClose={() => setShowInhabilitarModal(false)}
          onInhabilitado={async () => {
            setProxyBuscador((prev: any) => prev ? { ...prev, estatus: 'I', statusAlta: 'I' } : prev);
            const sId = proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio;
            if (sId) {
              try {
                const p = await api.getBuscadorProfileById(token, sId);
                if (p) setProxyBuscador((prev: any) => ({ ...prev, ...p }));
              } catch {}
            }
            showToast('Expediente Inhabilitado', 'El candidato ha sido inhabilitado y su seguimiento concluido.');
          }}
        />
      )}

      {/* Apertura de Expediente Modal */}
      {showAperturaModal && proxyBuscador && !(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') && (
        <AperturaExpedienteModal
          token={token || ''}
          solicitanteId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
          buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
          candidatoNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
          buscadorNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
          candidatoCurp={proxyBuscador.curp}
          candidatoTelefono={proxyBuscador.telefono}
          candidatoEmail={proxyBuscador.email}
          onClose={() => setShowAperturaModal(false)}
          onExpedienteAbierto={async () => {
            setProxyBuscador((prev: any) => prev ? { ...prev, estatus: 'A', statusAlta: 'A' } : prev);
            const sId = proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio;
            if (sId) {
              try {
                const p = await api.getBuscadorProfileById(token, sId);
                if (p) setProxyBuscador((prev: any) => ({ ...prev, ...p }));
              } catch {}
            }
            showToast('Expediente Reactivado', 'El expediente ha sido reactivado exitosamente con apertura formal.');
          }}
        />
      )}

        <div className="space-y-6">
          {/* Menú de Pestañas Superiores (Tabstrip Premium) */}
          <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-2 items-center justify-start">
              <button
                onClick={() => setConsejeroTab('dashboard')}
                className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 ${
                  consejeroTab === 'dashboard'
                    ? 'bg-gradient-to-r from-[#bc955c] to-[#d4af37] text-white shadow-md transform scale-[1.02]'
                    : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#bc955c]'
                }`}
              >
                <Award className={`w-4 h-4 ${consejeroTab === 'dashboard' ? 'text-white' : 'text-slate-400'}`} />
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
              className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 ${
                consejeroTab === 'agenda'
                  ? 'bg-[#009887] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#009887]'
              }`}
            >
              <Calendar className={`w-4 h-4 ${consejeroTab === 'agenda' ? 'text-white' : 'text-slate-400'}`} />
              Bandeja de Citas
            </button>
            
            <button
              onClick={() => {
                setConsejeroTab('gestion');
                setConsejeroSubView('menu');
                handleSearchBuscadores('');
                handleSearchEmpresas('');
              }}
              className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 ${
                consejeroTab === 'gestion'
                  ? 'bg-gradient-to-r from-[#4a90e2] to-[#357abd] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#4a90e2]'
              }`}
            >
              <FolderOpen className={`w-4 h-4 ${consejeroTab === 'gestion' ? 'text-white' : 'text-slate-400'}`} />
              Gestión de Expedientes
            </button>

            <button
              type="button"
              onClick={() => setConsejeroTab('ofertas-vigentes')}
              className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                consejeroTab === 'ofertas-vigentes'
                  ? 'bg-[#235b4e] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#235b4e]'
              }`}
              title="Consultar ofertas vigentes ordenadas por próximas a vencer"
            >
              <Briefcase className={`w-4 h-4 ${consejeroTab === 'ofertas-vigentes' ? 'text-white' : 'text-slate-400'}`} />
              Ofertas Vigentes
            </button>
            

            {(activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER') || hasPermission('PANEL_CALL_CENTER')) && (
              <button
                onClick={() => setConsejeroTab('prospectos')}
                className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 ${
                  consejeroTab === 'prospectos'
                    ? 'bg-[#c90166] text-white shadow-md transform scale-[1.02]'
                    : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#c90166]'
                }`}
              >
                <Phone className={`w-4 h-4 ${consejeroTab === 'prospectos' ? 'text-white' : 'text-slate-400'}`} />
                Prospectos
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setConsejeroTab('seguimiento');
                if (seguimientoMainTab === 'notificaciones') {
                  setSeguimientoMainTab('buscadores');
                }
              }}
              className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                consejeroTab === 'seguimiento' && seguimientoMainTab !== 'notificaciones'
                  ? 'bg-[#c90166] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#c90166]'
              }`}
            >
              <Activity className={`w-4 h-4 ${consejeroTab === 'seguimiento' && seguimientoMainTab !== 'notificaciones' ? 'text-white' : 'text-slate-400'}`} />
              Seguimiento
            </button>

            <button
              type="button"
              onClick={() => {
                setConsejeroTab('seguimiento');
                setSeguimientoMainTab('notificaciones');
              }}
              className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                consejeroTab === 'seguimiento' && seguimientoMainTab === 'notificaciones'
                  ? 'bg-[#d3c2b4] text-[#545454] shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#545454]'
              }`}
            >
              <Bell className={`w-4 h-4 ${consejeroTab === 'seguimiento' && seguimientoMainTab === 'notificaciones' ? 'text-[#545454]' : 'text-slate-400'}`} />
              Notificaciones
              {(notifResumen.totalAlertas + notifResumen.notificacionesNoLeidas) > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-normal transition-all ${
                  consejeroTab === 'seguimiento' && seguimientoMainTab === 'notificaciones'
                    ? 'bg-[#009887] text-white shadow-xs'
                    : 'bg-rose-600 text-white animate-pulse'
                }`}>
                  {(notifResumen.totalAlertas + notifResumen.notificacionesNoLeidas) > 99 ? '99+' : (notifResumen.totalAlertas + notifResumen.notificacionesNoLeidas)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowHistorialCarterasModal(true)}
              className="relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 cursor-pointer bg-transparent text-slate-700 hover:bg-slate-100 hover:text-[#17463b] border border-slate-200 shadow-2xs"
              title="Consultar historial de carteras compartidas con empresas, regenerar PDF o imprimir"
            >
              <Share2 className="w-4 h-4 text-[#17463b]" />
              <span>Carteras Compartidas</span>
              {carterasHistory.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#17463b] text-white shadow-xs">
                  {carterasHistory.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowWhatsAppPanel(true)}
              className="relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 cursor-pointer bg-emerald-50 text-[#235b4e] hover:bg-emerald-100 border border-emerald-300 shadow-2xs"
              title="Abrir plantillas de WhatsApp para contactar candidatos y empresas"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <span>Plantillas WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSolicitudesEmpresaModal(true)}
              className="relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 cursor-pointer bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-300 shadow-2xs"
              title="Ver empresas registradas desde el formulario exprés (/publicar-oferta)"
            >
              <Building2 className="w-4 h-4 text-amber-700" />
              <span>Empresas Exprés</span>
              {nuevasSolicitudesEmpresaCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black">
                  {nuevasSolicitudesEmpresaCount}
                </span>
              )}
            </button>
          </div>


          {/* TAB CONTENT */}
          <div className="mt-8">
            {consejeroTab === 'dashboard' ? (
              <ConsejeroDashboard />
            ) : consejeroTab === 'agenda' ? (
            /* Citas Programadas View */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
              {/* List of Citas */}
              <div className="lg:col-span-2 bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4">
                <div className="border-b border-gob-border pb-3 flex justify-between items-center flex-wrap gap-2">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#009887]" />
                    Citas Programadas de Orientación Laboral
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowNewBuscadorModal(true)}
                    className="bg-gradient-to-r from-[#009887] to-[#005e54] hover:from-[#007063] hover:to-[#004d45] text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-sm hover:shadow-md transition-all shrink-0 transform hover:scale-[1.02]"
                    title="Registrar nuevo candidato en el sistema"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nuevo Candidato
                  </button>
                </div>

                {/* FILTERS BAR DE BANDEJA DE CITAS */}
                <div className="bg-white p-4 rounded-xl border border-gob-border shadow-xs space-y-3 text-xs text-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-md bg-[#009887]/10 text-[#009887]">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-xs">Filtro de Citas por Fecha</h4>
                        <p className="text-[10px] text-slate-500">
                          {citasFilterDateStart || citasFilterDateEnd ? (
                            <>
                              Rango: <span className="font-semibold text-slate-700">{citasFilterDateStart || 'Inicio'}</span> al <span className="font-semibold text-slate-700">{citasFilterDateEnd || 'Fin'}</span>
                            </>
                          ) : (
                            <span className="font-semibold text-emerald-700">Mostrando todo el historial de citas</span>
                          )}
                          {' '}&bull; <span className="font-bold text-[#009887]">{counselorAppointments ? counselorAppointments.length : 0}</span> citas encontradas
                        </p>
                      </div>
                    </div>

                    {/* Presets Rápidos */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleQuickFilter('today')}
                        className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                          isCitasTodayActive
                            ? 'bg-[#009887] text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'
                        }`}
                        title="Ver citas de hoy"
                      >
                        Hoy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickFilter('week')}
                        className="px-3 py-1 text-[11px] font-bold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 transition-all cursor-pointer"
                        title="Ver citas de esta semana"
                      >
                        Esta Semana
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickFilter('month')}
                        className="px-3 py-1 text-[11px] font-bold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 transition-all cursor-pointer"
                        title="Ver citas de este mes"
                      >
                        Este Mes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickFilter('all')}
                        className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                          isCitasAllActive
                            ? 'bg-[#009887] text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'
                        }`}
                        title="Ver todas las citas sin filtro de fecha"
                      >
                        Ver Todas
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 items-end">
                    {/* Office Filter */}
                    {(userInfo?.idRol === 1 || userInfo?.rol?.toUpperCase() === 'ADMIN' || userInfo?.rol?.toUpperCase() === 'ADMINISTRADOR' || hasPermission('VER_FILTROS_OFICINA_CONSEJERO')) && (
                      <div className="flex flex-col gap-1 min-w-[180px] flex-1">
                        <label className="font-bold text-slate-600 uppercase tracking-wider text-[10px]">Filtrar por Oficina</label>
                        <select
                          value={citasFilterOffice}
                          onChange={(e) => setCitasFilterOffice(Number(e.target.value))}
                          className="bg-[#f5f5f7] border border-gob-border rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800"
                        >
                          <option value="0">Todas las oficinas</option>
                          {centrosAtencion?.map((centro: any) => (
                            <option key={centro?.id} value={centro?.id}>
                              {centro?.nombre || `Oficina #${centro?.id}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Counselor Filter */}
                    {(userInfo?.idRol === 1 || userInfo?.rol?.toUpperCase() === 'ADMIN' || hasPermission('VER_FILTROS_OFICINA_CONSEJERO') || hasPermission('VER_FILTRO_CANALIZADAS')) && (
                      <div className="flex flex-col gap-1 min-w-[200px] flex-1">
                        <label className="font-bold text-slate-600 uppercase tracking-wider text-[10px]">Filtrar por Consejero</label>
                        <select
                          value={citasFilterConsejero !== undefined ? citasFilterConsejero : (userInfo?.idRol === 1 ? 0 : userInfo?.id ?? 0)}
                          onChange={(e) => setCitasFilterConsejero(Number(e.target.value))}
                          className="bg-[#f5f5f7] border border-gob-border rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800"
                        >
                          {(userInfo?.idRol === 1 || hasPermission('VER_FILTROS_OFICINA_CONSEJERO')) && (
                            <option value="0">Todos los Consejeros</option>
                          )}
                          {consejerosListFilter?.map((c: any) => (
                            <option key={c?.id} value={c?.id}>
                              {c?.nombre || `Consejero #${c?.id}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Check / Toggle Mis Canalizadas */}
                    {(hasPermission('VER_FILTRO_CANALIZADAS') || activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER') || userInfo?.idRol === 1) && (
                      <div className="flex flex-col gap-1 shrink-0">
                        <label className="font-bold text-slate-600 uppercase tracking-wider text-[10px]">Tipo de Citas</label>
                        <div className="flex items-center gap-1 bg-[#f5f5f7] p-1 rounded-lg border border-gob-border">
                          <button
                            type="button"
                            onClick={() => setCitasFilterSoloCanalizadas(false)}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                              !citasFilterSoloCanalizadas
                                ? 'bg-[#009887] text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-800'
                            }`}
                            title="Ver citas asignadas y generadas"
                          >
                            Todas
                          </button>
                          <button
                            type="button"
                            onClick={() => setCitasFilterSoloCanalizadas(true)}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                              citasFilterSoloCanalizadas
                                ? 'bg-[#c90166] text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-800'
                            }`}
                            title="Ver únicamente citas canalizadas o generadas por el usuario"
                          >
                            Mis Canalizadas
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Date Range filters */}
                    <div className="flex flex-col gap-1 min-w-[140px] flex-1">
                      <label className="font-bold text-slate-600 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" /> Desde
                      </label>
                      <input
                        type="date"
                        value={citasFilterDateStart}
                        onChange={(e) => setCitasFilterDateStart(e.target.value)}
                        className="bg-[#f5f5f7] border border-gob-border rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] w-full text-slate-800"
                      />
                    </div>

                    <div className="flex flex-col gap-1 min-w-[140px] flex-1">
                      <label className="font-bold text-slate-600 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" /> Hasta
                      </label>
                      <input
                        type="date"
                        value={citasFilterDateEnd}
                        onChange={(e) => setCitasFilterDateEnd(e.target.value)}
                        className="bg-[#f5f5f7] border border-gob-border rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] w-full text-slate-800"
                      />
                    </div>

                    {/* Clear filters button */}
                    <button
                      type="button"
                      onClick={() => {
                        setCitasFilterOffice(0);
                        setCitasFilterConsejero(undefined);
                        setCitasFilterSoloCanalizadas(false);
                        setCitasFilterDateStart('');
                        setCitasFilterDateEnd('');
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3.5 py-2 rounded-lg transition-all cursor-pointer text-xs flex items-center gap-1.5 border border-slate-200 shrink-0"
                      title="Limpiar filtros"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Limpiar
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {counselorAppointments && counselorAppointments.length > 0 ? (
                    counselorAppointments.map((app: any) => (
                      <div key={app.id} className="bg-white rounded-lg border border-gob-border hover:border-[#4a90e2] hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden">
                        
                        {/* Header: Name and Status */}
                        <div className="p-3 sm:p-4 pb-0 flex flex-wrap justify-between items-start gap-2 sm:gap-4">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-slate-800 font-sans text-sm sm:text-base flex items-center gap-1.5 break-words">
                              <User size={16} className="text-[#bc955c] shrink-0" />
                              <span>{app.buscador?.nombre} {app.buscador?.paterno || ''} {app.buscador?.materno || ''}</span>
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              <span className="text-xs text-slate-500 font-mono bg-slate-50 px-2 py-0.5 rounded border border-slate-200 break-all">CURP: {app.buscador?.curp}</span>
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#f5f5f7] text-slate-600 border border-slate-200 shadow-xs">
                                {app.tipoCita}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-1.5 shrink-0">
                            {/* Status Badge */}
                            {app.estatus === 'Atendido' ? (
                              <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 uppercase tracking-wider shadow-sm flex items-center gap-1">
                                <CheckCircle2 size={12} /> Atendido
                              </span>
                            ) : app.estatus === 'Cancelado' || app.estatus === 'Cancelada' ? (
                              <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-rose-50 text-rose-700 rounded-full border border-rose-200 uppercase tracking-wider shadow-sm flex items-center gap-1">
                                <XCircle size={12} /> Cancelada
                              </span>
                            ) : app.estatus === 'Eliminada' || app.estatus === 'Eliminado' ? (
                              <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-slate-100 text-slate-700 rounded-full border border-slate-300 uppercase tracking-wider shadow-sm flex items-center gap-1">
                                <Trash2 size={12} /> Eliminada
                              </span>
                            ) : (
                              <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-amber-50 text-amber-700 rounded-full border border-amber-200 uppercase tracking-wider shadow-sm flex items-center gap-1">
                                <Clock size={12} /> {app.estatus || 'Pendiente'}
                              </span>
                            )}
                            <span className="text-[10px] font-bold text-[#9f2241] font-mono flex items-center gap-1 mt-0.5">
                              <Clock size={10} /> {app.hora}
                            </span>
                          </div>
                        </div>

                        {/* Content Body */}
                        <div className="p-4 pt-3 flex-1 flex flex-col gap-3">
                          <div className="flex flex-wrap gap-4 text-[11px]">
                            {app.consejero && (
                              <div className="flex flex-col">
                                <span className="text-slate-400 uppercase font-bold text-[9px]">Asignado a</span>
                                <span className="text-slate-700 font-medium">{app.consejero.nombre} {app.consejero.email ? <span className="text-slate-400">({app.consejero.email})</span> : null}</span>
                              </div>
                            )}
                            {(app.creadoPor?.nombre || (app.consejeroEnvio && app.consejeroEnvio !== 'Sistema')) && (
                              <div className="flex flex-col">
                                <span className="text-amber-600 uppercase font-bold text-[9px]">Generado / Canalizado por</span>
                                <span className="text-amber-800 font-semibold">{app.creadoPor?.nombre || app.consejeroEnvio}</span>
                              </div>
                            )}
                            <div className="flex flex-col">
                              <span className="text-slate-400 uppercase font-bold text-[9px]">Fecha programada</span>
                              <span className="text-slate-700 font-medium flex items-center gap-1">
                                <Calendar size={12} className="text-slate-400" /> {new Date(app.fecha).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          {app.observaciones && (
                            <div className="bg-amber-50/50 border border-amber-200/60 p-3 rounded-md text-[11px] text-slate-700 font-sans shadow-xs mt-1">
                              <span className="text-amber-800 font-bold not-italic mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                                <FileText size={12} /> Observaciones de seguimiento
                              </span>
                              {renderObservacionHtml(app.observaciones)}
                            </div>
                          )}
                        </div>

                        {/* Footer Action Bar */}
                        <div className="bg-slate-50/80 px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              const consejeroName = app.consejero?.nombre || userInfo?.nombre || userInfo?.userName || 'Consejero(a) Laboral';
                              const seeker = app.buscador;
                              setFormatoAtencionSessionData({
                                cveAtencion: app.id || app.cveAtencion || 'CITA-' + app.id,
                                fecha: app.fecha || new Date().toISOString(),
                                hora: app.hora || '',
                                observacion: cleanTextSnippet(app.observaciones) || 'Atención personalizada y orientación laboral brindada a la persona buscadora de empleo conforme a los protocolos institucionales del Servicio Nacional de Empleo.',
                                consejero: consejeroName,
                                consejeroCargo: 'Consejero(a) de Empleo y Vinculación Laboral',
                                buscadorId: seeker?.id,
                                buscadorNombre: seeker ? `${seeker.nombre || ''} ${seeker.paterno || ''} ${seeker.materno || ''}`.trim() : 'Persona Buscadora de Empleo',
                                curp: seeker?.curp,
                                folio: seeker?.folio || `CITA-${app.id || '001'}`,
                                telefono: seeker?.telefono,
                                email: seeker?.email,
                                unidadOperativa: centrosAtencion?.find((c: any) => c.id === app.cveUnOperativa || c.id === userInfo?.cveUnOperativa)?.nombre || 'Servicio Nacional de Empleo Chiapas',
                                tipoCita: app.tipoCita || app.programa || 'Atención Ciudadana y Vinculación'
                              });
                              setShowFormatoAtencionSessionModal(true);
                            }}
                            className="bg-white text-[#235b4e] hover:bg-[#235b4e] hover:text-white border border-[#235b4e]/50 hover:border-[#235b4e] transition-all px-3 py-1.5 rounded-md flex items-center gap-1.5 shadow-xs cursor-pointer"
                            title="Ver / Imprimir Formato de Atención"
                          >
                            <Printer size={14} />
                            <span className="text-[10px] uppercase font-bold tracking-wider">Formato Atención</span>
                          </button>

                          <button
                            onClick={() => {
                              setSelectedCitaExpediente(app);
                              setShowCitaExpedienteModal(true);
                            }}
                            className="bg-white text-[#bc955c] hover:bg-[#bc955c] hover:text-white border border-[#bc955c]/50 hover:border-[#bc955c] transition-all px-4 py-1.5 rounded-md flex items-center gap-1.5 shadow-xs"
                            title="Ver Expediente de la Cita"
                          >
                            <FileText size={14} />
                            <span className="text-[10px] uppercase font-bold tracking-wider">Expediente</span>
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => app.buscador?.id && handleNavigateToManageBuscador(app.buscador.id)}
                            className="bg-white border border-[#4a90e2]/50 text-[#4a90e2] hover:bg-[#4a90e2] hover:text-white font-bold text-[10px] uppercase tracking-wider px-4 py-1.5 rounded-md transition-all flex items-center gap-1.5 shadow-xs"
                          >
                            Gestionar
                          </button>
                          
                          {app.estatus !== 'Atendido' && app.estatus !== 'Cancelado' && app.estatus !== 'Cancelada' && app.estatus !== 'Eliminada' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCancelarCita(app.id)}
                                className="bg-white border border-rose-300 text-rose-600 hover:bg-rose-50 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-md transition-all flex items-center gap-1 shadow-xs"
                                title="Cancelar Cita"
                              >
                                <XCircle size={14} /> Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEliminarCita(app.id)}
                                className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-md transition-all flex items-center gap-1 shadow-xs"
                                title="Eliminar Cita"
                              >
                                <Trash2 size={14} /> Eliminar
                              </button>
                              <button
                                onClick={() => handleStartAttention(app.buscador.id, app.id)}
                                className="bg-gradient-to-r from-[#4a90e2] to-[#357abd] hover:from-[#357abd] hover:to-[#286090] text-white font-bold text-[10px] uppercase tracking-wider px-4 py-1.5 rounded-md transition-all shadow-sm flex items-center gap-1.5 border border-transparent"
                              >
                                Iniciar Atención <ChevronRight size={14} />
                              </button>
                            </>
                          )}

                          {(app.estatus === 'Cancelado' || app.estatus === 'Cancelada') && (
                            <button
                              type="button"
                              onClick={() => handleEliminarCita(app.id)}
                              className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-md transition-all flex items-center gap-1 shadow-xs"
                              title="Eliminar Cita"
                            >
                              <Trash2 size={14} /> Eliminar
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic text-center py-8 bg-white border border-dashed rounded">
                      No hay citas programadas para este rango.
                    </p>
                  )}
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
                      className="bg-gradient-to-r from-[#009887] to-[#c90166] h-full transition-all duration-500"
                      style={{
                        width: `${counselorAppointments.length > 0 
                          ? (counselorAppointments.filter((a: any) => a.estatus === 'Atendido').length / counselorAppointments.length) * 100 
                          : 0}%`
                      }}
                    />
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-500 uppercase text-[10px] font-bold">Citas Restantes</span>
                    <span className="text-[#c90166] font-bold font-mono">
                      {counselorAppointments.filter((a: any) => a.estatus !== 'Atendido').length} por atender
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowNewBuscadorModal(true)}
                      className="w-full bg-gradient-to-r from-[#009887] to-[#005e54] hover:from-[#007063] hover:to-[#004d45] text-white font-bold text-[10px] uppercase tracking-wider py-2.5 px-3 rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Registrar nuevo candidato en el sistema"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Nuevo Candidato
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : consejeroTab === 'asignar' ? (
            /* Asignación de Citas View */
            <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-6 animate-fade-in text-slate-800">
              <div className="border-b border-gob-border pb-3">
                <h3 className="text-sm font-bold text-[#009887] uppercase tracking-wider flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#009887]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Asignación de Nueva Cita a Consejero
                </h3>
                <p className="text-[10px] text-slate-500 mt-1">Busque un candidato y programe su cita asignándola a un orientador de empleo.</p>
              </div>

              <form onSubmit={handleCreateCitaSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-semibold">
                {/* Buscar Solicitante */}
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-slate-500 uppercase text-[10px]">Buscar Solicitante de Empleo</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={buscadorSearch}
                      onChange={(e) => handleSearchBuscadores(e.target.value)}
                      className="w-full p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-850 bg-white font-medium"
                      placeholder="Escriba Nombre, CURP o Folio para buscar..."
                    />
                    
                    {buscadorSearchResults.length > 0 && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border border-gob-border rounded shadow-lg max-h-48 overflow-y-auto z-50">
                        {buscadorSearchResults.map((seeker: any) => (
                          <button
                            key={seeker?.id}
                            type="button"
                            onClick={() => {
                              setCitaForm({ ...citaForm, buscadorId: seeker?.id });
                              handleSearchBuscadores(`${seeker?.nombre || ''} ${seeker?.paterno || ''} ${seeker?.materno || ''} (${seeker?.curp || ''})`.trim());
                              setBuscadorSearchResults([]);
                            }}
                            className="w-full text-left p-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0 text-slate-700 transition-colors text-xs flex flex-col gap-0.5 cursor-pointer"
                          >
                            <span className="font-bold">{seeker?.nombre || 'Buscador'} {seeker?.paterno || ''} {seeker?.materno || ''}</span>
                            <span className="text-[10px] text-slate-500 font-mono">CURP: {seeker?.curp} | Folio: {seeker?.folio || seeker?.cveSolicitante || seeker?.id}</span>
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
                          onClick={() => handleNavigateToManageBuscador(citaForm.buscadorId)}
                          className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-[9px] uppercase px-2.5 py-1 rounded transition-all cursor-pointer"
                        >
                          Gestionar
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCitaForm({ ...citaForm, buscadorId: 0 });
                          handleSearchBuscadores('');
                        }}
                        className="text-emerald-700 hover:text-emerald-950 font-bold underline cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  )}
                </div>

                {/* 1. Centro de Atención */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">Centro de Atención</label>
                  <select 
                    value={citaForm.cveUnOperativa}
                    onChange={(e) => setCitaForm({ ...citaForm, cveUnOperativa: Number(e.target.value) })}
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-medium"
                    required
                  >
                    {centrosAtencion?.map((c: any) => (
                      <option key={c?.id} value={c?.id}>{c?.nombre}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Programa */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">Programa</label>
                  <select 
                    value={citaForm.cveTipoCita}
                    onChange={(e) => setCitaForm({ ...citaForm, cveTipoCita: Number(e.target.value) })}
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-medium"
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
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white font-sans font-medium"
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
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-medium"
                  >
                    {availableCounselors.length > 0 ? (
                      <>
                        <option value="0">-- Seleccione Consejero --</option>
                        {availableCounselors?.map((c: any) => (
                          <option key={c?.id} value={c?.id}>{c?.nombre}</option>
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
                    id="inlineChkEvento"
                    checked={citaForm.chkEvento === 1}
                    onChange={(e) => setCitaForm({ ...citaForm, chkEvento: e.target.checked ? 1 : 0, cveEvento: e.target.checked ? (eventosCitas[0]?.id || 0) : 0 })}
                    className="h-4 w-4 text-[#235b4e] border-gob-border rounded focus:ring-[#235b4e]"
                  />
                  <label htmlFor="inlineChkEvento" className="text-slate-650 font-semibold text-xs">Participa en un evento</label>
                </div>

                {/* 6. Evento */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">Evento</label>
                  <select 
                    value={citaForm.cveEvento || 0}
                    onChange={(e) => setCitaForm({ ...citaForm, cveEvento: Number(e.target.value) })}
                    disabled={citaForm.chkEvento === 0}
                    className={`p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-medium ${
                      citaForm.chkEvento === 0 ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-dashed' : ''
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
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-medium"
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
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-medium"
                    required
                  >
                    {estatusCitas.map((es: any) => (
                      <option key={es.id} value={es.id}>{es.descripcion}</option>
                    ))}
                  </select>
                </div>

                {/* 9. Seguimiento de Atención */}
                <div className="flex flex-col gap-1 md:col-span-2">
                  <label className="text-slate-500 uppercase text-[10px]">Seguimiento de Atención</label>
                  <textarea 
                    value={citaForm.observaciones}
                    onChange={(e) => setCitaForm({ ...citaForm, observaciones: e.target.value })}
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white min-h-[90px] font-sans font-medium"
                    placeholder="Escriba los comentarios o seguimiento..."
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gob-border md:col-span-2 mt-2">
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
                    className="border border-gob-border hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer text-slate-650 bg-white"
                  >
                    Limpiar
                  </button>
                  <button 
                    type="submit"
                    disabled={isCreatingCita}
                    className="bg-[#235b4e] hover:bg-[#1a473d] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm flex items-center gap-2"
                  >
                    {isCreatingCita ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Guardando Cita...</span>
                      </>
                    ) : (
                      'Confirmar y Asignar Cita'
                    )}
                  </button>
                </div>
              </form>
            </div>
          ) : consejeroTab === 'ofertas-vigentes' ? (
              <OfertasVigentesTab
                token={token}
                onInspectOferta={(v) => {
                  handleEditVacancyClick(v);
                  setIsVacancyReadOnly(true);
                }}
              />
          ) : consejeroTab === 'prospectos' && (activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER') || hasPermission('PANEL_CALL_CENTER')) ? (
              <CallCenterProspectosTab 
                token={token} 
                userInfo={userInfo} 
                onNavigateToCandidate={(id) => handleNavigateToManageBuscador(id)}
                onScheduleCita={(nuevoId, candidateData) => {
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
                    observaciones: 'Cita generada tras conversión de prospecto'
                  }));
                  if (candidateName) {
                    handleSearchBuscadores(candidateName);
                  }
                  setConsejeroTab('asignar');
                }}
              />
            ) : consejeroTab === 'seguimiento' ? (
            /* ── SEGUIMIENTO INTEGRAL (BUSCADORES Y OFERTAS) ── */
            <div className="animate-fade-in space-y-6 text-slate-800">
              {/* HEADER DEL MÓDULO */}
              <div className="bg-[#f5f5f7] p-4 rounded-xl border border-gob-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs">
                <div>
                  <h3 className="text-sm font-black text-[#545454] uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#9f2241]" /> MÓDULO DE SEGUIMIENTO INTEGRAL
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                    Supervisión de candidatos vinculados y gestión de ofertas de empleo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, seguimientoFilterOffice, seguimientoFilterMonth, true)}
                  disabled={isLoadingSeguimientoData}
                  className="bg-white border border-gob-border hover:bg-slate-50 text-slate-700 font-bold text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingSeguimientoData ? 'animate-spin text-[#9f2241]' : ''}`} />
                  Actualizar Listados
                </button>
              </div>

              {/* FILTROS DE SEGUIMIENTO */}
              {seguimientoMainTab !== 'notificaciones' && (
                <div className="bg-white p-4 rounded-xl border border-gob-border flex flex-wrap gap-4 items-end text-xs text-slate-800 shadow-xs">
                  {/* Office Filter (Only for Admin) */}
                  {userInfo?.idRol === 1 && (
                    <div className="flex flex-col gap-1.5 min-w-[250px] flex-1">
                      <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Filtrar por Oficina</label>
                      <select
                        value={seguimientoFilterOffice}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setSeguimientoFilterOffice(val);
                          if (seguimientoFilterMonth) {
                            loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, val, seguimientoFilterMonth);
                          }
                        }}
                        className="bg-[#f5f5f7] border border-gob-border rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800 cursor-pointer"
                      >
                        <option value="0">Todas las oficinas</option>
                        {centrosAtencion?.map((centro: any) => (
                          <option key={centro?.id} value={centro?.id}>
                            {centro?.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Month filter */}
                  <div className="flex flex-col gap-1.5 min-w-[180px] flex-1">
                    <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Filtrar por Mes de Atención <span className="text-[#9f2241]">*</span></label>
                    <input
                      type="month"
                      value={seguimientoFilterMonth}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSeguimientoFilterMonth(val);
                        if (val) {
                          loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, seguimientoFilterOffice, val);
                        } else {
                          setSeguimientoBuscadoresList([]);
                          setSeguimientoOfertasList([]);
                        }
                      }}
                      className="bg-[#f5f5f7] border border-gob-border rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800 cursor-pointer w-full"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, seguimientoFilterOffice, seguimientoFilterMonth, true)}
                      className="bg-[#235b4e] hover:bg-[#10312b] text-white font-bold px-4 py-2.5 rounded-lg transition-all cursor-pointer text-xs flex items-center gap-2 shadow-xs"
                    >
                      <Search className="w-3.5 h-3.5" /> Buscar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoFilterOffice(0);
                        setSeguimientoFilterMonth('');
                        setSeguimientoBuscadoresList([]);
                        setSeguimientoOfertasList([]);
                      }}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2.5 rounded-lg transition-all cursor-pointer text-xs"
                    >
                      Limpiar Filtros
                    </button>
                  </div>
                </div>
              )}

              {/* ─── PESTAÑAS PRINCIPALES: BUSCADORES / OFERTAS / NOTIFICACIONES ─── */}
              <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSeguimientoMainTab('buscadores');
                    if (seguimientoFilterMonth) {
                      loadSeguimientoContent('buscadores', seguimientoBuscadoresSubTab, seguimientoOfertasSubTab);
                    }
                  }}
                  className={`flex-1 py-3 px-4 rounded-lg font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
                    seguimientoMainTab === 'buscadores'
                      ? 'bg-[#98989a] text-white shadow-md'
                      : 'text-slate-600 hover:text-slate-800 hover:bg-white/60'
                  }`}
                >
                  <Users className={`w-4 h-4 ${seguimientoMainTab === 'buscadores' ? 'text-white' : 'text-slate-500'}`} />
                  Buscadores
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSeguimientoMainTab('ofertas');
                    if (seguimientoFilterMonth) {
                      loadSeguimientoContent('ofertas', seguimientoBuscadoresSubTab, seguimientoOfertasSubTab);
                    }
                  }}
                  className={`flex-1 py-3 px-4 rounded-lg font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
                    seguimientoMainTab === 'ofertas'
                      ? 'bg-[#8a7249] text-white shadow-md'
                      : 'text-slate-600 hover:text-slate-800 hover:bg-white/60'
                  }`}
                >
                  <Briefcase className={`w-4 h-4 ${seguimientoMainTab === 'ofertas' ? 'text-white' : 'text-slate-500'}`} />
                  Ofertas
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSeguimientoMainTab('notificaciones');
                  }}
                  className={`flex-1 py-3 px-4 rounded-lg font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2.5 cursor-pointer relative ${
                    seguimientoMainTab === 'notificaciones'
                      ? 'bg-gradient-to-r from-[#9f2241] to-[#7f1731] text-white shadow-md'
                      : 'text-slate-600 hover:text-[#9f2241] hover:bg-white/60'
                  }`}
                >
                  <Bell className={`w-4 h-4 ${seguimientoMainTab === 'notificaciones' ? 'text-[#ddc9a3]' : 'text-slate-500'}`} />
                  <span>Notificaciones</span>
                  {notifResumen.totalAlertas > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-normal transition-all ${
                      seguimientoMainTab === 'notificaciones'
                        ? 'bg-[#ddc9a3] text-[#3d321d] shadow-xs'
                        : 'bg-rose-600 text-white animate-pulse'
                    }`}>
                      {notifResumen.totalAlertas > 99 ? '99+' : notifResumen.totalAlertas}
                    </span>
                  )}
                </button>
              </div>

              {/* ─── SUB-PESTAÑAS SEGÚN LA PESTAÑA PRINCIPAL ACTIVA ─── */}
              {seguimientoMainTab === 'buscadores' ? (
                /* SUB-PESTAÑAS BUSCADORES */
                <div className="space-y-4">
                  <div className="flex border-b border-gob-border pb-px gap-2 sm:gap-6 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoBuscadoresSubTab('citados-sin-postulacion');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('buscadores', 'citados-sin-postulacion', seguimientoOfertasSubTab);
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoBuscadoresSubTab === 'citados-sin-postulacion'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Citados sin Postulación
                      {seguimientoFilterMonth && seguimientoBuscadoresSubTab === 'citados-sin-postulacion' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-[#9f2241]/10 text-[#9f2241] rounded-full font-mono">
                          {seguimientoBuscadoresList.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoBuscadoresSubTab('citados-eventos');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('buscadores', 'citados-eventos', seguimientoOfertasSubTab);
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoBuscadoresSubTab === 'citados-eventos'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <CalendarCheck className="w-3.5 h-3.5 text-[#9f2241]" />
                      Citados para Eventos
                      {seguimientoFilterMonth && seguimientoBuscadoresSubTab === 'citados-eventos' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-[#9f2241]/10 text-[#9f2241] rounded-full font-mono">
                          {seguimientoBuscadoresList.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoBuscadoresSubTab('postulados-proceso');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('buscadores', 'postulados-proceso', seguimientoOfertasSubTab);
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoBuscadoresSubTab === 'postulados-proceso'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      Postulados en Proceso
                      {seguimientoFilterMonth && seguimientoBuscadoresSubTab === 'postulados-proceso' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-amber-100 text-amber-800 rounded-full font-mono">
                          {seguimientoBuscadoresList.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoBuscadoresSubTab('postulados-rechazados');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('buscadores', 'postulados-rechazados', seguimientoOfertasSubTab);
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoBuscadoresSubTab === 'postulados-rechazados'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5 text-red-600" />
                      Postulados Rechazados
                      {seguimientoFilterMonth && seguimientoBuscadoresSubTab === 'postulados-rechazados' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-red-100 text-red-800 rounded-full font-mono">
                          {seguimientoBuscadoresList.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoBuscadoresSubTab('postulados-colocados');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('buscadores', 'postulados-colocados', seguimientoOfertasSubTab);
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoBuscadoresSubTab === 'postulados-colocados'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      Postulados Colocados
                      {seguimientoFilterMonth && seguimientoBuscadoresSubTab === 'postulados-colocados' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-emerald-100 text-emerald-800 rounded-full font-mono">
                          {seguimientoBuscadoresList.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* CONTENIDO DE TABLAS SEGÚN SUB-TAB BUSCADORES */}
                  <div className="bg-white rounded-xl border border-gob-border overflow-hidden shadow-sm">
                    {!seguimientoFilterMonth ? (
                      <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-[#9f2241]/10 flex items-center justify-center text-[#9f2241]">
                          <Calendar className="w-6 h-6" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-800">Seleccione el Mes de Atención</h4>
                        <p className="text-xs text-slate-500 max-w-md">
                          Para consultar los registros de seguimiento de buscadores, elija un mes de atención en el filtro superior y presione <strong className="text-slate-700">Buscar</strong>.
                        </p>
                      </div>
                    ) : isLoadingSeguimientoData ? (
                      <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                        <div className="w-8 h-8 border-3 border-[#9f2241] border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-xs font-semibold text-slate-500">Cargando registros de buscadores...</p>
                      </div>
                    ) : seguimientoBuscadoresSubTab === 'citados-sin-postulacion' ? (
                      /* 1. CITADOS SIN POSTULACIÓN */
                      seguimientoBuscadoresList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Orientado</th>
                                <th className="p-3">CURP</th>
                                <th className="p-3">Contacto</th>
                                <th className="p-3">Última Cita de Atención</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoBuscadoresList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-bold text-slate-800 block">{item?.nombre || item?.buscador?.nombre || 'Buscador'} {item?.paterno || item?.buscador?.paterno || ''} {item?.materno || item?.buscador?.materno || ''}</span>
                                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">Folio: {item?.folio || '—'}</span>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-700">{item.curp}</td>
                                  <td className="p-3">
                                    <div className="text-slate-600 font-mono text-[10px] flex items-center gap-1">
                                      <Phone className="w-3 h-3 text-slate-400" /> {item.telefono || '—'}
                                    </div>
                                    <div className="text-slate-400 font-mono text-[10px] mt-0.5 flex items-center gap-1">
                                      <Mail className="w-3 h-3 text-slate-400" /> {item.email || '—'}
                                    </div>
                                  </td>
                                  <td className="p-3 text-slate-600">
                                    {item.ultimaCita ? (
                                      <div>
                                        <span className="font-semibold text-slate-700">{item.ultimaCita.fecha}</span>
                                        <span className="text-[10px] text-slate-500 font-mono ml-1.5">({item.ultimaCita.hora})</span>
                                        <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-green-50 text-green-700 border border-green-200/50 uppercase">{item.ultimaCita.estatus}</span>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400 italic">—</span>
                                    )}
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleNavigateToManageBuscador(item.id)}
                                      className="bg-[#235b4e]/10 hover:bg-[#235b4e]/20 text-[#235b4e] font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Vincular / Gestionar
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay buscadores citados pendientes de postulación.</p>
                      )
                    ) : seguimientoBuscadoresSubTab === 'citados-eventos' ? (
                      /* 1.5 CITADOS PARA EVENTOS */
                      seguimientoBuscadoresList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Orientado</th>
                                <th className="p-3">CURP</th>
                                <th className="p-3">Contacto</th>
                                <th className="p-3">Última Cita de Atención</th>
                                <th className="p-3">Estatus de Seguimiento</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoBuscadoresList.map((item: any) => {
                                const seekerNombre = (item.nombre || item.buscador?.nombre || '').trim();
                                const seekerPaterno = (item.paterno || item.buscador?.paterno || '').trim();
                                const seekerMaterno = (item.materno || item.buscador?.materno || '').trim();
                                const seekerFullName = `${seekerNombre} ${seekerPaterno} ${seekerMaterno}`.trim() || 'Candidato sin nombre';
                                const seekerFolio = item.folio || item.buscador?.folio || '';
                                const seekerCurp = item.curp || item.buscador?.curp || '—';
                                const seekerTel = item.telefono || item.buscador?.telefono || '';
                                const seekerEmail = item.email || item.buscador?.email || '';
                                const seekerId = item.id || item.buscador?.id || item.cveSolicitante;
                                const seekerCita = item.ultimaCita || (item.fechaEnvio ? { fecha: item.fechaEnvio, hora: '', estatus: item.statusDesc || 'Registrado' } : null);

                                return (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-bold text-slate-800 block">{seekerFullName}</span>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-[10px] text-slate-400 font-mono">Folio: {seekerFolio || '—'}</span>
                                      {item.nombreEvento && (
                                        <span className="text-[9px] bg-[#9f2241]/10 text-[#9f2241] font-bold px-1.5 py-0.2 rounded font-sans uppercase">
                                          {item.nombreEvento}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-700">{seekerCurp}</td>
                                  <td className="p-3">
                                    <div className="text-slate-600 font-mono text-[10px] flex items-center gap-1">
                                      <Phone className="w-3 h-3 text-slate-400" /> {seekerTel || '—'}
                                    </div>
                                    <div className="text-slate-400 font-mono text-[10px] mt-0.5 flex items-center gap-1">
                                      <Mail className="w-3 h-3 text-slate-400" /> {seekerEmail || '—'}
                                    </div>
                                  </td>
                                  <td className="p-3 text-slate-600">
                                    {seekerCita ? (
                                      <div 
                                        className="cursor-pointer group flex items-center flex-wrap gap-1"
                                        onClick={() => handleOpenCitaForCitado({
                                          ...item,
                                          id: seekerId,
                                          nombre: seekerNombre,
                                          paterno: seekerPaterno,
                                          materno: seekerMaterno,
                                          curp: seekerCurp,
                                          folio: seekerFolio,
                                          telefono: seekerTel,
                                          email: seekerEmail,
                                          ultimaCita: seekerCita
                                        })}
                                        title="Ver detalles de la cita actual"
                                      >
                                        <span className="font-semibold text-slate-700 group-hover:text-[#9f2241] group-hover:underline transition-colors">{seekerCita.fecha}</span>
                                        {seekerCita.hora && <span className="text-[10px] text-slate-500 font-mono">({seekerCita.hora})</span>}
                                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                                          seekerCita.estatus?.toLowerCase().includes('atendid') 
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : seekerCita.estatus?.toLowerCase().includes('cancel')
                                            ? 'bg-red-50 text-red-700 border-red-200'
                                            : 'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}>
                                          {seekerCita.estatus}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400 italic">—</span>
                                    )}
                                  </td>
                                  <td className="p-3">
                                    {item.estatusSeguimiento === 'INACTIVO' ? (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1 w-fit">
                                        <UserX className="w-3 h-3 text-slate-500" /> Inactivo / Solicitud Cerrada
                                      </span>
                                    ) : item.estatusSeguimiento === 'EN_SEGUIMIENTO' ? (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1 w-fit">
                                        <Activity className="w-3 h-3 text-purple-600" /> En Seguimiento {item.totalObservaciones > 0 && `(${item.totalObservaciones})`}
                                      </span>
                                    ) : item.estatusSeguimiento === 'ATENDIDO' ? (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 w-fit">
                                        <CheckCircle className="w-3 h-3 text-emerald-600" /> Atendido en Evento
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1 w-fit">
                                        <Clock className="w-3 h-3 text-amber-600" /> Pendiente de Atención
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 text-right">
                                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedExpedienteBuscador({
                                            id: seekerId,
                                            nombre: seekerFullName
                                          });
                                          setExpedienteFromCitadosEventos(true);
                                          setShowExpedienteModal(true);
                                        }}
                                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                                        title="Abrir expediente del buscador con opciones de gestión"
                                      >
                                        <FileText className="w-3 h-3" />
                                        Expediente
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenNuevaCitaForCitado(item)}
                                        className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                                        title="Agendar nueva cita para este buscador de empleo"
                                      >
                                        <CalendarPlus className="w-3 h-3 text-amber-600" />
                                        Nueva Cita
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenSeguimiento({
                                          ...item,
                                          id: seekerId,
                                          nombre: seekerNombre,
                                          paterno: seekerPaterno,
                                          materno: seekerMaterno,
                                          curp: seekerCurp,
                                          folio: seekerFolio,
                                          telefono: seekerTel,
                                          email: seekerEmail,
                                          buscador: item.buscador || {
                                            id: seekerId,
                                            nombre: seekerNombre,
                                            paterno: seekerPaterno,
                                            materno: seekerMaterno,
                                            curp: seekerCurp,
                                            telefono: seekerTel,
                                            email: seekerEmail,
                                            folio: seekerFolio
                                          }
                                        })}
                                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                                        title="Registrar avance y notas de seguimiento"
                                      >
                                        <Activity className="w-3 h-3" />
                                        Seguimiento
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay candidatos citados para eventos en el mes seleccionado.</p>
                      )
                    ) : seguimientoBuscadoresSubTab === 'postulados-proceso' ? (
                      /* 2. POSTULADOS EN PROCESO */
                      seguimientoBuscadoresList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Candidato</th>
                                <th className="p-3">CURP / Contacto</th>
                                <th className="p-3">Vacante / Empresa</th>
                                <th className="p-3">Fecha de Envío</th>
                                <th className="p-3">Estatus</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoBuscadoresList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-bold text-slate-800 block">
                                      {item.buscador?.nombre} {item.buscador?.paterno} {item.buscador?.materno}
                                    </span>
                                    {item.observacion && (
                                      <span className="text-[10px] text-slate-500 block truncate max-w-xs mt-0.5" title={item.observacion}>
                                        Obs: {item.observacion}
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-600">
                                    <div>{item.buscador?.curp}</div>
                                    <div className="text-slate-400 mt-0.5">{item.buscador?.telefono || '—'}</div>
                                  </td>
                                  <td className="p-3">
                                    <span className="text-slate-850 block font-semibold">{item.vacante?.puestoOfrecido}</span>
                                    <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{item.vacante?.empresa} (#{item.vacante?.cveVacante || item.vacante?.id || item.vacante?.noVacante})</span>
                                  </td>
                                  <td className="p-3 font-mono text-slate-500">{item.fechaEnvio}</td>
                                  <td className="p-3">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      item.status === 2 ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                                    }`}>
                                      {item.statusDesc}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenSeguimiento(item)}
                                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded transition-all cursor-pointer border border-emerald-200"
                                      title="Registrar avance o resultado de seguimiento"
                                    >
                                      Dar Seguimiento
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleNavigateToManageBuscador(item.buscador?.id)}
                                      className="bg-[#4a90e2]/15 hover:bg-[#4a90e2]/25 text-[#4a90e2] font-bold text-[10px] uppercase px-2.5 py-1.5 rounded transition-all cursor-pointer"
                                    >
                                      Gestionar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPrintEnvioId(item.id)}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] uppercase px-2 py-1.5 rounded transition-all cursor-pointer"
                                      title="Imprimir talón de canalización"
                                    >
                                      <Printer className="w-3 h-3 inline" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay postulados actualmente en proceso.</p>
                      )
                    ) : seguimientoBuscadoresSubTab === 'postulados-rechazados' ? (
                      /* 3. POSTULADOS RECHAZADOS */
                      seguimientoBuscadoresList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Candidato</th>
                                <th className="p-3">CURP / Contacto</th>
                                <th className="p-3">Vacante / Empresa</th>
                                <th className="p-3">Fecha Envío / Rechazo</th>
                                <th className="p-3">Causa / Observación</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoBuscadoresList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-bold text-slate-800 block">
                                      {item.buscador?.nombre} {item.buscador?.paterno} {item.buscador?.materno}
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-600">
                                    <div>{item.buscador?.curp}</div>
                                    <div className="text-slate-400 mt-0.5">{item.buscador?.telefono || '—'}</div>
                                  </td>
                                  <td className="p-3">
                                    <span className="text-slate-850 block font-semibold">{item.vacante?.puestoOfrecido}</span>
                                    <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{item.vacante?.empresa} (#{item.vacante?.cveVacante || item.vacante?.id || item.vacante?.noVacante})</span>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-500">
                                    <div>Envío: {item.fechaEnvio}</div>
                                    {item.fechaRechazo && <div className="text-red-700 font-bold mt-0.5">Rechazo: {item.fechaRechazo}</div>}
                                  </td>
                                  <td className="p-3">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 inline-block mb-1">
                                      Rechazado
                                    </span>
                                    <p className="text-[10px] text-slate-600 line-clamp-2 max-w-xs">{item.observacion || 'No contratado por la empresa'}</p>
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleNavigateToManageBuscador(item.buscador?.id)}
                                      className="bg-[#235b4e]/10 hover:bg-[#235b4e]/20 text-[#235b4e] font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Nueva Vinculación
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay postulados registrados con rechazo.</p>
                      )
                    ) : (
                      /* 4. POSTULADOS COLOCADOS */
                      seguimientoBuscadoresList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Candidato Colocado</th>
                                <th className="p-3">CURP / Contacto</th>
                                <th className="p-3">Puesto / Empresa</th>
                                <th className="p-3">Salario Registrado</th>
                                <th className="p-3">Fecha Colocación</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoBuscadoresList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-bold text-slate-800 block">
                                      {item.buscador?.nombre} {item.buscador?.paterno} {item.buscador?.materno}
                                    </span>
                                    <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 inline-block mt-1">
                                      ✓ Colocado Exitosamente
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-600">
                                    <div>{item.buscador?.curp}</div>
                                    <div className="text-slate-400 mt-0.5">{item.buscador?.telefono || '—'}</div>
                                  </td>
                                  <td className="p-3">
                                    <span className="text-slate-850 block font-semibold">{item.vacante?.puestoOfrecido}</span>
                                    <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{item.vacante?.empresa} (#{item.vacante?.cveVacante || item.vacante?.id || item.vacante?.noVacante})</span>
                                  </td>
                                  <td className="p-3 font-mono font-bold text-emerald-700 text-xs">
                                    {item.vacante?.salario ? `$${Number(item.vacante.salario).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : 'Confidencial'}
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-600">
                                    <span className="font-bold text-slate-800">{item.fechaCol || item.fechaEnvio}</span>
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleNavigateToManageBuscador(item.buscador?.id)}
                                      className="bg-emerald-700/10 hover:bg-emerald-700/20 text-emerald-800 font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Ver Expediente
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay candidatos colocados en el periodo seleccionado.</p>
                      )
                    )}
                  </div>
                </div>
              ) : seguimientoMainTab === 'ofertas' ? (
                /* SUB-PESTAÑAS OFERTAS */
                <div className="space-y-4">
                  <div className="flex border-b border-gob-border pb-px gap-2 sm:gap-6 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoOfertasSubTab('con-postulaciones');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('ofertas', seguimientoBuscadoresSubTab, 'con-postulaciones');
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoOfertasSubTab === 'con-postulaciones'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 text-indigo-600" />
                      Ofertas con Postulaciones
                      {seguimientoFilterMonth && seguimientoOfertasSubTab === 'con-postulaciones' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-indigo-100 text-indigo-800 rounded-full font-mono">
                          {seguimientoOfertasList.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoOfertasSubTab('sin-postulaciones');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('ofertas', seguimientoBuscadoresSubTab, 'sin-postulaciones');
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoOfertasSubTab === 'sin-postulaciones'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                      Ofertas Sin Postulaciones
                      {seguimientoFilterMonth && seguimientoOfertasSubTab === 'sin-postulaciones' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-amber-100 text-amber-800 rounded-full font-mono">
                          {seguimientoOfertasList.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSeguimientoOfertasSubTab('caducadas-sin-postulaciones');
                        if (seguimientoFilterMonth) {
                          loadSeguimientoContent('ofertas', seguimientoBuscadoresSubTab, 'caducadas-sin-postulaciones');
                        }
                      }}
                      className={`pb-2.5 pt-1 px-1 font-bold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        seguimientoOfertasSubTab === 'caducadas-sin-postulaciones'
                          ? 'border-[#9f2241] text-[#9f2241] font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 font-medium'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      Ofertas Caducadas sin Postulaciones
                      {seguimientoFilterMonth && seguimientoOfertasSubTab === 'caducadas-sin-postulaciones' && (
                        <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-slate-200 text-slate-800 rounded-full font-mono">
                          {seguimientoOfertasList.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* CONTENIDO DE TABLAS SEGÚN SUB-TAB OFERTAS */}
                  <div className="bg-white rounded-xl border border-gob-border overflow-hidden shadow-sm">
                    {!seguimientoFilterMonth ? (
                      <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-[#235b4e]/10 flex items-center justify-center text-[#235b4e]">
                          <Calendar className="w-6 h-6" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-800">Seleccione el Mes de Atención</h4>
                        <p className="text-xs text-slate-500 max-w-md">
                          Para consultar el seguimiento de ofertas de empleo, elija un mes de atención en el filtro superior y presione <strong className="text-slate-700">Buscar</strong>.
                        </p>
                      </div>
                    ) : isLoadingSeguimientoData ? (
                      <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                        <div className="w-8 h-8 border-3 border-[#9f2241] border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-xs font-semibold text-slate-500">Cargando ofertas de empleo...</p>
                      </div>
                    ) : seguimientoOfertasSubTab === 'con-postulaciones' ? (
                      /* 1. OFERTAS CON POSTULACIONES */
                      seguimientoOfertasList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Folio / Oferta</th>
                                <th className="p-3">Empresa / Ubicación</th>
                                <th className="p-3">Salario / Plazas</th>
                                <th className="p-3">Candidatos Postulados</th>
                                <th className="p-3">Fecha Registro</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoOfertasList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-extrabold text-slate-850 block">{item.puestoOfrecido}</span>
                                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">Folio: #{item.id || item.cveVacante || item.noVacante}</span>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-bold text-slate-700 block">{item.empresaNombre}</span>
                                    <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                                      <MapPin className="w-3 h-3 text-slate-400" /> {item.municipioNombre}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-mono font-bold text-slate-800 block text-xs">
                                      {item.salario ? `$${Number(item.salario).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : 'Confidencial'}
                                    </span>
                                    <span className="text-[10px] text-slate-500 mt-0.5 block">{item.noPlazas || 1} plaza(s)</span>
                                  </td>
                                  <td className="p-3">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        Total: {item.totalPostulados}
                                      </span>
                                      {item.postuladosEnProceso > 0 && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                          {item.postuladosEnProceso} en proceso
                                        </span>
                                      )}
                                      {item.postuladosColocados > 0 && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                          {item.postuladosColocados} colocados
                                        </span>
                                      )}
                                      {item.postuladosRechazados > 0 && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-50 text-red-700 border border-red-200">
                                          {item.postuladosRechazados} rechazados
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-500">{item.fechaRegistro}</td>
                                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenOfertaPostulados(item)}
                                      className="bg-[#235b4e] hover:bg-[#10312b] text-white font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-xs"
                                    >
                                      Ver Postulados
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenVacancyDetails(item)}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Detalle
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay ofertas con postulaciones en este periodo.</p>
                      )
                    ) : seguimientoOfertasSubTab === 'sin-postulaciones' ? (
                      /* 2. OFERTAS SIN POSTULACIONES */
                      seguimientoOfertasList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Folio / Oferta</th>
                                <th className="p-3">Empresa / Ubicación</th>
                                <th className="p-3">Salario / Plazas</th>
                                <th className="p-3">Días Activa</th>
                                <th className="p-3">Fecha Registro</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoOfertasList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-extrabold text-slate-850 block">{item.puestoOfrecido}</span>
                                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">Folio: #{item.id || item.cveVacante || item.noVacante}</span>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-bold text-slate-700 block">{item.empresaNombre}</span>
                                    <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                                      <MapPin className="w-3 h-3 text-slate-400" /> {item.municipioNombre}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-mono font-bold text-slate-800 block text-xs">
                                      {item.salario ? `$${Number(item.salario).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : 'Confidencial'}
                                    </span>
                                    <span className="text-[10px] text-slate-500 mt-0.5 block">{item.noPlazas || 1} plaza(s)</span>
                                  </td>
                                  <td className="p-3">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                      item.diasActiva > 30 ? 'bg-red-100 text-red-800' : item.diasActiva > 15 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                                    }`}>
                                      ⏱️ {item.diasActiva} día(s) sin candidatos
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-500">{item.fechaRegistro}</td>
                                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenMatchingCandidatesModal(item)}
                                      className="bg-[#13322b] hover:bg-[#1a433a] text-white font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-xs flex-inline items-center gap-1"
                                      title="Buscar y postular candidatos ideales para esta oferta"
                                    >
                                      ⚡ Buscar Candidatos
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenVacancyDetails(item)}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Detalle
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay ofertas activas sin postulaciones.</p>
                      )
                    ) : (
                      /* 3. OFERTAS CADUCADAS SIN POSTULACIONES */
                      seguimientoOfertasList.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                                <th className="p-3">Folio / Oferta</th>
                                <th className="p-3">Empresa / Ubicación</th>
                                <th className="p-3">Fechas (Registro / Cierre)</th>
                                <th className="p-3">Motivo de Cancelación / Cierre</th>
                                <th className="p-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {seguimientoOfertasList.map((item: any) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3">
                                    <span className="font-extrabold text-slate-850 block">{item.puestoOfrecido}</span>
                                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">Folio: #{item.id || item.cveVacante || item.noVacante}</span>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-bold text-slate-700 block">{item.empresaNombre}</span>
                                    <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                                      <MapPin className="w-3 h-3 text-slate-400" /> {item.municipioNombre}
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono text-[10px] text-slate-600">
                                    <div>Registro: {item.fechaRegistro}</div>
                                    <div className="text-rose-700 font-bold mt-0.5">Cierre: {item.fechaCancelacion || 'Inactiva'}</div>
                                  </td>
                                  <td className="p-3">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200 inline-block mb-1">
                                      Caducada sin Postulaciones
                                    </span>
                                    <p className="text-[10px] text-slate-600 line-clamp-2 max-w-xs">{item.motivoCancelacion}</p>
                                  </td>
                                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleReactivarVacante(item.id)}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-xs"
                                    >
                                      Reactivar Oferta
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setViewingCancelDetails(item)}
                                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Ver Motivo
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic text-center py-10">No hay ofertas caducadas sin postulaciones.</p>
                      )
                    )}
                  </div>
                </div>
              ) : (
                /* ─── PESTAÑA NOTIFICACIONES Y ALERTAS DEL SISTEMA ─── */
                <div className="space-y-6 animate-fade-in">
                  {/* Hero / Header Card institucional */}
                  <div className="bg-gradient-to-r from-[#c90166] via-[#ae1922] to-[#80003b] text-white p-6 rounded-2xl shadow-md border border-[#80003b] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#d3c2b4]/30 text-[#fdfaf5] border border-[#d3c2b4]/50">
                          SIVILAB • Supervisión Activa
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-200">
                          <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping"></span>
                          En Tiempo Real
                        </span>
                      </div>
                      <h3 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                        <Bell className="w-5 h-5 text-[#d3c2b4]" />
                        Centro de Alertas y Notificaciones Institucionales
                      </h3>
                      <p className="text-xs text-rose-100/90 max-w-2xl leading-relaxed">
                        Control preventivo de citas vencidas sin atención, canalizaciones pendientes de resultado, ofertas activas sin candidatos y envío directo de guías para pruebas psicométricas.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-stretch md:self-auto">
                      <button
                        type="button"
                        onClick={() => handleApplyNotifFilters()}
                        disabled={isLoadingNotifs}
                        className="flex-1 md:flex-none px-4 py-2.5 bg-white/10 hover:bg-white/20 active:bg-white/25 text-white border border-white/20 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs backdrop-blur-sm"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoadingNotifs ? 'animate-spin text-[#d3c2b4]' : ''}`} />
                        Actualizar Alertas
                      </button>
                    </div>
                  </div>

                  {/* ─── SELECTOR DE SUB-PESTAÑAS: ALERTAS DEL SISTEMA VS CHAT INTERNO ─── */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-2">
                    <button
                      type="button"
                      onClick={() => setNotifSubTab('alertas')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                        notifSubTab === 'alertas'
                          ? isJade ? 'bg-[#009887] text-white shadow-md scale-[1.02]' : 'bg-[#bc955c] text-white shadow-md scale-[1.02]'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                      }`}
                    >
                      <Bell className="w-4 h-4" />
                      <span>Alertas y Tareas del Sistema</span>
                      {notifResumen.totalAlertas > 0 && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          notifSubTab === 'alertas' ? 'bg-white text-rose-600' : 'bg-rose-500 text-white animate-pulse'
                        }`}>
                          {notifResumen.totalAlertas > 99 ? '99+' : notifResumen.totalAlertas}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setNotifSubTab('chat')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                        notifSubTab === 'chat'
                          ? isJade ? 'bg-[#009887] text-white shadow-md scale-[1.02]' : 'bg-[#bc955c] text-white shadow-md scale-[1.02]'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Chat y Retroalimentación de Consejeros</span>
                      {notifResumen.notificacionesNoLeidas > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                          {notifResumen.notificacionesNoLeidas} {notifResumen.notificacionesNoLeidas === 1 ? 'nuevo' : 'nuevos'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white animate-pulse">
                          En Vivo
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Banner destacado si existen mensajes personales / de chat pendientes */}
                  {notifResumen.notificacionesNoLeidas > 0 && notifSubTab === 'alertas' && (
                    <div className="bg-gradient-to-r from-sky-50 via-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs animate-fade-in">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-black text-indigo-950">
                              Tienes {notifResumen.notificacionesNoLeidas} {notifResumen.notificacionesNoLeidas === 1 ? 'mensaje de chat/retroalimentación pendiente' : 'mensajes de chat/retroalimentación pendientes'}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                              NUEVO
                            </span>
                          </div>
                          <p className="text-xs text-indigo-700 mt-0.5">
                            Compañeros o supervisión te han enviado mensajes en el canal interno de consejeros.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={handleMarcarTodasNotifsLeidas}
                          className="px-3.5 py-2 bg-white hover:bg-slate-100 text-indigo-900 border border-indigo-200 text-xs font-bold rounded-xl shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-4 h-4 text-indigo-600" />
                          Marcar como leídas
                        </button>
                        <button
                          type="button"
                          onClick={() => setNotifSubTab('chat')}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <MessageSquare className="w-4 h-4" />
                          Abrir Chat Ahora
                        </button>
                      </div>
                    </div>
                  )}

                  {notifSubTab === 'chat' ? (
                    <ChatInternoConsejeros />
                  ) : (
                    <>
                  {/* ─── BARRA DE CONTEXTO Y FILTROS TEMPORALES / CONSEJERO ─── */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4">
                    {/* Fila 1: Indicador de Contexto (Admin vs Consejero) */}
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-100 pb-3.5">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl flex items-center justify-center ${
                          (userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin)
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#009887]/10 text-[#009887]'
                        }`}>
                          {(userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin) ? (
                            <Shield className="w-5 h-5 text-amber-700" />
                          ) : (
                            <User className="w-5 h-5 text-[#009887]" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                              {(userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin)
                                ? 'Supervisión Global de Administrador'
                                : 'Bandeja Personal de Consejero'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              (userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin)
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}>
                              {(userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin) ? 'Acceso Total' : 'Filtro Automático'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {(userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin)
                              ? 'Monitoreo de todas las alertas institucionales con opción de filtrar por consejero específico.'
                              : `Mostrando exclusivamente las alertas y actividades correspondientes a: ${userInfo?.nombre || userInfo?.email || 'Lic. Consejero'}`}
                          </p>
                        </div>
                      </div>

                      {/* Selector de Consejero (Visible para Administrador) */}
                      {(userInfo?.idRol === 1 || notifInfoBandeja?.esAdmin) && (
                        <div className="flex items-center gap-2 w-full lg:w-auto">
                          <label className="text-xs font-bold text-slate-600 whitespace-nowrap">Filtrar Consejero:</label>
                          <select
                            value={notifConsejeroId}
                            onChange={(e) => handleApplyNotifFilters({ consejeroId: e.target.value })}
                            className="flex-1 lg:flex-none text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#009887]"
                          >
                            <option value="ALL">🌐 Todos los Consejeros (Supervisión General)</option>
                            {availableCounselors && availableCounselors.map((c: any) => (
                              <option key={c.id || c.cveUser} value={c.id || c.cveUser}>
                                👤 {c.nombre || c.userName || `Consejero #${c.id}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Fila 2: Filtros Temporales (Mes en curso, Hoy, Rango, Histórico) */}
                    <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-black uppercase text-slate-500 mr-1 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#009887]" /> Periodo:
                        </span>

                        {/* Botón Mes en Curso (Default) */}
                        <button
                          type="button"
                          onClick={() => handleApplyNotifFilters({ periodo: 'MES' })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            notifPeriodo === 'MES'
                              ? 'bg-[#009887] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Mes en Curso
                        </button>

                        {/* Botón Hoy */}
                        <button
                          type="button"
                          onClick={() => handleApplyNotifFilters({ periodo: 'HOY' })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            notifPeriodo === 'HOY'
                              ? 'bg-[#009887] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <CalendarCheck className="w-3.5 h-3.5" />
                          Hoy
                        </button>

                        {/* Botón Rango de Fechas */}
                        <button
                          type="button"
                          onClick={() => handleApplyNotifFilters({ periodo: 'RANGO' })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            notifPeriodo === 'RANGO'
                              ? 'bg-[#009887] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Rango de Fechas
                        </button>

                        {/* Botón Histórico Total */}
                        <button
                          type="button"
                          onClick={() => handleApplyNotifFilters({ periodo: 'HISTORICO' })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            notifPeriodo === 'HISTORICO'
                              ? 'bg-[#009887] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Histórico Total
                        </button>
                      </div>

                      {/* Controles Dinámicos de Fecha */}
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        {notifPeriodo === 'MES' && (
                          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs">
                            <label className="text-[11px] font-bold text-slate-600">Mes:</label>
                            <input
                              type="month"
                              value={notifMonth}
                              onChange={(e) => handleApplyNotifFilters({ mes: e.target.value })}
                              className="text-xs font-semibold bg-transparent border-0 focus:outline-none text-slate-800 cursor-pointer"
                            />
                          </div>
                        )}

                        {notifPeriodo === 'RANGO' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg shadow-2xs">
                              <span className="text-[11px] font-bold text-slate-600">Desde:</span>
                              <input
                                type="date"
                                value={notifFechaInicio}
                                onChange={(e) => setNotifFechaInicio(e.target.value)}
                                className="text-xs font-semibold bg-transparent border-0 focus:outline-none text-slate-800"
                              />
                            </div>
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg shadow-2xs">
                              <span className="text-[11px] font-bold text-slate-600">Hasta:</span>
                              <input
                                type="date"
                                value={notifFechaFin}
                                onChange={(e) => setNotifFechaFin(e.target.value)}
                                className="text-xs font-semibold bg-transparent border-0 focus:outline-none text-slate-800"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleApplyNotifFilters({ periodo: 'RANGO', fechaInicio: notifFechaInicio, fechaFin: notifFechaFin })}
                              className="px-3.5 py-1.5 bg-[#235b4e] hover:bg-[#10312b] text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                              Aplicar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 4 Métricas Clave de Supervisión */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Tarjeta 1: Citas Vencidas */}
                    <div
                      onClick={() => handleApplyNotifFilters({ tipo: notifFilterTipo === 'CITAS_VENCIDAS' ? 'ALL' : 'CITAS_VENCIDAS' })}
                      className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                        notifFilterTipo === 'CITAS_VENCIDAS'
                          ? 'bg-rose-50/90 border-rose-300 ring-2 ring-rose-400/50 shadow-md'
                          : 'bg-white border-slate-200 hover:border-rose-200 hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="p-2.5 rounded-lg bg-rose-100 text-rose-700">
                          <Clock className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                          Prioridad Alta
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="text-2xl font-black text-rose-950 font-mono">
                          {notifResumen.citasVencidas.toLocaleString()}
                        </div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-rose-900 mt-0.5">
                          Citas Vencidas sin Atender
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                          Citas programadas cuya fecha límite ya transcurrió sin registro de atención.
                        </p>
                      </div>
                    </div>

                    {/* Tarjeta 2: Postulaciones sin Seguimiento */}
                    <div
                      onClick={() => handleApplyNotifFilters({ tipo: notifFilterTipo === 'POSTULACIONES_SIN_SEG' ? 'ALL' : 'POSTULACIONES_SIN_SEG' })}
                      className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                        notifFilterTipo === 'POSTULACIONES_SIN_SEG'
                          ? 'bg-amber-50/90 border-amber-300 ring-2 ring-amber-400/50 shadow-md'
                          : 'bg-white border-slate-200 hover:border-amber-200 hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="p-2.5 rounded-lg bg-amber-100 text-amber-800">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          &gt; 5 Días
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="text-2xl font-black text-amber-950 font-mono">
                          {notifResumen.postulacionesSinSeg.toLocaleString()}
                        </div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 mt-0.5">
                          Postulaciones sin Seguimiento
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                          Canalizaciones a empresas pendientes de estatus (Colocado, Rechazado o Baja).
                        </p>
                      </div>
                    </div>

                    {/* Tarjeta 3: Ofertas sin Postulantes */}
                    <div
                      onClick={() => handleApplyNotifFilters({ tipo: notifFilterTipo === 'OFERTAS_SIN_POST' ? 'ALL' : 'OFERTAS_SIN_POST' })}
                      className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                        notifFilterTipo === 'OFERTAS_SIN_POST'
                          ? 'bg-sky-50/90 border-sky-300 ring-2 ring-sky-400/50 shadow-md'
                          : 'bg-white border-slate-200 hover:border-sky-200 hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="p-2.5 rounded-lg bg-sky-100 text-sky-800">
                          <Briefcase className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">
                          Vacantes Libres
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="text-2xl font-black text-sky-950 font-mono">
                          {notifResumen.ofertasSinPostulantes.toLocaleString()}
                        </div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-sky-900 mt-0.5">
                          Ofertas sin Postulantes
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                          Vacantes capturadas y activas que no cuentan con candidatos canalizados.
                        </p>
                      </div>
                    </div>

                    {/* Tarjeta 4: Baterías Psicométricas */}
                    <div
                      onClick={() => handleApplyNotifFilters({ tipo: notifFilterTipo === 'PSICOMETRIA' ? 'ALL' : 'PSICOMETRIA' })}
                      className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                        notifFilterTipo === 'PSICOMETRIA'
                          ? 'bg-emerald-50/90 border-emerald-300 ring-2 ring-emerald-400/50 shadow-md'
                          : 'bg-white border-slate-200 hover:border-emerald-200 hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-800">
                          <Mail className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                          Guía Oficial
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="text-2xl font-black text-emerald-950 font-mono">
                          {notifResumen.psicometriaCount.toLocaleString()}
                        </div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-emerald-900 mt-0.5">
                          Psicometría y Evaluaciones
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                          Buscadores asignados con pruebas psicométricas listos para recibir su guía por correo.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Barra de Filtros por Categoría y Buscador */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    {/* Filtros tipo pill */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                      {[
                        { id: 'ALL', label: 'Todas las Alertas' },
                        { id: 'CITAS_VENCIDAS', label: 'Citas Vencidas' },
                        { id: 'POSTULACIONES_SIN_SEG', label: 'Postulaciones sin Seguimiento' },
                        { id: 'OFERTAS_SIN_POST', label: 'Ofertas sin Candidatos' },
                        { id: 'PSICOMETRIA', label: 'Psicometría' }
                      ].map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => handleApplyNotifFilters({ tipo: f.id })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                            notifFilterTipo === f.id
                              ? 'bg-[#235b4e] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {/* Buscador de texto */}
                    <div className="relative min-w-[260px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Buscar por buscador, empresa, puesto..."
                        value={notifSearchTerm}
                        onChange={(e) => setNotifSearchTerm(e.target.value)}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e]"
                      />
                      {notifSearchTerm && (
                        <button
                          type="button"
                          onClick={() => setNotifSearchTerm('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Listado de Tarjetas de Alerta */}
                  <div className="space-y-3">
                    {isLoadingNotifs ? (
                      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center gap-3 shadow-xs">
                        <div className="w-8 h-8 border-3 border-[#235b4e] border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-xs font-bold text-slate-600">Consultando alertas activas del sistema...</p>
                      </div>
                    ) : (() => {
                      const filtradas = notifAlertas.filter(item => {
                        if (!notifSearchTerm.trim()) return true;
                        const term = notifSearchTerm.toLowerCase();
                        return (
                          item.titulo?.toLowerCase().includes(term) ||
                          item.subtitulo?.toLowerCase().includes(term) ||
                          item.personaNombre?.toLowerCase().includes(term) ||
                          item.personaCurp?.toLowerCase().includes(term) ||
                          item.empresaNombre?.toLowerCase().includes(term) ||
                          item.puesto?.toLowerCase().includes(term) ||
                          item.consejeroResponsable?.toLowerCase().includes(term)
                        );
                      });

                      if (filtradas.length === 0) {
                        return (
                          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center gap-3 shadow-xs animate-fade-in">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                              <CheckCircle className="w-6 h-6" />
                            </div>
                            <h4 className="text-sm font-bold text-slate-800">
                              {notifPeriodo === 'HOY'
                                ? 'No se reportan alertas generadas para el día de hoy'
                                : 'No se encontraron alertas pendientes'}
                            </h4>
                            <p className="text-xs text-slate-500 max-w-md">
                              {notifPeriodo === 'HOY'
                                ? 'Para la fecha de hoy no hay citas vencidas ni ofertas caducadas. Para consultar las alertas acumuladas, selecciona "Mes en Curso" o "Histórico Total".'
                                : notifSearchTerm
                                ? 'No hay registros que coincidan con el término de búsqueda.'
                                : 'Excelente, el sistema no reporta inconsistencias o vencimientos bajo el filtro actual.'}
                            </p>
                            {notifPeriodo === 'HOY' && (
                              <button
                                type="button"
                                onClick={() => handleApplyNotifFilters({ periodo: 'MES' })}
                                className="mt-2 px-4 py-2 bg-[#009887] hover:bg-[#007d6e] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-all flex items-center gap-2"
                              >
                                <Calendar className="w-4 h-4" />
                                Consultar Alertas del Mes en Curso
                              </button>
                            )}
                          </div>
                        );
                      }

                      return (
                        <>
                          {filtradas.length > 50 && (
                            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-between mb-2">
                              <span>Mostrando las 50 alertas más prioritarias y recientes de un total de {filtradas.length}. Utiliza el buscador para encontrar un registro específico.</span>
                            </div>
                          )}
                          {filtradas.slice(0, 50).map(item => {
                        const isCritica = item.severidad === 'CRITICA';
                        const isAlta = item.severidad === 'ALTA';
                        const isMedia = item.severidad === 'MEDIA';

                        return (
                          <div
                            key={item.id}
                            className={`bg-white rounded-xl border p-4.5 transition-all shadow-xs hover:shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                              isCritica
                                ? 'border-l-4 border-l-rose-600 border-slate-200'
                                : isAlta
                                ? 'border-l-4 border-l-amber-500 border-slate-200'
                                : isMedia
                                ? 'border-l-4 border-l-sky-500 border-slate-200'
                                : 'border-l-4 border-l-emerald-500 border-slate-200'
                            }`}
                          >
                            {/* Información de Alerta */}
                            <div className="space-y-2 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                                    isCritica
                                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                      : isAlta
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : isMedia
                                      ? 'bg-sky-100 text-sky-800 border border-sky-200'
                                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  }`}
                                >
                                  {item.severidad}
                                </span>

                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded">
                                  {item.categoria}
                                </span>

                                {item.diasTranscurridos != null && (
                                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 font-mono">
                                    <Clock className="w-3 h-3 text-slate-400" />
                                    {item.tipo === 'OFERTA_SIN_POSTULANTES'
                                      ? `Vence en ${item.diasTranscurridos} días`
                                      : `Hace ${item.diasTranscurridos} día(s)`}
                                  </span>
                                )}

                                {item.consejeroResponsable && (
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    • Resp: <strong className="text-slate-600">{item.consejeroResponsable}</strong>
                                  </span>
                                )}
                              </div>

                              <div>
                                <h4 className="text-sm font-black text-slate-900 tracking-tight">
                                  {item.titulo}
                                </h4>
                                {item.subtitulo && (
                                  <p className="text-xs font-bold text-[#235b4e] mt-0.5">
                                    {item.subtitulo}
                                  </p>
                                )}
                              </div>

                              <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                                {item.detalle}
                              </p>

                              {/* Datos complementarios (teléfono, email, curp, etc) */}
                              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-600 font-medium">
                                {item.personaCurp && (
                                  <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                                    CURP: {item.personaCurp}
                                  </span>
                                )}
                                {item.personaTelefono && (
                                  <span className="flex items-center gap-1 text-slate-700">
                                    <Phone className="w-3 h-3 text-slate-400" />
                                    {item.personaTelefono}
                                  </span>
                                )}
                                {item.personaEmail && (
                                  <span className="flex items-center gap-1 text-slate-700">
                                    <Mail className="w-3 h-3 text-slate-400" />
                                    {item.personaEmail}
                                  </span>
                                )}
                                {item.empresaNombre && item.tipo !== 'OFERTA_SIN_POSTULANTES' && (
                                  <span className="flex items-center gap-1 text-slate-700">
                                    <Building2 className="w-3 h-3 text-slate-400" />
                                    {item.empresaNombre}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Botones de Acción Inmediata */}
                            <div className="flex flex-row md:flex-col items-stretch md:items-end gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                              {/* 1. Acción para Cita Vencida */}
                              {item.tipo === 'CITA_VENCIDA' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (item.idSecundario) {
                                        handleStartAttention(item.idSecundario, item.idReferencia);
                                      } else {
                                        toast.error('No se pudo identificar al candidato para iniciar la atención.');
                                      }
                                    }}
                                    className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-black text-xs uppercase tracking-wider px-3.5 py-2 rounded-lg transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <CalendarCheck className="w-3.5 h-3.5" />
                                    Atender Cita Ahora
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (item.idSecundario) {
                                        setSelectedExpedienteBuscador({ id: item.idSecundario, nombre: item.personaNombre || 'Buscador' });
                                        setExpedienteFromCitadosEventos(false);
                                        setShowExpedienteModal(true);
                                      } else {
                                        toast.error('No se encontró el expediente del candidato seleccionado.');
                                      }
                                    }}
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
                                    Ver Expediente
                                  </button>
                                </>
                              )}

                              {/* 2. Acción para Postulación sin Seguimiento */}
                              {item.tipo === 'POSTULACION_SIN_SEGUIMIENTO' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenSeguimiento({
                                      cveEnvio: item.idReferencia,
                                      cveSolicitante: item.idSecundario,
                                      cveVacante: (item as any).cveVacante || (item as any).idVacante || 0,
                                      nombre: item.personaNombre,
                                      paterno: '',
                                      materno: '',
                                      puestoOfrecido: item.puesto,
                                      empresaNombre: item.empresaNombre
                                    })}
                                    className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-wider px-3.5 py-2 rounded-lg transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Registrar Seguimiento
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (item.idSecundario) {
                                        setSelectedExpedienteBuscador({ id: item.idSecundario, nombre: item.personaNombre || 'Buscador' });
                                        setExpedienteFromCitadosEventos(false);
                                        setShowExpedienteModal(true);
                                      } else {
                                        toast.error('No se encontró el expediente del candidato seleccionado.');
                                      }
                                    }}
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
                                    Ver Expediente
                                  </button>
                                </>
                              )}

                              {/* 3. Acción para Oferta sin Postulantes */}
                              {item.tipo === 'OFERTA_SIN_POSTULANTES' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConsejeroTab('gestion');
                                    toast.info(`Consulte candidatos afines para la vacante: ${item.puesto}`);
                                  }}
                                  className="bg-sky-700 hover:bg-sky-800 text-white font-black text-xs uppercase tracking-wider px-3.5 py-2 rounded-lg transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                  <Users className="w-3.5 h-3.5" />
                                  Buscar Candidatos Match
                                </button>
                              )}

                              {/* 4. Acción para Batería Psicométrica Asignada */}
                              {item.tipo === 'PSICOMETRIA_ASIGNADA' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setGuiaEmailModal({
                                      open: true,
                                      alerta: item,
                                      email: item.personaEmail || '',
                                      tipoPrueba: item.puesto || 'Batería Psicométrica'
                                    })}
                                    disabled={sendingGuiaId === item.idReferencia}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs uppercase tracking-wider px-3.5 py-2 rounded-lg transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    {sendingGuiaId === item.idReferencia ? (
                                      <>
                                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Enviando Guía...
                                      </>
                                    ) : (
                                      <>
                                        <Send className="w-3.5 h-3.5" />
                                        Notificar Guía por Correo
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleMarcarGuiaEnviada(item.idReferencia, item.personaEmail)}
                                    title="Quitar de notificaciones si ya se envió el correo previamente"
                                    className="bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 font-bold text-xs uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    Ya Enviada / Quitar
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (item.idSecundario) {
                                        setSelectedExpedienteBuscador({ id: item.idSecundario, nombre: item.personaNombre || 'Buscador' });
                                        setExpedienteFromCitadosEventos(false);
                                        setShowExpedienteModal(true);
                                      } else {
                                        toast.error('No se encontró el expediente del candidato seleccionado.');
                                      }
                                    }}
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
                                    Ver Expediente
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  );
                })()}
                </div>
                    </>
                  )}
              </div>
              )}
            </div>
          ) : (
            /* ── GESTIÓN DE EXPEDIENTES ── */
            <div className="animate-fade-in space-y-6">
              {currentSession && proxyBuscador && currentSession.buscador?.id === proxyBuscador.id && (
                <div className="bg-white rounded border-l-4 border-l-[#235b4e] border-y border-r border-gob-border p-4 shadow-sm space-y-4 mb-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div>
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-[#bc955c]/10 text-[#a57f2c] rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">ATENCIÓN EN CURSO</span>
                      <h3 className="text-sm font-bold text-[#235b4e] mt-1 uppercase tracking-wider">
                        {currentSession.buscador?.nombre} {currentSession.buscador?.paterno || ''} {currentSession.buscador?.materno || ''}
                      </h3>
                    </div>
                    <button
                      onClick={() => handleFinalizeAttention(currentSession.citaId)}
                      className="bg-[#9f2241] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Finalizar Sesión
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Edit2 className="w-3.5 h-3.5 text-[#235b4e]" />
                        Nueva Observación / Nota de Atención
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedExpedienteBuscador({
                            id: currentSession.buscador?.id,
                            nombre: `${currentSession.buscador?.nombre} ${currentSession.buscador?.paterno || ''}`
                          });
                          setShowExpedienteModal(true);
                        }}
                        className="text-xs font-semibold text-[#235b4e] hover:text-[#1a473d] hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                        title="Consultar historial y expediente completo del candidato"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-[#bc955c]" />
                        Ver Expediente del Candidato
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      placeholder="Escriba aquí la nueva observación, acuerdos, habilidades o notas de esta sesión de atención..."
                      className="w-full border border-gob-border p-3 rounded-lg text-xs focus:outline-none focus:border-[#4a90e2] focus:ring-1 focus:ring-[#4a90e2] font-sans text-slate-800 bg-white shadow-inner"
                      value={sessionNotes}
                      onChange={(e) => setSessionNotes(e.target.value)}
                    />
                    <div className="flex flex-wrap justify-between items-center gap-3">
                      <span className="text-[10px] text-slate-400 italic">
                        La nueva observación se registrará en el expediente de atención del buscador.
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const seeker = currentSession?.buscador;
                            const consejeroName = userInfo?.nombre || userInfo?.userName || 'Consejero(a) Laboral';
                            setFormatoAtencionSessionData({
                              cveAtencion: sessionAtencionId || currentSession?.atencionId || 'ATN-' + (seeker?.id || '001'),
                              fecha: new Date().toISOString(),
                              hora: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
                              observacion: sessionNotes?.trim() || 'Atención personalizada y orientación laboral brindada a la persona buscadora de empleo conforme a los protocolos institucionales del Servicio Nacional de Empleo.',
                              consejero: consejeroName,
                              consejeroCargo: 'Consejero(a) de Empleo y Vinculación Laboral',
                              buscadorId: seeker?.id,
                              buscadorNombre: seeker ? `${seeker.nombre || ''} ${seeker.paterno || ''} ${seeker.materno || ''}`.trim() : 'Persona Buscadora de Empleo',
                              curp: seeker?.curp,
                              folio: seeker?.folio || `EXP-${seeker?.id || '001'}`,
                              telefono: seeker?.telefono,
                              email: seeker?.email,
                              unidadOperativa: centrosAtencion?.find((c: any) => c.id === userInfo?.cveUnOperativa)?.nombre || 'Servicio Nacional de Empleo Chiapas'
                            });
                            setShowFormatoAtencionSessionModal(true);
                          }}
                          className="bg-white border border-[#235b4e] hover:bg-[#235b4e]/5 text-[#235b4e] font-bold text-xs uppercase tracking-wider px-3.5 py-2 rounded-lg transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Formato de Atención</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!sessionNotes.trim()) {
                              toast.error('Por favor introduzca el texto de la nueva observación.');
                              return;
                            }
                            api.saveNotasSession(token, sessionAtencionId!, sessionNotes).then(() => {
                              toast.success('Nueva observación guardada con éxito en el expediente del buscador.');
                              setSessionNotes('');
                            }).catch(err => toast.error(err.message || 'Error al guardar observación'));
                          }}
                          className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-lg transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Guardar Observación
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {consejeroSubView === 'menu' && (
                <div className="space-y-6">
                  {showNewBuscadorModal ? (
                    <NuevoBuscadorModal
                      isInline={true}
                      onClose={() => setShowNewBuscadorModal(false)}
                      onSuccess={(nuevoId, candidateData) => {
                        setShowNewBuscadorModal(false);
                        if (nuevoId) {
                          toast.success('Candidato registrado exitosamente.');
                          handleNavigateToManageBuscador(nuevoId);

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
                  ) : inlineSearchEmpresaModal.open ? (
                    <EmpresaModal
                      isOpen={true}
                      isInline={true}
                      onClose={() => setInlineSearchEmpresaModal({ open: false, empresa: null })}
                      empresaToEdit={inlineSearchEmpresaModal.empresa}
                      onSuccess={(savedEmpresa) => {
                        setInlineSearchEmpresaModal({ open: false, empresa: null });
                        handleSelectProxyEmpresa(savedEmpresa);
                      }}
                    />
                  ) : showNewCompanyModal ? (
                  <div className="bg-slate-50 rounded-2xl border border-slate-200/90 shadow-md w-full flex flex-col overflow-hidden">
            {/* Header Institucional Chiapas / SIVILAB */}
            <div className="bg-gradient-to-r from-[#235b4e] via-[#78183e] to-[#4a0d26] text-white px-4 sm:px-6 py-3.5 sm:py-4.5 border-b-2 border-[#C5A572] flex items-center justify-between shrink-0 shadow-md">
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-white/10 border border-[#C5A572]/40 text-[#C5A572] shadow-inner flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-[#C5A572]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base md:text-lg font-black tracking-wide text-white uppercase font-sans">
                      Registrar Nueva Empresa
                    </h3>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#C5A572]/20 text-amber-200 border border-[#C5A572]/40 uppercase tracking-wider hidden sm:inline-block">
                      SIVILAB SNE
                    </span>
                  </div>
                  <p className="text-xs text-amber-100/80 font-normal mt-0.5">
                    Alta oficial de empresa empleadora en el catálogo del Sistema Estatal de Empleo
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowNewCompanyModal(false)}
                className="text-white/70 hover:text-white hover:bg-white/15 p-2 rounded-xl transition-all duration-200 cursor-pointer"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmpresaSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-3 sm:p-6 space-y-5 flex-1">
                {/* 1. Identificación y Acceso */}
                <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#235b4e]/10 text-[#235b4e] flex items-center justify-center font-bold text-xs">
                        1
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#235b4e] flex items-center gap-2">
                        <Building className="w-4 h-4 text-[#C5A572]" />
                        Identificación y Credenciales de Acceso
                      </h4>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Datos de cuenta y razón social</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Folio SIISNE */}
                    <div className="flex flex-col gap-1 md:col-span-2">
                      <div className="flex justify-between items-center">
                        <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Folio SIISNE</label>
                        <span className="text-[10px] text-slate-400 font-medium">Opcional</span>
                      </div>
                      <input
                        type="text"
                        placeholder="Ingrese Folio SIISNE (opcional)"
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.folioSIISNE}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, folioSIISNE: e.target.value })}
                      />
                    </div>

                    {/* Nombre / Razón Social */}
                    <div className="flex flex-col gap-1 md:col-span-2">
                      <div className="flex justify-between items-center">
                        <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                          Nombre / Razón Social <span className="text-red-500">*</span>
                        </label>
                        <span className="text-[10px] text-[#235b4e] font-semibold">Obligatorio</span>
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Innovación Tecnológica del Sureste S.A. de C.V."
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs font-semibold transition-all shadow-sm bg-white"
                        value={newCompanyForm.nombre}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, nombre: e.target.value })}
                      />
                    </div>

                    {/* RFC */}
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                          RFC <span className="text-red-500">*</span>
                        </label>
                        <span className="text-[9px] text-slate-400">12 o 13 caracteres</span>
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="RFC de la Empresa"
                        maxLength={13}
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs font-bold uppercase tracking-wider transition-all shadow-sm bg-white"
                        value={newCompanyForm.rfc}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, rfc: e.target.value.toUpperCase() })}
                      />
                    </div>

                    {/* Password Acceso */}
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                          Contraseña de Acceso <span className="text-red-500">*</span>
                        </label>
                        <span className="text-[9px] text-slate-400">Portal Empresa</span>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          placeholder="Ingrese Contraseña para la Empresa"
                          className="w-full border border-slate-200 p-2.5 pl-9 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white font-mono"
                          value={newCompanyForm.password}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, password: e.target.value })}
                        />
                        <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Ubicación Geográfica */}
                <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#003B5C]/10 text-[#003B5C] flex items-center justify-center font-bold text-xs">
                        2
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#003B5C] flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#003B5C]" />
                        Ubicación Geográfica y Domicilio Fiscal
                      </h4>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Autocompletado inteligente por C.P.</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Código Postal */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Código Postal (C.P.)</label>
                      <div className="relative">
                        <input
                          type="text"
                          maxLength={5}
                          placeholder="Ej. 29000"
                          className="w-full border border-slate-200 p-2.5 pr-24 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs font-bold transition-all shadow-sm bg-white"
                          value={newCompanyForm.codigoPostal || ''}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, codigoPostal: e.target.value.replace(/\D/g, '') })}
                        />
                        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5 pointer-events-none">
                          {loadingNewCompanyCP ? (
                            <span className="text-[10px] text-amber-600 font-bold animate-pulse flex items-center gap-1">
                              <RefreshCw className="w-3 h-3 animate-spin" /> Buscando...
                            </span>
                          ) : (
                            <span className="text-[9px] uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold border border-slate-200">
                              SEPOMEX
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Colonia */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Colonia</label>
                      {newCompanyColonias.length === 0 ? (
                        <input
                          type="text"
                          placeholder="Escriba la colonia"
                          className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                          value={newCompanyForm.colonia || ''}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, colonia: e.target.value })}
                        />
                      ) : (
                        <select
                          className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs bg-white font-medium cursor-pointer transition-all shadow-sm"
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
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Estado</label>
                      <input
                        type="text"
                        className="border border-slate-200 p-2.5 rounded-xl text-slate-600 bg-slate-100/80 cursor-not-allowed text-xs font-semibold"
                        value={newCompanyForm.estado || ''}
                        disabled
                      />
                    </div>

                    {/* Municipio */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Municipio / Alcaldía</label>
                      <input
                        type="text"
                        className="border border-slate-200 p-2.5 rounded-xl text-slate-600 bg-slate-100/80 cursor-not-allowed text-xs font-semibold"
                        value={newCompanyForm.municipio || ''}
                        disabled
                      />
                    </div>

                    {/* Calle / Dirección */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Calle / Dirección</label>
                      <input
                        type="text"
                        placeholder="Calle, Avenida o Boulevard..."
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.direccion || ''}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, direccion: e.target.value })}
                      />
                    </div>

                    {/* No. Exterior */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">No. Exterior / Interior</label>
                      <input
                        type="text"
                        placeholder="No. Exterior, Manzana o Lote"
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.numExterior || ''}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, numExterior: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Perfil Empresarial y Contacto */}
                <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-700/10 text-emerald-800 flex items-center justify-center font-bold text-xs">
                        3
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-emerald-900 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-emerald-700" />
                        Perfil Económico y Canales de Contacto
                      </h4>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Comunicación y giro de negocio</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Teléfono */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                        Teléfono Directo <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          placeholder="10 dígitos telefónicos"
                          className="w-full border border-slate-200 p-2.5 pl-9 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs font-semibold transition-all shadow-sm bg-white"
                          value={newCompanyForm.telefono}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, telefono: e.target.value })}
                        />
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    {/* Email */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                        Correo Electrónico <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          required
                          placeholder="contacto@empresa.com"
                          className="w-full border border-slate-200 p-2.5 pl-9 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                          value={newCompanyForm.email}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, email: e.target.value })}
                        />
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    {/* Actividad Económica */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Actividad Económica</label>
                      <select
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs bg-white font-medium cursor-pointer transition-all shadow-sm"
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

                    {/* No. Trabajadores */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Número de Trabajadores</label>
                      <select
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs bg-white font-medium cursor-pointer transition-all shadow-sm"
                        value={newCompanyForm.cveNoTrab}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, cveNoTrab: Number(e.target.value) })}
                      >
                        <option value={1}>1 a 10 trabajadores (Microempresa)</option>
                        <option value={2}>11 a 50 trabajadores (Pequeña)</option>
                        <option value={3}>51 a 250 trabajadores (Mediana)</option>
                        <option value={4}>Más de 250 trabajadores (Grande)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 4. Esquema de Atención y Entrevistas */}
                <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-amber-600/10 text-amber-800 flex items-center justify-center font-bold text-xs">
                        4
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#C5A572]" />
                        Enlace Institucional y Esquema de Entrevistas
                      </h4>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Coordinación de postulaciones y reclutamiento</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Solicita Servicio (Nombre) */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Solicita Servicio (Nombre)</label>
                      <input
                        type="text"
                        placeholder="Nombre del solicitante o representante"
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.psServicio}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, psServicio: e.target.value })}
                      />
                    </div>

                    {/* Puesto (Solicita) */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Puesto del Solicitante</label>
                      <input
                        type="text"
                        placeholder="Ej. Gerente de Recursos Humanos"
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.puestoPSS}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, puestoPSS: e.target.value })}
                      />
                    </div>

                    {/* Entrevista (Nombre) */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Responsable de Entrevista (Nombre)</label>
                      <input
                        type="text"
                        placeholder="Nombre del reclutador o entrevistador"
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.entrevistador}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, entrevistador: e.target.value })}
                      />
                    </div>

                    {/* Puesto (Entrevista) */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Puesto del Entrevistador</label>
                      <input
                        type="text"
                        placeholder="Ej. Coordinador de Selección"
                        className="border border-slate-200 p-2.5 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                        value={newCompanyForm.puestoEntr}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, puestoEntr: e.target.value })}
                      />
                    </div>

                    {/* Hrio. Entrevista */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Horario de Entrevistas</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Ej. 09:00 a 14:00 hrs"
                          className="w-full border border-slate-200 p-2.5 pl-9 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                          value={newCompanyForm.horarioEntr}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, horarioEntr: e.target.value })}
                        />
                        <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    {/* Días Entrevista */}
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Días de Entrevista</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Ej. Lunes a Viernes"
                          className="w-full border border-slate-200 p-2.5 pl-9 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/15 text-slate-800 text-xs transition-all shadow-sm bg-white"
                          value={newCompanyForm.diaEntr}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, diaEntr: e.target.value })}
                        />
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Institucional Sticky */}
              <div className="bg-white px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 shadow-lg">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Shield className="w-4 h-4 text-[#235b4e] shrink-0" />
                  <span className="font-medium text-[11px]">
                    Campos con <strong className="text-red-500 font-bold">*</strong> son obligatorios para el registro en SIVILAB.
                  </span>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setShowNewCompanyModal(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#235b4e] to-[#8a1a48] hover:from-[#4d0d27] hover:to-[#73153c] text-white font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-300" />
                    Registrar Empresa
                  </button>
                </div>
              </div>
            </form>
          </div>
                  ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Tarjeta Buscador */}
                    {hasPermission('ADMIN_BUSCADORES') && (
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-5">
                        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#235b4e]/10 to-[#235b4e]/5 text-[#235b4e] border border-[#235b4e]/20 shadow-inner">
                            <User size={18} strokeWidth={1.5} />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">Gestionar Candidato</h3>
                            <p className="text-[10px] text-slate-500 mt-0.5">Búsqueda rápida y registro de nuevos perfiles</p>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewBuscadorModal(true);
                            }}
                            className="bg-gradient-to-r from-[#235b4e] to-[#10312b] hover:from-[#10312b] hover:to-[#10312b] text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-md hover:shadow-lg transition-all ml-auto shrink-0 transform hover:scale-[1.02]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Nuevo Candidato
                          </button>
                        </div>
                        
                        <div className="pt-2">
                          <BuscadorSearchSelector
                            placeholder="Buscar candidato por nombre, apellidos, CURP o folio."
                            showRecent={true}
                            onSelect={(b) => handleSelectProxyBuscador(b)}
                          />
                        </div>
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
                        <div className="pt-2">
                          <EmpresaSearchSelector
                            placeholder="Buscar empresa por Razón Social, Nombre Comercial o RFC..."
                            showRecent={true}
                            onSelect={(emp) => handleSelectProxyEmpresa(emp)}
                            onOpenInlineEmpresa={(emp) => setInlineSearchEmpresaModal({ open: true, empresa: emp })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                </div>
              )}

                            {/* <!-- SUB-VISTA BUSCADOR (proxy) --> */}
              {consejeroSubView === 'buscador' && proxyBuscador && (
                <div className="space-y-6 animate-fade-in text-slate-800">
                    {/* Header Minimalista (Botón Regresar y Acciones) */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 text-[9px] font-bold bg-[#bc955c]/10 text-[#a57f2c] rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">
                            Modo Gestión Consejero
                          </span>
                          {(proxyBuscador.estatus === 'I' || proxyBuscador.statusAlta === 'I') && (
                            <span className="px-2 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-800 rounded border border-amber-300 uppercase tracking-wider font-mono flex items-center gap-1">
                              <UserX size={10} />
                              Inhabilitado
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-[#235b4e] mt-1">
                          {proxyBuscador.nombre} {proxyBuscador.paterno || ''} {proxyBuscador.materno || ''}
                        </h3>
                        <p className="text-[10px] text-slate-500 font-mono">
                          CURP: {proxyBuscador.curp || '-'} | Folio: {proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || '-'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {(proxyBuscador.estatus === 'I' || proxyBuscador.statusAlta === 'I') ? (
                          <button
                            type="button"
                            onClick={() => setShowAperturaModal(true)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1 shadow-sm"
                            title="Reactivar el expediente de este candidato"
                          >
                            <FolderOpen className="w-3 h-3" />
                            Apertura de Expediente
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowInhabilitarModal(true)}
                            className="bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1 border border-amber-300"
                            title="Inhabilitar candidato y terminar con el seguimiento"
                          >
                            <UserX className="w-3 h-3" />
                            Inhabilitar
                          </button>
                        )}
                        <button
                          onClick={() => { setConsejeroSubView('menu'); }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1 border border-slate-300"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          Regresar
                        </button>
                      </div>
                    </div>

                    {/* Banner Informativo si está inhabilitado */}
                    {(proxyBuscador.estatus === 'I' || proxyBuscador.statusAlta === 'I') && (
                      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                            <AlertTriangle size={20} />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                              Expediente Inhabilitado • Seguimiento Concluido
                            </h4>
                            <p className="text-[11px] text-amber-700 mt-0.5">
                              Este candidato ha sido marcado como inhabilitado para no recibir llamadas ni seguimiento. Si desea reanudar el servicio, realice una apertura de expediente.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAperturaModal(true)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow hover:shadow-md transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                        >
                          <FolderOpen size={14} />
                          Apertura de Expediente
                        </button>
                      </div>
                    )}

                    {/* Navegación Tabstrip */}
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm">
                      {[
                        { id: 'perfil', label: 'Perfil', icon: User },
                        { id: 'ofertas', label: 'Ofertas (Match)', icon: Zap },
                        { id: 'eventos', label: 'Eventos', icon: Calendar },
                        { id: 'evaluaciones', label: 'Psicometría', icon: Shield },
                        { id: 'seguimiento', label: 'Seguimiento', icon: BarChart2 }
                      ].map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => setBuscadorProxyTab(tab.id as any)}
                          className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-md font-bold text-[10.5px] sm:text-[11px] uppercase tracking-wider transition-all whitespace-nowrap ${
                            buscadorProxyTab === tab.id
                              ? 'bg-[#235b4e] text-white shadow-md transform scale-[1.02]'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-[#235b4e]'
                          }`}
                        >
                          <tab.icon size={14} className={buscadorProxyTab === tab.id ? 'text-white' : 'text-slate-400'} />
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* CONTENIDO TABS */}
                    <div className="bg-white p-3 sm:p-6 rounded-xl border border-slate-200 shadow-sm min-h-[500px]">
                    
                    {/* TAB 1: PERFIL (Acciones + Grid de Datos) */}
                    {buscadorProxyTab === 'perfil' && (
                      <div className="animate-fade-in space-y-4 sm:space-y-6">
                        {showEditBuscadorModal ? (
                          <div className="bg-white rounded-2xl border border-gob-border w-full flex flex-col shadow-md overflow-hidden">
            {/* Modal Header con alto contraste institucional */}
            <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white p-4.5 flex justify-between items-center border-b-2 border-[#bc955c] shadow-md shrink-0">
              <div className="flex-1 mr-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2.5 text-white drop-shadow-sm">
                    <User className="w-5 h-5 text-[#f5d085]" />
                    Perfil del Candidato: {proxyBuscador.nombre} {proxyBuscador.paterno || ''}
                  </h3>
                  {(proxyBuscador.id || proxyBuscador.cveSolicitante) && (
                    <span className="bg-[#bc955c] text-white text-xs font-black px-3 py-1 rounded-md shadow-sm uppercase tracking-wider flex items-center gap-1.5 border border-white/40">
                      <span className="opacity-90">ID Buscador:</span>
                      <span className="text-white font-mono text-sm underline decoration-white/60 font-black">#{proxyBuscador.id || proxyBuscador.cveSolicitante}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-100 font-medium uppercase mt-1 tracking-wide">
                  Edición integral de datos personales, estudios, entorno socioeconómico y perfilamiento
                </p>
              </div>
              <button 
                onClick={() => setShowEditBuscadorModal(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 text-2xl font-bold cursor-pointer transition-colors ml-4 leading-none"
                title="Cerrar modal"
              >
                &times;
              </button>
            </div>

            <div className="flex flex-col p-3 sm:p-6 pt-2">
              <BuscadorProfileForm 
                formData={editBuscadorForm} 
                setFormData={setEditBuscadorForm} 
                token={token}
                isBuscadorView={false} 
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 p-4 border-t border-gob-border bg-slate-50/70 shrink-0">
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
                  const scrollEl = document.getElementById('buscador-profile-scroll-container');
                  if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 40) {
                    const isAtBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 60;
                    if (!isAtBottom) {
                      scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
                      showToast('Atención: Campos Inferiores', 'Por favor revisa y valida los campos de la parte inferior antes de guardar.');
                      return;
                    }
                  }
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
                className="bg-[#235b4e] hover:bg-[#1a473d] disabled:bg-slate-400 text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-all cursor-pointer shadow-sm flex items-center gap-2"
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
                        ) : showExpedienteModal ? (
                          <ExpedienteBuscadorModal
                            token={token || ''}
                            buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante}
                            buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            inline={true}
                            fromCitadosEventos={expedienteFromCitadosEventos}
                            onBuscadorStatusChanged={() => {
                              if (seguimientoFilterMonth) {
                                loadSeguimientoContent(seguimientoMainTab, seguimientoBuscadoresSubTab, seguimientoOfertasSubTab, seguimientoFilterOffice, seguimientoFilterMonth);
                              }
                            }}
                            onClose={() => {
                              setShowExpedienteModal(false);
                              setSelectedExpedienteBuscador(null);
                              setExpedienteFromCitadosEventos(false);
                            }}
                          />
                        ) : showSolicitudModal ? (
                          <BuscadorSolicitudModal
                            isOpen={true}
                            isInline={true}
                            onClose={() => setShowSolicitudModal(false)}
                            token={token || ''}
                            seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante}
                            seekerName={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            onSolicitudUpdated={refreshSeekerSolicitudes}
                          />
                        ) : showGenerarCvModal ? (
                          <div className="bg-white rounded-2xl border border-gob-border w-full flex flex-col p-4 md:p-6 space-y-4 shadow-md print:h-auto print:max-h-none print:w-full print:shadow-none print:border-none print:p-0">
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
                      cvStyleTemplate === 'classic' ? 'bg-[#235b4e] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                        <div className="border-b-4 border-[#235b4e] pb-6 mb-6">
                          <div className="flex justify-between items-start">
                            <div>
                              <h1 className="text-3xl font-extrabold text-[#235b4e] uppercase tracking-wide">
                                {editBuscadorForm.nombre || proxyBuscador.nombre} {editBuscadorForm.paterno || proxyBuscador.paterno} {editBuscadorForm.materno || proxyBuscador.materno}
                              </h1>
                              <h2 className="text-sm font-bold text-[#bc955c] uppercase tracking-widest mt-1">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </h2>
                            </div>
                            <div className="text-right text-[11px] font-mono text-slate-500">
                              <div className="font-bold text-[#235b4e]">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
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
                          <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b-2 border-[#235b4e]/20 pb-1 mb-2">
                            Semblanza Profesional / Resumen Curricular
                          </h3>
                          <div 
                            className="text-xs text-slate-700 leading-relaxed font-sans prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(editBuscadorForm.otrosestudios) }}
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
                        <div className="font-bold text-[#235b4e] uppercase tracking-wider">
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
                        ) : showRegistrarLlamadaExpediente ? (
                          <RegistrarLlamadaExpedienteModal
                            token={token || ''}
                            isInline={true}
                            solicitanteId={proxyBuscador.id || proxyBuscador.cveSolicitante}
                            candidatoNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            candidatoCurp={proxyBuscador.curp}
                            candidatoTelefono={proxyBuscador.telefono}
                            candidatoEmail={proxyBuscador.email}
                            onClose={() => setShowRegistrarLlamadaExpediente(false)}
                            onLlamadaRegistrada={() => {
                              showToast('Llamada Registrada', 'La llamada se registró correctamente como atención libre en el expediente.');
                            }}
                          />
                        ) : showInhabilitarModal ? (
                          <InhabilitarExpedienteModal
                            token={token || ''}
                            isInline={true}
                            solicitanteId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
                            buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
                            candidatoNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            candidatoCurp={proxyBuscador.curp}
                            candidatoTelefono={proxyBuscador.telefono}
                            candidatoEmail={proxyBuscador.email}
                            onClose={() => setShowInhabilitarModal(false)}
                            onInhabilitado={async () => {
                              setProxyBuscador((prev: any) => prev ? { ...prev, estatus: 'I', statusAlta: 'I' } : prev);
                              const sId = proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio;
                              if (sId) { try { const p = await api.getBuscadorProfileById(token, sId); if (p) setProxyBuscador((prev: any) => ({ ...prev, ...p })); } catch {} }
                              showToast('Expediente Inhabilitado', 'El candidato ha sido inhabilitado y su seguimiento concluido.');
                            }}
                          />
                        ) : showAperturaModal ? (
                          <AperturaExpedienteModal
                            token={token || ''}
                            isInline={true}
                            solicitanteId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
                            buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio}
                            candidatoNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`.trim()}
                            candidatoCurp={proxyBuscador.curp}
                            candidatoTelefono={proxyBuscador.telefono}
                            candidatoEmail={proxyBuscador.email}
                            onClose={() => setShowAperturaModal(false)}
                            onExpedienteAbierto={async () => {
                              setProxyBuscador((prev: any) => prev ? { ...prev, estatus: 'A', statusAlta: 'A' } : prev);
                              const sId = proxyBuscador.id || proxyBuscador.cveSolicitante || proxyBuscador.CveSolicitante || proxyBuscador.folio;
                              if (sId) { try { const p = await api.getBuscadorProfileById(token, sId); if (p) setProxyBuscador((prev: any) => ({ ...prev, ...p })); } catch {} }
                              showToast('Expediente Reactivado', 'El expediente ha sido reactivado exitosamente con apertura formal.');
                            }}
                          />
                        ) : (
                          <>
                        {/* Seccion 1: Botones de Acción Superiores */}
                        <div className="bg-slate-50 p-3 sm:p-6 rounded-2xl border border-slate-200">
                          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#bc955c]/10 to-[#bc955c]/5 text-[#bc955c] flex items-center justify-center border border-[#bc955c]/20 shadow-inner">
                              <Sparkles size={18} strokeWidth={1.5} />
                            </div>
                            <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">Acciones de Gestión</h4>
                          </div>
                          
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                            <button
                              onClick={async () => {
                                try {
                                  const fullProfile = await api.getBuscadorProfileById(token, proxyBuscador.id);
                                  setEditBuscadorForm({ ...proxyBuscador, ...fullProfile });
                                } catch {
                                  setEditBuscadorForm({ ...proxyBuscador });
                                }
                                setShowEditBuscadorModal(true);
                              }}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <User size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Editar Perfil</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowExpedienteModal(true)}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-purple-50 hover:border-purple-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <FileText size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Expediente</span>
                            </button>


                            <button
                              type="button"
                              onClick={() => setShowSolicitudModal(true)}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-200 hover:shadow-md transition-all group cursor-pointer"
                              title="Ver y gestionar la solicitud activa de empleo"
                            >
                              <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <FileCheck size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Solicitud Activa</span>
                            </button>

                            <button
                              onClick={async () => {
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
                              }}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <Printer size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Generar CV BT</span>
                            </button>
                            
                            <button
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
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 group-hover:bg-rose-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <CalendarPlus size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Agendar Cita</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowRegistrarLlamadaExpediente(true)}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 hover:shadow-md transition-all group cursor-pointer"
                              title="Registrar llamada no concretada como atención libre en el expediente"
                            >
                              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <PhoneCall size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Registrar Llamada</span>
                            </button>

                            {/* Inhabilitar o Apertura de Expediente */}
                            {(proxyBuscador.estatus === 'I' || proxyBuscador.statusAlta === 'I') ? (
                              <button
                                type="button"
                                onClick={() => setShowAperturaModal(true)}
                                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-400 hover:shadow-md transition-all group cursor-pointer"
                                title="Reactivar el candidato y realizar apertura formal de expediente"
                              >
                                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                                  <FolderOpen size={20} />
                                </div>
                                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide text-center">Apertura Expediente</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setShowInhabilitarModal(true)}
                                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-300 hover:shadow-md transition-all group cursor-pointer"
                                title="Inhabilitar candidato y concluir seguimiento por desinterés momentáneo"
                              >
                                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white flex items-center justify-center transition-colors">
                                  <UserX size={20} />
                                </div>
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Inhabilitar Candidato</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Seccion 2: Datos del Perfil (Debajo de los botones) */}
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#235b4e]/10 to-[#235b4e]/5 text-[#235b4e] flex items-center justify-center border border-[#235b4e]/10 shadow-inner">
                              <User size={18} strokeWidth={1.5} />
                            </div>
                            <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">Perfil del Candidato</h4>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-medium">
                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Briefcase size={12} /> Puesto de Interés
                              </span>
                              <span className="text-slate-800 font-bold text-sm">
                                {(() => {
                                  const activeSol = seekerSolicitudes?.find(s => s?.estatus === 1 || s?.Estatus === 1);
                                  const pSol = activeSol?.puestoSol || activeSol?.PuestoSol || activeSol?.PUESTO_SOL;
                                  const ocu = activeSol?.ocupacionDesc || activeSol?.OcupacionDesc || proxyBuscador?.ocupacionPrincipal?.descripcion || proxyBuscador?.ocupacion || 'Sin Ocupación Registrada';
                                  return pSol ? (
                                    <>{pSol} <span className="text-slate-400 font-normal text-xs block mt-0.5">{ocu}</span></>
                                  ) : (
                                    <>{ocu}</>
                                  );
                                })()}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <GraduationCap size={12} /> Escolaridad
                              </span>
                              <span className="text-slate-700 font-bold text-sm">{proxyBuscador.escolaridad?.descripcion || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <MapPin size={12} /> Municipio
                              </span>
                              <span className="text-slate-700 font-bold text-sm">{proxyBuscador.municipio?.nombre || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Mail size={12} /> Email
                              </span>
                              <span className="text-slate-700 font-bold text-sm truncate" title={proxyBuscador.email}>{proxyBuscador.email || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Phone size={12} /> Teléfono
                              </span>
                              <span className="text-slate-700 font-bold text-sm">{proxyBuscador.telefono || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Award size={12} /> Habilidades
                              </span>
                              {(() => {
                                const activeSol = seekerSolicitudes?.find(s => s?.estatus === 1 || s?.Estatus === 1) || seekerSolicitudes?.[0];
                                const raw = activeSol?.conocimientoyHabilidades || activeSol?.ConocimientoyHabilidades || activeSol?.habilidades || activeSol?.Habilidades || proxyBuscador?.habilidades || '';

                                if (!raw || !raw.trim()) {
                                  return <span className="text-slate-700 font-bold text-sm">—</span>;
                                }

                                let habPart = '';
                                let compPart = '';
                                if (raw.includes('[Habilidades:')) {
                                  habPart = raw.split('[Habilidades:')[1]?.split(']')[0]?.trim() || '';
                                }
                                if (raw.includes('[Competencias:')) {
                                  compPart = raw.split('[Competencias:')[1]?.split(']')[0]?.trim() || '';
                                }
                                const basePart = raw.split('[Competencias:')[0]?.split('[Habilidades:')[0]?.trim() || '';

                                const mainSkills = habPart || compPart || basePart;
                                const secondary = (habPart && compPart)
                                  ? compPart
                                  : ((habPart || compPart) && basePart)
                                    ? basePart
                                    : '';

                                const tooltipText = [
                                  habPart ? `Habilidades: ${habPart}` : '',
                                  compPart ? `Competencias: ${compPart}` : '',
                                  basePart ? `Conocimientos: ${basePart}` : ''
                                ].filter(Boolean).join(' | ') || raw;

                                return (
                                  <div className="flex flex-col justify-center" title={tooltipText}>
                                    <span className="text-slate-700 font-bold text-sm line-clamp-2 leading-tight">
                                      {mainSkills}
                                    </span>
                                    {secondary && secondary !== mainSkills && (
                                      <span className="text-slate-400 font-normal text-xs block mt-0.5 truncate" title={secondary}>
                                        {secondary}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                          </>
                        )}
                      </div>
                    )}
                    
                    {/* TAB 2: OFERTAS MATCH */}
                    {buscadorProxyTab === 'ofertas' && (
                      <div className="animate-fade-in flex flex-col h-[85vh] min-h-[750px] border border-slate-200 rounded-xl overflow-hidden bg-slate-50 shadow-inner">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3 bg-white px-6 pt-5 shrink-0 shadow-sm z-10 relative">
                          <div className="flex items-center gap-3">
                            <h4 className="text-base font-extrabold text-[#003B5C] uppercase tracking-wide flex items-center gap-2">
                              <Zap className="w-5 h-5 text-[#bc955c]" />
                              SIVILAB Match Engine
                            </h4>
                            {matchSearchResultsFeedback && (
                              <span className="bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1 shadow-sm">
                                <Sparkles className="w-3 h-3 text-emerald-600" />
                                Búsqueda: {matchSearchResultsFeedback.count} vacante(s)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {initialMatchJobsBackup && (
                              <button
                                onClick={handleResetMatchVacanciesSearch}
                                className="text-[11px] bg-amber-50 hover:bg-amber-100 text-amber-800 px-3 py-1.5 rounded-lg font-bold uppercase tracking-wider border border-amber-300 transition-all flex items-center gap-1.5 shadow-sm"
                                title="Restablecer al listado de vacantes recomendadas por Match inicial"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Restablecer Top Match
                              </button>
                            )}
                            <span className="text-[11px] bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-bold uppercase tracking-wider border border-slate-200">
                              {proxyBuscadorJobs?.length || 0} Vacantes {matchSearchResultsFeedback ? 'Evaluadas' : 'Compatibles'}
                            </span>
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
                          {(() => {
                            const getEscolaridadName = (v: any) => {
                              if (v?.escolaridad?.descripcion) return v.escolaridad.descripcion;
                              if (typeof v?.escolaridad === 'string') return v.escolaridad;
                              if (v?.cveEscolaridadMin) {
                                const map: Record<number, string> = {
                                  1: 'Sabe Leer y Escribir',
                                  2: 'Primaria',
                                  3: 'Secundaria',
                                  4: 'Preparatoria / Bachillerato',
                                  5: 'Carrera Técnica',
                                  6: 'Licenciatura / Profesional',
                                  7: 'Maestría',
                                  8: 'Doctorado'
                                };
                                return map[v.cveEscolaridadMin] || 'Secundaria';
                              }
                              return 'Primaria / Secundaria';
                            };

                            const uniqueMunicipios = Array.from(new Set(proxyBuscadorJobs?.map((r: any) => r.vacante?.municipio?.nombre).filter(Boolean))) as string[];
                            const uniqueEscolaridades = Array.from(new Set(proxyBuscadorJobs?.map((r: any) => getEscolaridadName(r.vacante)).filter(Boolean))) as string[];
                            const isSearchActive = !!matchSearchResultsFeedback;
                            
                            const matchEdadRanges = [
                              { label: 'Cualquier Rango de Edad', value: '', min: 0, max: 999 },
                              { label: '18 a 25 años', value: '18-25', min: 18, max: 25 },
                              { label: '26 a 35 años', value: '26-35', min: 26, max: 35 },
                              { label: '36 a 45 años', value: '36-45', min: 36, max: 45 },
                              { label: '46 a 55 años', value: '46-55', min: 46, max: 55 },
                              { label: '56 años o más', value: '56+', min: 56, max: 99 },
                            ];

                            const filteredProxyJobs = proxyBuscadorJobs?.filter((rec: any) => {
                              const v = rec.vacante;
                              const mUnidad = matchUnidadFilter ? 
                                (String(v?.cveUnOperativa) === matchUnidadFilter || 
                                 String(v?.empresa?.cveUnOperativa) === matchUnidadFilter) : true;
                              const mMunicipio = matchMunicipioFilter ? v?.municipio?.nombre === matchMunicipioFilter : true;
                              
                              const mEscolaridad = matchEscolaridadFilter ? (
                                getEscolaridadName(v).toLowerCase().includes(matchEscolaridadFilter.toLowerCase())
                              ) : true;

                              const mEdad = (() => {
                                if (!matchEdadFilter) return true;
                                const range = matchEdadRanges.find(r => r.value === matchEdadFilter);
                                if (!range || !range.value) return true;
                                const minV = v?.edadMinima ?? v?.edadMin ?? v?.edad1 ?? 18;
                                const maxV = v?.edadMaxima ?? v?.edadMax ?? v?.edad2 ?? 60;
                                return Number(minV) <= range.max && Number(maxV) >= range.min;
                              })();

                              // Si no es búsqueda directa por folio/término, asegurar que no aparezcan ofertas vencidas en el Match inicial
                              const isExpired = v?.isVencida ?? (
                                v?.estatus === 4 || 
                                (v?.vigencia && new Date(v.vigencia).setHours(0,0,0,0) < new Date().setHours(0,0,0,0))
                              );
                              if (!isSearchActive && isExpired) return false;

                              const mFavorite = filterOnlyFavorites ? favoriteJobIds.has(v?.cveVacante || v?.id) : true;

                              return mUnidad && mMunicipio && mEscolaridad && mEdad && mFavorite;
                            }) || [];

                            const hasActiveFilters = Boolean(
                              matchUnidadFilter || 
                              matchMunicipioFilter || 
                              matchEscolaridadFilter || 
                              matchEdadFilter || 
                              filterOnlyFavorites ||
                              vacancyMatchSearchQuery ||
                              matchSearchResultsFeedback
                            );

                            const handleClearAllFilters = () => {
                              setMatchUnidadFilter('');
                              setMatchMunicipioFilter('');
                              setMatchEscolaridadFilter('');
                              setMatchEdadFilter('');
                              setFilterOnlyFavorites(false);
                              if (initialMatchJobsBackup) {
                                handleResetMatchVacanciesSearch();
                              } else {
                                setVacancyMatchSearchQuery('');
                              }
                            };

                            return (
                              <>
                                {/* LADO IZQUIERDO: PANEL DE FILTROS */}
                                <div className="w-full lg:w-[330px] border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col lg:overflow-y-auto shrink-0 shadow-[2px_0_10px_rgba(0,0,0,0.02)] relative z-10">
                                  
                                  {/* Encabezado de Filtros */}
                                  <div className="p-4 border-b border-slate-200 bg-slate-50/70 sticky top-0 z-10 shadow-2xs flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <Filter className="w-4 h-4 text-[#bc955c]" />
                                      <h5 className="text-xs font-black uppercase tracking-wider text-slate-800">
                                        Filtros de Búsqueda
                                      </h5>
                                    </div>
                                    {hasActiveFilters && (
                                      <button
                                        type="button"
                                        onClick={handleClearAllFilters}
                                        className="text-[10px] font-bold text-[#7a163e] hover:underline uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                                        title="Limpiar todos los filtros"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        Limpiar
                                      </button>
                                    )}
                                  </div>

                                  <div className="p-4 space-y-4">
                                    {/* Búsqueda por Puesto / Folio / Empresa */}
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                        <Search className="w-3.5 h-3.5 text-[#bc955c]" />
                                        Buscar Oferta (Puesto / Folio)
                                      </span>

                                      <form onSubmit={handleSearchMatchVacancies} className="flex flex-col gap-2">
                                        <div className="relative">
                                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                          <input
                                            type="text"
                                            value={vacancyMatchSearchQuery}
                                            onChange={(e) => setVacancyMatchSearchQuery(e.target.value)}
                                            placeholder="Puesto, folio (VAC-...) o empresa..."
                                            className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all"
                                          />
                                          {vacancyMatchSearchQuery && (
                                            <button
                                              type="button"
                                              onClick={() => setVacancyMatchSearchQuery('')}
                                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 text-xs font-bold cursor-pointer"
                                            >
                                              ✕
                                            </button>
                                          )}
                                        </div>

                                        <button
                                          type="submit"
                                          disabled={isSearchingMatchVacancies}
                                          className="w-full bg-[#003B5C] hover:bg-[#00263d] text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                                        >
                                          {isSearchingMatchVacancies ? (
                                            <span className="flex items-center gap-1">
                                              <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> Evaluando...
                                            </span>
                                          ) : (
                                            <>
                                              <Zap className="w-3.5 h-3.5 text-amber-300" />
                                              Evaluar Compatibilidad
                                            </>
                                          )}
                                        </button>
                                      </form>

                                      {matchSearchResultsFeedback && (
                                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-2 rounded-lg text-[10px] flex items-center justify-between font-medium">
                                          <span>
                                            Búsqueda: <strong>{matchSearchResultsFeedback.count}</strong> oferta(s)
                                          </span>
                                          <button
                                            type="button"
                                            onClick={handleResetMatchVacanciesSearch}
                                            className="text-emerald-700 hover:text-emerald-900 font-bold ml-1.5 uppercase text-[9px] cursor-pointer"
                                          >
                                            ✕ Cerrar
                                          </button>
                                        </div>
                                      )}
                                    </div>

                                    {/* Filtro: Ofertas Favoritas */}
                                    <div className={`p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                                      filterOnlyFavorites 
                                        ? 'bg-amber-50/80 border-amber-300 ring-1 ring-amber-300/60 shadow-2xs' 
                                        : 'bg-slate-50 border-slate-200'
                                    }`}>
                                      <div className="flex items-center gap-2 select-none cursor-pointer" onClick={() => setFilterOnlyFavorites(!filterOnlyFavorites)}>
                                        <Star className={`w-4 h-4 transition-colors ${filterOnlyFavorites || favoriteJobIds.size > 0 ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}`} />
                                        <div>
                                          <span className="text-xs font-bold text-slate-800 block">Sólo Favoritas</span>
                                          <span className="text-[10px] text-slate-500 font-medium block">
                                            {favoriteJobIds.size} {favoriteJobIds.size === 1 ? 'guardada' : 'guardadas'}
                                          </span>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setFilterOnlyFavorites(!filterOnlyFavorites)}
                                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                                          filterOnlyFavorites ? 'bg-amber-500' : 'bg-slate-300'
                                        }`}
                                        title={filterOnlyFavorites ? "Mostrar todas" : "Mostrar sólo favoritas"}
                                      >
                                        <span
                                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                            filterOnlyFavorites ? 'translate-x-4' : 'translate-x-0'
                                          }`}
                                        />
                                      </button>
                                    </div>

                                    {/* Filtro: Unidad Operativa */}
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                                        Unidad Operativa
                                      </label>
                                      <select 
                                        value={matchUnidadFilter}
                                        onChange={(e) => setMatchUnidadFilter(e.target.value)}
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all font-medium cursor-pointer"
                                      >
                                        <option value="">Todas las Unidades Operativas</option>
                                        {centrosAtencion?.filter((c: any) => [1,2,3,4,5,7].includes(c.id)).map((c: any) => (
                                          <option key={c.id} value={c.id}>{c.nombre}</option>
                                        ))}
                                      </select>
                                    </div>

                                    {/* Filtro: Municipio */}
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                                        Municipio
                                      </label>
                                      <select 
                                        value={matchMunicipioFilter}
                                        onChange={(e) => setMatchMunicipioFilter(e.target.value)}
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all font-medium cursor-pointer"
                                      >
                                        <option value="">Todos los Municipios</option>
                                        {uniqueMunicipios.map((m, i) => (
                                          <option key={i} value={m}>{m}</option>
                                        ))}
                                      </select>
                                    </div>

                                    {/* Filtro: Escolaridad */}
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                        <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
                                        Nivel de Escolaridad
                                      </label>
                                      <select 
                                        value={matchEscolaridadFilter}
                                        onChange={(e) => setMatchEscolaridadFilter(e.target.value)}
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all font-medium cursor-pointer"
                                      >
                                        <option value="">Todas las Escolaridades</option>
                                        {uniqueEscolaridades.length > 0 ? (
                                          uniqueEscolaridades.map((esc, i) => (
                                            <option key={i} value={esc}>{esc}</option>
                                          ))
                                        ) : (
                                          <>
                                            <option value="Primaria">Primaria</option>
                                            <option value="Secundaria">Secundaria</option>
                                            <option value="Preparatoria">Preparatoria / Bachillerato</option>
                                            <option value="Técnico">Técnico Superior</option>
                                            <option value="Licenciatura">Licenciatura / Profesional</option>
                                            <option value="Maestría">Maestría / Posgrado</option>
                                          </>
                                        )}
                                      </select>
                                    </div>

                                    {/* Filtro: Rango de Edad */}
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5 text-slate-500" />
                                        Rango de Edad
                                      </label>
                                      <select 
                                        value={matchEdadFilter}
                                        onChange={(e) => setMatchEdadFilter(e.target.value)}
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all font-medium cursor-pointer"
                                      >
                                        {matchEdadRanges.map((r, i) => (
                                          <option key={i} value={r.value}>{r.label}</option>
                                        ))}
                                      </select>
                                    </div>

                                    {/* Resumen de Filtros */}
                                    <div className="pt-3 border-t border-slate-200 text-center">
                                      <span className="text-[11px] font-bold text-slate-500 block">
                                        {filteredProxyJobs.length} {filteredProxyJobs.length === 1 ? 'oferta compatible' : 'ofertas compatibles'}
                                      </span>
                                      {hasActiveFilters && (
                                        <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                                          Filtros aplicados activamente
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* LADO DERECHO: VACANTES U OFERTAS */}
                                <div className="flex-1 min-w-0 bg-slate-100/70 lg:overflow-y-auto p-3 sm:p-4 space-y-4 relative z-0">
                                  {filteredProxyJobs.length > 0 ? (
                                    filteredProxyJobs.map((rec: any, idx: number) => {
                                      const vacante = rec.vacante;
                                      const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                      const isVencida = vacante?.isVencida ?? (
                                        vacante?.estatus === 4 ||
                                        (vacante?.vigencia && new Date(vacante.vigencia).setHours(0,0,0,0) < new Date().setHours(0,0,0,0))
                                      );
                                      const isMapOpen = activeMapJobId === (vacante?.id || vacante?.cveVacante);
                                      const matchBg = scoreTotal >= 85 
                                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-white border-emerald-600' 
                                        : scoreTotal >= 70 
                                          ? 'bg-gradient-to-r from-blue-500 to-blue-400 text-white border-blue-600' 
                                          : 'bg-gradient-to-r from-amber-500 to-amber-400 text-white border-amber-600';

                                      return (
                                        <div 
                                          key={vacante?.id || vacante?.cveVacante || idx}
                                          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col gap-3.5 group"
                                        >
                                          {/* Acento lateral */}
                                          <div className={`absolute top-0 left-0 w-1.5 h-full ${scoreTotal >= 85 ? 'bg-emerald-500' : scoreTotal >= 70 ? 'bg-blue-500' : 'bg-amber-500'}`}></div>

                                          {/* Cabecera de la Tarjeta */}
                                          <div className="flex justify-between items-start gap-3 pl-1">
                                            <div className="min-w-0 flex-1">
                                              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                                <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase tracking-wider border border-slate-300 flex items-center gap-1 shadow-2xs">
                                                  Folio: #{vacante?.cveVacante || vacante?.id}
                                                </span>
                                                <span className={`px-2 py-0.5 text-[10px] font-black uppercase rounded-md border shadow-2xs ${matchBg}`}>
                                                  ⚡ {scoreTotal}% Match
                                                </span>
                                                {vacante?.isPremium && (
                                                  <span className="bg-gradient-to-r from-amber-200 to-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 text-[9px] font-extrabold uppercase rounded shadow-2xs flex items-center gap-1 tracking-wider">
                                                    <Award className="w-3 h-3" /> Premium
                                                  </span>
                                                )}
                                                <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-slate-200 flex items-center gap-1">
                                                  <CheckCircle2 className="w-3 h-3 text-[#4a90e2]" /> Verificada
                                                </span>
                                                {isVencida && (
                                                  <span className="bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 text-[9px] font-extrabold uppercase rounded shadow-2xs flex items-center gap-1 tracking-wider animate-pulse">
                                                    ⚠️ Oferta Vencida
                                                  </span>
                                                )}
                                              </div>

                                              <h3 className="text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                                                {vacante?.puestoOfrecido}
                                              </h3>
                                              <div className="flex items-center gap-1.5 text-xs text-slate-600 font-bold uppercase tracking-wider mt-0.5">
                                                <CheckCircle2 className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />
                                                <span className="text-[#bc955c] font-black">{vacante?.empresa?.nombre}</span>
                                              </div>
                                            </div>

                                            {/* Acciones de Cabecera */}
                                            <div className="flex items-center gap-1 shrink-0">
                                              <button 
                                                type="button" 
                                                onClick={() => toggleFavoriteJob(vacante)}
                                                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                                                  favoriteJobIds.has(vacante?.cveVacante || vacante?.id)
                                                    ? 'text-amber-500 bg-amber-50 hover:bg-amber-100 ring-1 ring-amber-300 shadow-2xs'
                                                    : 'text-slate-400 hover:text-amber-500 hover:bg-slate-50'
                                                }`}
                                                title={favoriteJobIds.has(vacante?.cveVacante || vacante?.id) ? "Quitar de favoritos" : "Guardar en favoritos"}
                                              >
                                                <Star className={`w-4 h-4 transition-transform ${favoriteJobIds.has(vacante?.cveVacante || vacante?.id) ? 'fill-amber-400 text-amber-500 scale-110' : ''}`} />
                                              </button>
                                              <button 
                                                type="button" 
                                                onClick={() => setSharingVacancy(vacante)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#003B5C] hover:bg-slate-100 transition-colors cursor-pointer" 
                                                title="Compartir oferta (WhatsApp, Copiar ficha)"
                                              >
                                                <Share2 className="w-4 h-4" />
                                              </button>
                                            </div>
                                          </div>

                                          {/* Alerta de Oferta Vencida */}
                                          {isVencida && (
                                            <div className="bg-amber-50 border-l-4 border-amber-500 p-2.5 rounded-r flex items-center gap-2 text-amber-900 text-xs font-medium pl-3">
                                              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                              <span>
                                                <strong>Atención:</strong> Esta oferta se encuentra <strong>vencida</strong> {vacante?.vigencia ? `(fecha límite: ${new Date(vacante.vigencia).toLocaleDateString('es-MX')})` : ''}. Se muestra debido a búsqueda directa por folio.
                                              </span>
                                            </div>
                                          )}

                                          {/* Atributos / Datos Clave en Grid de Pills */}
                                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs pl-1">
                                            {/* Sueldo */}
                                            <div className="bg-emerald-50/70 border border-emerald-100 p-2 rounded-lg flex items-center gap-2">
                                              <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-emerald-700">Sueldo Ofrecido</span>
                                                <span className="font-black text-slate-800 text-xs truncate block">${vacante?.salario?.toLocaleString() || 'No especificado'}</span>
                                              </div>
                                            </div>

                                            {/* Municipio / Distancia */}
                                            <div className="bg-indigo-50/70 border border-indigo-100 p-2 rounded-lg flex items-center gap-2">
                                              <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-indigo-700">Ubicación</span>
                                                <span className="font-bold text-slate-800 text-xs truncate block" title={vacante?.municipio?.nombre}>
                                                  {vacante?.municipio?.nombre || 'Chiapas'} {vacante?.distanciaKm !== undefined ? `(${vacante.distanciaKm} km)` : ''}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Escolaridad */}
                                            <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg flex items-center gap-2">
                                              <GraduationCap className="w-4 h-4 text-slate-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-slate-500">Escolaridad</span>
                                                <span className="font-bold text-slate-800 text-xs truncate block" title={vacante?.escolaridad?.descripcion || (typeof vacante?.escolaridad === 'string' ? vacante?.escolaridad : '')}>
                                                  {vacante?.escolaridad?.descripcion || 
                                                   (typeof vacante?.escolaridad === 'string' ? vacante?.escolaridad : '') || 
                                                   (vacante?.cveEscolaridadMin ? (
                                                     vacante.cveEscolaridadMin === 1 ? 'Sabe Leer y Escribir' :
                                                     vacante.cveEscolaridadMin === 2 ? 'Primaria' :
                                                     vacante.cveEscolaridadMin === 3 ? 'Secundaria' :
                                                     vacante.cveEscolaridadMin === 4 ? 'Preparatoria / Bachillerato' :
                                                     vacante.cveEscolaridadMin === 5 ? 'Carrera Técnica' :
                                                     vacante.cveEscolaridadMin === 6 ? 'Licenciatura / Profesional' :
                                                     vacante.cveEscolaridadMin === 7 ? 'Maestría' :
                                                     vacante.cveEscolaridadMin === 8 ? 'Doctorado' : 'Secundaria'
                                                   ) : 'Primaria / Secundaria')}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Rango de Edad */}
                                            <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg flex items-center gap-2">
                                              <Users className="w-4 h-4 text-slate-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-slate-500">Edad Requerida</span>
                                                <span className="font-bold text-slate-800 text-xs truncate block">
                                                  {(() => {
                                                    const eMin = vacante?.edadMinima ?? vacante?.edadMin ?? vacante?.edad1;
                                                    const eMax = vacante?.edadMaxima ?? vacante?.edadMax ?? vacante?.edad2;
                                                    if (eMin && eMax) return `${eMin} a ${eMax} años`;
                                                    if (eMin) return `Desde ${eMin} años`;
                                                    if (eMax) return `Hasta ${eMax} años`;
                                                    return '18 a 60 años';
                                                  })()}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Plazas */}
                                            <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg flex items-center gap-2">
                                              <Users className="w-4 h-4 text-blue-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-slate-500">Plazas</span>
                                                <span className="font-bold text-slate-800 text-xs truncate block">{vacante?.noPlazas || 1} {vacante?.noPlazas === 1 ? 'plaza' : 'plazas'}</span>
                                              </div>
                                            </div>

                                            {/* Vigencia */}
                                            <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg flex items-center gap-2">
                                              <Calendar className="w-4 h-4 text-slate-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-slate-500">Vigencia</span>
                                                <span className={`font-bold text-xs truncate block ${isVencida ? 'text-rose-600' : 'text-slate-800'}`}>
                                                  {vacante?.vigencia ? new Date(vacante.vigencia).toLocaleDateString('es-MX') : 'No especificada'}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Modalidad y Jornada */}
                                            <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg flex items-center gap-2 col-span-2">
                                              <Briefcase className="w-4 h-4 text-amber-600 shrink-0" />
                                              <div className="min-w-0">
                                                <span className="block text-[9px] uppercase font-bold text-slate-500">Modalidad / Jornada</span>
                                                <span className="font-bold text-slate-800 text-xs truncate block">
                                                  {vacante?.modalidad || 'Presencial'} • {vacante?.tipoEmpleo?.descripcion || 'Tiempo Completo'} • {vacante?.tipoContrato?.descripcion || 'Indeterminado'}
                                                </span>
                                              </div>
                                            </div>
                                          </div>

                                          {/* Descripción Breve de la Oferta */}
                                          {vacante?.descripcion && (
                                            <div className="text-xs text-slate-600 bg-slate-50/70 p-3 rounded-xl border border-slate-100 pl-3">
                                              <p className="line-clamp-2 leading-relaxed">
                                                {vacante.descripcion}
                                              </p>
                                            </div>
                                          )}

                                          {/* Barra de Acciones de la Tarjeta */}
                                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 pl-1">
                                            {/* Botón 1: Canalizar Candidato */}
                                            <button 
                                              type="button"
                                              disabled={isVencida}
                                              onClick={() => {
                                                if (isVencida) return;
                                                const buetError = getCanalizacionBuetError(vacante, proxyBuscador);
                                                if (buetError) {
                                                  toast.error(buetError);
                                                  Swal.fire({
                                                    icon: 'warning',
                                                    title: 'Certificación BUET Requerida',
                                                    text: buetError,
                                                    confirmButtonColor: '#235b4e',
                                                    confirmButtonText: 'Entendido'
                                                  });
                                                  return;
                                                }
                                                api.canalizarManual(token, proxyBuscador.id, vacante?.id).then((res) => { 
                                                  if (res.envioId) setPrintEnvioId(res.envioId);
                                                  toast.success(`Canalización registrada para: ${vacante?.puestoOfrecido}`);
                                                }).catch((err) => {
                                                  let msg = err?.message || 'Ocurrió un error al canalizar al buscador.';
                                                  const m = msg.match(/\{[\s\S]*\}/);
                                                  if (m) {
                                                    try {
                                                      const p = JSON.parse(m[0]);
                                                      if (p?.error) msg = p.error;
                                                    } catch {}
                                                  }
                                                  toast.error(msg);
                                                  Swal.fire({
                                                    icon: 'warning',
                                                    title: 'No se pudo canalizar',
                                                    text: msg,
                                                    confirmButtonColor: '#235b4e',
                                                    confirmButtonText: 'Entendido'
                                                  });
                                                });
                                              }}
                                              className={isVencida
                                                ? "bg-slate-200 text-slate-400 font-bold text-xs px-3.5 py-2 rounded-lg cursor-not-allowed flex items-center gap-1.5 border border-slate-300 shadow-none select-none opacity-80"
                                                : "bg-[#235b4e] hover:bg-[#7a163e] text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all shadow-xs hover:shadow-sm hover:-translate-y-0.5 flex items-center gap-1.5 cursor-pointer"}
                                              title={isVencida ? "Oferta vencida: no es posible canalizar candidatos" : "Canalizar candidato a esta vacante"}
                                            >
                                              <User className="w-3.5 h-3.5" />
                                              Canalizar Candidato
                                            </button>

                                            {/* Botón 2: Ubicación / Ver Mapa (NUEVO) */}
                                            <button 
                                              type="button"
                                              onClick={() => setActiveMapJobId(isMapOpen ? null : (vacante?.id || vacante?.cveVacante))}
                                              className={isMapOpen
                                                ? "bg-indigo-600 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                                                : "bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-bold text-xs px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs hover:-translate-y-0.5 cursor-pointer"}
                                              title="Visualizar mapa de ubicación de la oferta y cercanía con el candidato"
                                            >
                                              <MapPin className="w-3.5 h-3.5" />
                                              {isMapOpen ? 'Ocultar Mapa' : 'Ver Ubicación (Mapa)'}
                                            </button>

                                            {/* Botón 3: Ver Desglose Match */}
                                            <button 
                                              type="button"
                                              onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })} 
                                              className="bg-white border border-slate-300 text-[#003B5C] hover:bg-slate-50 hover:border-[#003B5C] font-bold text-xs px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer" 
                                              title="Ver desglose del Match"
                                            >
                                              <Info className="w-3.5 h-3.5" />
                                              Ver Desglose Match
                                            </button>

                                            {/* Botón 4: Ver Perfil de la Oferta */}
                                            <button 
                                              type="button"
                                              onClick={() => handleOpenVacancyDetails(vacante)} 
                                              className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-bold text-xs px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer" 
                                              title="Ver datos completos de la vacante (Perfil de la Oferta)"
                                            >
                                              <FileText className="w-3.5 h-3.5 text-slate-600" />
                                              Ver Perfil de la Oferta
                                            </button>
                                          </div>

                                          {/* Mapa Interactivo Desplegable (SOLO si isMapOpen es true) */}
                                          {isMapOpen && vacante?.lat && vacante?.lng && (
                                            <div className="w-full h-[260px] rounded-xl overflow-hidden border border-slate-200 relative z-0 mt-2 animate-fade-in shadow-inner">
                                              <div className="absolute top-3 left-3 z-[1000] bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-md border border-slate-200 flex items-center gap-2 pointer-events-auto">
                                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                                <span className="text-xs font-black text-slate-800 tracking-tight">{vacante?.municipio?.nombre}</span>
                                                {vacante?.distanciaKm !== undefined && (
                                                  <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                                                    📍 {vacante.distanciaKm} km del candidato
                                                  </span>
                                                )}
                                              </div>

                                              <MapContainer 
                                                key={`map-${vacante.id || vacante.cveVacante}`} 
                                                center={[vacante.lat, vacante.lng]} 
                                                zoom={13} 
                                                style={{ height: '100%', width: '100%', zIndex: 0 }}
                                              >
                                                <TileLayer
                                                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                  attribution='&copy; OpenStreetMap contributors'
                                                />
                                                <MapController center={[vacante.lat, vacante.lng]} />
                                                <MapQuickActions 
                                                  vacantePos={[vacante.lat, vacante.lng]} 
                                                  candidatePos={proxyBuscador?.lat && proxyBuscador?.lng ? [proxyBuscador.lat, proxyBuscador.lng] : null} 
                                                />
                                                {proxyBuscador?.lat && proxyBuscador?.lng && (
                                                  <Marker position={[proxyBuscador.lat, proxyBuscador.lng]} icon={candidateMarkerIcon}>
                                                    <Popup>
                                                      <div className="p-1 min-w-[150px]">
                                                        <p className="font-bold text-[10px] text-blue-700 uppercase tracking-wider mb-0.5">👤 Candidato</p>
                                                        <p className="text-sm font-black text-slate-800 leading-tight">{proxyBuscador.nombre}</p>
                                                        <p className="text-xs text-slate-500 mt-1">{proxyBuscador.municipio?.nombre || 'Ubicación Registrada'}</p>
                                                      </div>
                                                    </Popup>
                                                  </Marker>
                                                )}
                                                <Marker position={[vacante.lat, vacante.lng]} icon={vacancyMarkerIcon}>
                                                  <Popup>
                                                    <div className="p-1 min-w-[180px]">
                                                      <p className="font-bold text-[10px] text-red-600 uppercase tracking-wider mb-0.5">🏢 Oferta Laboral</p>
                                                      <p className="text-sm font-black text-slate-900 leading-tight">{vacante.puestoOfrecido}</p>
                                                      <p className="text-xs font-bold text-[#bc955c] mt-0.5">{vacante.empresa?.nombre}</p>
                                                      <p className="text-xs text-slate-500">{vacante.municipio?.nombre}</p>
                                                      {vacante.distanciaKm !== undefined && (
                                                        <p className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded mt-1.5 inline-block border border-indigo-100">
                                                          {vacante.distanciaKm} km de distancia
                                                        </p>
                                                      )}
                                                    </div>
                                                  </Popup>
                                                </Marker>
                                              </MapContainer>
                                            </div>
                                          )}

                                          {isMapOpen && (!vacante?.lat || !vacante?.lng) && (
                                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 flex items-center gap-2 mt-2">
                                              <MapPin className="w-4 h-4 text-slate-400" />
                                              <span>Esta oferta no cuenta con coordenadas geográficas registradas para mostrar el mapa ({vacante?.municipio?.nombre || 'Municipio no especificado'}).</span>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <div className="flex flex-col items-center justify-center h-full min-h-[350px] text-center p-8 bg-white rounded-2xl border border-slate-200 shadow-xs">
                                      <div className="bg-slate-50 p-5 rounded-full shadow-inner mb-4 border border-slate-100">
                                        <Filter className="w-10 h-10 text-slate-300" />
                                      </div>
                                      <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wider mb-1.5">
                                        No se encontraron ofertas con estos filtros
                                      </h3>
                                      <p className="text-xs text-slate-500 max-w-md mb-4 leading-relaxed">
                                        Prueba seleccionando otra unidad operativa, municipio, escolaridad o ampliando el rango de edad para descubrir más oportunidades compatibles.
                                      </p>
                                      {hasActiveFilters && (
                                        <button
                                          type="button"
                                          onClick={handleClearAllFilters}
                                          className="text-xs bg-[#003B5C] hover:bg-[#00263d] text-white px-4 py-2 rounded-lg font-bold uppercase tracking-wider transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                                        >
                                          <RotateCcw className="w-3.5 h-3.5" />
                                          Limpiar todos los filtros
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </>
                            );
                          })()}
                        </div>
                            </div>
                      )}



                      {/* TAB 3: EVENTOS */}
                      {buscadorProxyTab === 'eventos' && (
                        <div className="animate-fade-in w-full">
                          <InscribirEventoModal
                            token={token || ''}
                            buscadorId={proxyBuscador.id}
                            hasActiveSession={!!currentSession && currentSession.buscadorId === proxyBuscador.id}
                          />
                        </div>
                      )}

                    {/* TAB 5: EVALUACIONES PSICOMÉTRICAS */}
                    {buscadorProxyTab === 'evaluaciones' && (
                      <div className="animate-fade-in">
                        <PsicometriaManager token={token} seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante} />
                      </div>
                    )}
                    
                    {/* TAB 6: SEGUIMIENTO */}
                    {buscadorProxyTab === 'seguimiento' && (
                      <div className="animate-fade-in">
                        <SeguimientoCandidato token={token} buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante} buscadorNombre={`${proxyBuscador.nombre} ${proxyBuscador.paterno || ''}`} onOpenSeguimiento={handleOpenSeguimiento} />
                      </div>
                    )}
                    </div>
                </div>
              )}

{/* ── SUB-VISTA EMPRESA (proxy) ── */}
              {consejeroSubView === 'empresa' && proxyEmpresa && (
                <div className="space-y-6 animate-fade-in text-slate-800">
                  {/* Header Minimalista (Botón Regresar y Eliminar) */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 text-[9px] font-bold bg-[#bc955c]/10 text-[#a57f2c] rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">
                          Modo Gestión Consejero — Empresa
                        </span>
                        {proxyEmpresa.origenBuet && (
                          <span className="px-2 py-0.5 text-[9px] font-black bg-indigo-100 text-indigo-800 rounded border border-indigo-300 uppercase tracking-wider font-mono">
                            Origen: BUET
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-[#235b4e] mt-1">
                        {proxyEmpresa.nombre || proxyEmpresa.razonSocial}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">
                        RFC: {proxyEmpresa.rfc || '—'} | Tel: {proxyEmpresa.telefono || '—'}{proxyEmpresa.folioSIISNE ? ` | Folio SIISNE: ${proxyEmpresa.folioSIISNE}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <EmpresaCertificacionMenu
                        empresa={proxyEmpresa}
                        isOpen={openCertMenuKey === `proxy-emp-${proxyEmpresa.id}`}
                        isWorking={certifyingEmpresaId === proxyEmpresa.id}
                        compact
                        onToggle={() => {
                          const k = `proxy-emp-${proxyEmpresa.id}`;
                          setOpenCertMenuKey((prev) => (prev === k ? null : k));
                        }}
                        onSelectTipo={(tipo) => handleCambiarCertificacionEmpresa(proxyEmpresa, tipo)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVacancyForQr(null);
                          setSelectedEmpresaForQr(proxyEmpresa);
                          setShowQrModal(true);
                        }}
                        className="bg-emerald-50 hover:bg-emerald-100 text-[#235b4e] border border-emerald-300 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1.5"
                        title="Generar Código QR genérico de la empresa para que el candidato elija entre sus ofertas certificadas"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#235b4e]" />
                        <span>Código QR Empresa</span>
                      </button>
                      <button
                        type="button"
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
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1"
                        title="Eliminar permanentemente la empresa y sus vacantes"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Eliminar Empresa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewVacancyModal(false);
                          setShowQrModal(false);
                          setShowDistintivoModal(false);
                          setConsejeroSubView('menu');
                          setProxyEmpresa(null);
                        }}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1 border border-slate-300"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        Regresar
                      </button>
                    </div>
                  </div>

                  {/* Navegación Tabstrip */}
                  <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm">
                    {[
                      { id: 'perfil', label: 'Perfil de la Empresa', icon: Building2 },
                      ...(hasPermission('ADMIN_OFERTAS') ? [{ id: 'ofertas', label: 'Mis Ofertas Laborales', icon: Briefcase }] : [])
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setShowNewVacancyModal(false);
                          setShowQrModal(false);
                          setShowDistintivoModal(false);
                          setEmpresaProxyTab(tab.id as any);
                        }}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-md font-bold text-[11px] uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                          empresaProxyTab === tab.id
                            ? 'bg-[#235b4e] text-white shadow-md transform scale-[1.02]'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-[#235b4e]'
                        }`}
                      >
                        <tab.icon size={14} className={empresaProxyTab === tab.id ? 'text-white' : 'text-slate-400'} />
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* CONTENIDO TABS */}
                  <div className="bg-white p-3 sm:p-6 rounded-xl border border-slate-200 shadow-sm min-h-[500px]">

                    {/* TAB 1: PERFIL DE LA EMPRESA (Acciones + Grid de Datos + Formulario) */}
                    {empresaProxyTab === 'perfil' && (
                      <div className="animate-fade-in space-y-6">
                        {/* Seccion 1: Acciones de Gestión */}
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#bc955c]/10 to-[#bc955c]/5 text-[#bc955c] flex items-center justify-center border border-[#bc955c]/20 shadow-inner">
                              <Sparkles size={18} strokeWidth={1.5} />
                            </div>
                            <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">Acciones de Gestión</h4>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {hasPermission('ADMIN_OFERTAS') && (
                              <button
                                type="button"
                                onClick={handleOpenProxyVacancyModal}
                                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:shadow-md transition-all group cursor-pointer"
                              >
                                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                                  <Plus size={20} />
                                </div>
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Registrar Vacante</span>
                              </button>
                            )}

                            {hasPermission('ADMIN_OFERTAS') && (
                              <button
                                type="button"
                                onClick={() => setEmpresaProxyTab('ofertas')}
                                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 hover:shadow-md transition-all group cursor-pointer"
                              >
                                <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                                  <Briefcase size={20} />
                                </div>
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Mis Ofertas Laborales</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                const formEl = document.getElementById('empresa-profile-form');
                                if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-purple-50 hover:border-purple-200 hover:shadow-md transition-all group cursor-pointer"
                            >
                              <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <Edit2 size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Editar Empresa</span>
                            </button>
                          </div>
                        </div>

                        {/* Seccion 2: Datos de la Empresa (6 tarjetas de resumen) */}
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#235b4e]/10 to-[#235b4e]/5 text-[#235b4e] flex items-center justify-center border border-[#235b4e]/10 shadow-inner">
                              <Building2 size={18} strokeWidth={1.5} />
                            </div>
                            <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">Datos de la Empresa</h4>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-medium">
                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Building size={12} /> Razón Social / Nombre
                              </span>
                              <span className="text-slate-800 font-bold text-sm truncate" title={proxyEmpresa.nombre || proxyEmpresa.razonSocial}>
                                {proxyEmpresa.nombre || proxyEmpresa.razonSocial || '—'}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Shield size={12} /> RFC & Folio SIISNE
                              </span>
                              <span className="text-slate-700 font-bold text-sm">
                                {proxyEmpresa.rfc || '—'}
                                {proxyEmpresa.folioSIISNE && (
                                  <span className="text-slate-400 font-normal text-xs block mt-0.5 font-mono">Folio: {proxyEmpresa.folioSIISNE}</span>
                                )}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <MapPin size={12} /> Ubicación
                              </span>
                              <span className="text-slate-700 font-bold text-sm truncate" title={proxyEmpresa.municipio?.nombre || proxyCompanyForm?.municipio || '—'}>
                                {proxyEmpresa.municipio?.nombre || proxyCompanyForm?.municipio || '—'}
                                {(proxyEmpresa.colonia || proxyCompanyForm?.colonia) && (
                                  <span className="text-slate-400 font-normal text-xs block mt-0.5 truncate">{proxyEmpresa.colonia || proxyCompanyForm?.colonia}</span>
                                )}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Mail size={12} /> Email de Contacto
                              </span>
                              <span className="text-slate-700 font-bold text-sm truncate" title={proxyEmpresa.email || proxyCompanyForm?.correo}>
                                {proxyEmpresa.email || proxyCompanyForm?.correo || '—'}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Phone size={12} /> Teléfono
                              </span>
                              <span className="text-slate-700 font-bold text-sm">
                                {proxyEmpresa.telefono || proxyCompanyForm?.telefono || '—'}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Briefcase size={12} /> Ofertas Publicadas
                              </span>
                              <span className="text-slate-700 font-bold text-sm flex items-center justify-between">
                                <span>{proxyEmpresaVacancies.length} vacantes</span>
                                <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
                                  {proxyEmpresaVacancies.filter((v: any) => v.estatus === 1).length} activas
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Seccion 3: Formulario de Actualización */}
                        {proxyCompanyForm && (
                          <div id="empresa-profile-form" className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-6 animate-fade-in font-sans">
                            {proxyCompanySuccess && (
                              <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg border border-emerald-200 text-xs font-bold flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-emerald-600" />
                                ¡Cambios de la empresa guardados con éxito por el consejero!
                              </div>
                            )}
                            
                            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#bc955c]/10 to-[#bc955c]/5 text-[#bc955c] flex items-center justify-center border border-[#bc955c]/20 shadow-inner">
                                <Edit2 size={18} strokeWidth={1.5} />
                              </div>
                              <div>
                                <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">Actualizar Expediente de la Empresa</h4>
                                <p className="text-[11px] text-slate-500">Modifique los datos fiscales, de contacto o de ubicación de la empresa</p>
                              </div>
                            </div>

                            <form onSubmit={handleSaveProxyProfile} className="space-y-6 text-xs font-semibold">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 font-medium">
                                
                                {/* Folio SIISNE */}
                                <div className="flex flex-col gap-1 md:col-span-2">
                                  <label className="text-slate-500 uppercase text-[9px] font-bold">Folio SIISNE</label>
                                  <input
                                    type="text"
                                    placeholder="Ingrese Folio SIISNE"
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 uppercase bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                      className="w-full border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                      className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
                                      value={proxyCompanyForm.colonia || ''}
                                      onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, colonia: e.target.value })}
                                    />
                                  ) : (
                                    <select
                                      className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white font-medium cursor-pointer"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none text-slate-800 bg-slate-100 cursor-not-allowed"
                                    value={proxyCompanyForm.estado || ''}
                                    disabled
                                  />
                                </div>

                                {/* Municipio */}
                                <div className="flex flex-col gap-1">
                                  <label className="text-slate-500 uppercase text-[9px] font-bold">Municipio / Alcaldía</label>
                                  <input
                                    type="text"
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none text-slate-800 bg-slate-100 cursor-not-allowed"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
                                    value={proxyCompanyForm.correo || ''}
                                    onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, correo: e.target.value })}
                                  />
                                </div>

                                {/* Actividad Econo. */}
                                <div className="flex flex-col gap-1">
                                  <label className="text-slate-500 uppercase text-[9px] font-bold">Actividad Econo.</label>
                                  <select
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
                                    value={proxyCompanyForm.contactoNombre || ''}
                                    onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, contactoNombre: e.target.value })}
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto (Solicita)</label>
                                  <input
                                    type="text"
                                    placeholder="Puesto del Solicitante"
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
                                    value={proxyCompanyForm.entrevistador || ''}
                                    onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, entrevistador: e.target.value })}
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto (Entrevista)</label>
                                  <input
                                    type="text"
                                    placeholder="Puesto del Entrevistador"
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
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
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
                                    value={proxyCompanyForm.horarioEntrevista || ''}
                                    onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, horarioEntrevista: e.target.value })}
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <label className="text-slate-500 uppercase text-[9px] font-bold">Días Entrevista</label>
                                  <input
                                    type="text"
                                    placeholder="Ej. Lunes a Viernes"
                                    className="border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] text-slate-800 bg-white"
                                    value={proxyCompanyForm.diasEntrevista || ''}
                                    onChange={e => setProxyCompanyForm({ ...proxyCompanyForm, diasEntrevista: e.target.value })}
                                  />
                                </div>

                              </div>

                              <div className="flex justify-end pt-4 border-t border-slate-200">
                                <button
                                  type="submit"
                                  className="bg-[#235b4e] hover:bg-[#591320] text-white font-bold text-xs uppercase px-6 py-2.5 rounded-lg transition-all cursor-pointer shadow-md flex items-center gap-1.5"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                  Actualizar Registro de Empresa
                                </button>
                              </div>
                            </form>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 2: Vacantes y Postulantes */}
                    {empresaProxyTab === 'ofertas' && hasPermission('ADMIN_OFERTAS') && (() => {
                      const getVacancyDiffDays = (vigencia: string | undefined | null): number => {
                        if (!vigencia) return 999;
                        const parts = vigencia.split('T')[0].split('-');
                        if (parts.length !== 3) return 999;
                        const vigenciaDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                        const now = new Date();
                        now.setHours(0, 0, 0, 0);
                        return Math.ceil((vigenciaDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                      };

                      const currentYear = new Date().getFullYear();
                      const countAnioActual = proxyEmpresaVacancies.filter((v: any) => v.createdAt ? new Date(v.createdAt).getFullYear() === currentYear : true).length;
                      const countHistoricas = proxyEmpresaVacancies.length;
                      const baseVacancies = empresaVacancyYearFilter === 'actual'
                        ? proxyEmpresaVacancies.filter((v: any) => v.createdAt ? new Date(v.createdAt).getFullYear() === currentYear : true)
                        : proxyEmpresaVacancies;

                      const countTodas = baseVacancies.length;
                      const countVencidas = baseVacancies.filter((v: any) => getVacancyDiffDays(v.vigencia) < 0 || v.estatus === 2).length;
                      const countProximas = baseVacancies.filter((v: any) => {
                        const d = getVacancyDiffDays(v.vigencia);
                        return d >= 0 && (v.estatus === 1 || (!v.estatus && v.estatus !== 2 && v.estatus !== 3));
                      }).length;
                      const countSinPostulaciones = baseVacancies.filter((v: any) => {
                        const targetVacId = Number(v.id || v.cveVacante);
                        const cands = proxyEmpresaApplicants.filter((ap: any) => {
                          const apVacId = Number(ap.vacante?.id || ap.vacante?.cveVacante || ap.cveVacante);
                          return apVacId === targetVacId;
                        });
                        return (v.postuladosCount ?? 0) === 0 && cands.length === 0;
                      }).length;

                      const highSalaryThreshold = baseVacancies.some((v: any) => (v.salario || 0) >= 10000)
                        ? 10000
                        : (baseVacancies.length > 0 ? (baseVacancies.reduce((acc: number, curr: any) => acc + (curr.salario || 0), 0) / baseVacancies.length) : 0);

                      const countSalarioAlto = baseVacancies.filter((v: any) => (v.salario || 0) >= highSalaryThreshold && (v.salario || 0) > 0).length;

                      let vacanciesList = baseVacancies.filter((v: any) => {
                        // Búsqueda por texto
                        if (empresaVacancySearch.trim()) {
                          const q = empresaVacancySearch.toLowerCase().trim();
                          const matchTitle = (v.puestoOfrecido || '').toLowerCase().includes(q);
                          const cleanQ = q.replace(/^#/, '');
                          const matchFolio = (v.noVacante || '').toLowerCase().includes(q) ||
                                             String(v.id || v.cveVacante || '').includes(cleanQ);
                          if (!matchTitle && !matchFolio) return false;
                        }

                        // Filtros por categoría
                        if (empresaVacancyFilter === 'vencidas') {
                          return getVacancyDiffDays(v.vigencia) < 0 || v.estatus === 2;
                        }
                        if (empresaVacancyFilter === 'proximas') {
                          const d = getVacancyDiffDays(v.vigencia);
                          return d >= 0 && (v.estatus === 1 || (!v.estatus && v.estatus !== 2 && v.estatus !== 3));
                        }
                        if (empresaVacancyFilter === 'sin_postulaciones') {
                          const targetVacId = Number(v.id || v.cveVacante);
                          const cands = proxyEmpresaApplicants.filter((ap: any) => {
                            const apVacId = Number(ap.vacante?.id || ap.vacante?.cveVacante || ap.cveVacante);
                            return apVacId === targetVacId;
                          });
                          return (v.postuladosCount ?? 0) === 0 && cands.length === 0;
                        }
                        if (empresaVacancyFilter === 'salario_alto') {
                          return (v.salario || 0) >= highSalaryThreshold && (v.salario || 0) > 0;
                        }
                        return true;
                      });

                      if (empresaVacancyFilter === 'salario_alto') {
                        vacanciesList = [...vacanciesList].sort((a: any, b: any) => (b.salario || 0) - (a.salario || 0));
                      } else if (empresaVacancyFilter === 'proximas') {
                        vacanciesList = [...vacanciesList].sort((a: any, b: any) => getVacancyDiffDays(a.vigencia) - getVacancyDiffDays(b.vigencia));
                      }

                      return (
                        <div className="space-y-6 animate-fade-in">
                          {/* Vacantes de la Empresa */}
                          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#235b4e]/10 to-[#235b4e]/5 text-[#235b4e] flex items-center justify-center border border-[#235b4e]/10 shadow-inner">
                                  <Briefcase size={18} strokeWidth={1.5} />
                                </div>
                                <div>
                                  <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                                    {empresaVacancyYearFilter === 'actual'
                                      ? `Vacantes Publicadas del Año (${baseVacancies.length})`
                                      : `Vacantes Publicadas (${baseVacancies.length})`}
                                  </h4>
                                  <p className="text-[11px] text-slate-500">
                                    Mostrando {vacanciesList.length} {vacanciesList.length === 1 ? 'oferta' : 'ofertas'}
                                    {empresaVacancyFilter !== 'todas' && ` • Filtro: ${
                                      empresaVacancyFilter === 'proximas' ? 'Próximas a vencer' :
                                      empresaVacancyFilter === 'vencidas' ? 'Vencidas' :
                                      empresaVacancyFilter === 'sin_postulaciones' ? 'Sin postulaciones' : 'Salario alto'
                                    }`}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2.5 self-stretch sm:self-auto justify-between sm:justify-end">
                                {/* Toggle Todos los años / Año en curso */}
                                <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
                                  <button
                                    type="button"
                                    onClick={() => setEmpresaVacancyYearFilter('todos')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                      empresaVacancyYearFilter === 'todos'
                                        ? 'bg-[#235b4e] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    Todos los años ({countHistoricas})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEmpresaVacancyYearFilter('actual')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                      empresaVacancyYearFilter === 'actual'
                                        ? 'bg-[#235b4e] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    Año {currentYear} ({countAnioActual})
                                  </button>
                                </div>
                                {/* Toggle Tarjetas / Tabla */}
                                <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
                                  <button
                                    type="button"
                                    onClick={() => setEmpresaVacancyViewMode('cards')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                      empresaVacancyViewMode === 'cards'
                                        ? 'bg-[#235b4e] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                    title="Vista de Tarjetas Elegantes"
                                  >
                                    <LayoutGrid size={14} />
                                    <span className="text-[10px] uppercase font-bold tracking-wider">Tarjetas</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEmpresaVacancyViewMode('table')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                      empresaVacancyViewMode === 'table'
                                        ? 'bg-[#235b4e] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                    title="Vista de Tabla"
                                  >
                                    <List size={14} />
                                    <span className="text-[10px] uppercase font-bold tracking-wider">Tabla</span>
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={handleOpenProxyVacancyModal}
                                  className="bg-[#235b4e] hover:bg-[#591320] text-white text-[10px] uppercase tracking-wider font-bold px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Registrar Vacante
                                </button>
                              </div>
                            </div>

                            {/* Barra de Filtros y Búsqueda */}
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
                              {/* Chips de Filtros */}
                              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                                {[
                                  { id: 'todas', label: 'Todas', count: countTodas, icon: Briefcase },
                                  { id: 'proximas', label: 'Próximas a vencer', count: countProximas, icon: Clock },
                                  { id: 'vencidas', label: 'Vencidas', count: countVencidas, icon: AlertCircle },
                                  { id: 'sin_postulaciones', label: 'Sin postulaciones', count: countSinPostulaciones, icon: Users },
                                  { id: 'salario_alto', label: 'Salario alto', count: countSalarioAlto, icon: DollarSign }
                                ].map(f => {
                                  const active = empresaVacancyFilter === f.id;
                                  return (
                                    <button
                                      key={f.id}
                                      type="button"
                                      onClick={() => setEmpresaVacancyFilter(f.id as any)}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 border ${
                                        active
                                          ? 'bg-[#235b4e] text-white border-[#235b4e] shadow-xs transform scale-[1.02]'
                                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                                      }`}
                                    >
                                      <f.icon size={13} className={active ? 'text-white' : 'text-slate-400'} />
                                      <span>{f.label}</span>
                                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                                        active 
                                          ? 'bg-white/20 text-white' 
                                          : f.count > 0 
                                            ? 'bg-slate-200 text-slate-700' 
                                            : 'bg-slate-200/60 text-slate-400'
                                      }`}>
                                        {f.count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Input de Búsqueda Rápida */}
                              <div className="relative shrink-0 lg:w-64">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                  type="text"
                                  placeholder="Buscar por puesto o folio..."
                                  value={empresaVacancySearch}
                                  onChange={e => setEmpresaVacancySearch(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8.5 pr-8 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] transition-all"
                                />
                                {empresaVacancySearch && (
                                  <button
                                    type="button"
                                    onClick={() => setEmpresaVacancySearch('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer text-xs font-bold"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            </div>

                            {showNewVacancyModal ? (
                              <VacanteFormModal isReadOnly={isVacancyReadOnly} isInline={true} />
                            ) : showQrModal ? (
                              <QrOfertaModal
                                isOpen={showQrModal}
                                isInline={true}
                                onClose={() => {
                                  setShowQrModal(false);
                                  setSelectedVacancyForQr(null);
                                  setSelectedEmpresaForQr(null);
                                }}
                                vacante={selectedVacancyForQr}
                                empresa={selectedEmpresaForQr}
                                token={token}
                              />
                            ) : showDistintivoModal ? (
                              <DistintivoEmpresaModal
                                isOpen={showDistintivoModal}
                                isInline={true}
                                onClose={() => {
                                  setShowDistintivoModal(false);
                                  setSelectedEmpresaForDistintivo(null);
                                }}
                                empresa={selectedEmpresaForDistintivo}
                              />
                            ) : vacanciesList.length > 0 ? (
                              empresaVacancyViewMode === 'cards' ? (
                                /* ── VISTA DE TARJETAS PREMIUM / ELEGANTE ── */
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                  {vacanciesList.map((v: any) => {
                                    const status = getVacancyStatusColor(v);
                                    const isExpanded = selectedVacancyForCandidates === v.id;
                                    const targetVacId = Number(v.id || v.cveVacante);
                                    const candidates = proxyEmpresaApplicants.filter((ap: any) => {
                                      const apVacId = Number(ap.vacante?.id || ap.vacante?.cveVacante || ap.cveVacante);
                                      return apVacId === targetVacId;
                                    });
                                    const vigenciaText = getVigenciaText(v.vigencia);
                                    const isVencida = vigenciaText.toLowerCase().includes('vencid') || v.estatus === 2;
                                    const isVigente = !isVencida && v.estatus !== 3;
                                    const isCertificada = isOfertaVerificadaBuet(v);

                                    return (
                                      <div
                                        key={v.id}
                                        className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between shadow-xs hover:shadow-md relative overflow-hidden group ${
                                          isExpanded 
                                            ? 'border-[#235b4e] ring-1 ring-[#235b4e]/20 shadow-md' 
                                            : 'border-slate-200/90 hover:border-[#235b4e]/40'
                                        }`}
                                      >
                                        {/* Barra decorativa superior con degradado institucional */}
                                        <div className={`h-1.5 w-full ${
                                          v.estatus === 1 
                                            ? 'bg-gradient-to-r from-[#235b4e] via-[#bc955c] to-emerald-500' 
                                            : v.estatus === 3 
                                              ? 'bg-gradient-to-r from-rose-400 to-rose-600' 
                                              : 'bg-gradient-to-r from-slate-300 via-amber-400 to-slate-400'
                                        }`} />

                                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                          {/* Cabecera de tarjeta: Folio y Estado */}
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80 flex items-center gap-1.5" title={`Folio Oficial: #${v.id || v.cveVacante}`}>
                                              <Briefcase size={12} className="text-[#235b4e]" />
                                              #{v.id || v.cveVacante}
                                            </span>
                                            <div>
                                              {v.estatus === 3 ? (
                                                <button
                                                  type="button"
                                                  onClick={() => setViewingCancelDetails(v)}
                                                  className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 uppercase cursor-pointer inline-flex items-center gap-1 transition-colors"
                                                  title="Ver motivo de cancelación"
                                                >
                                                  <Info className="w-3 h-3 text-rose-600" />
                                                  <span>Cancelada</span>
                                                </button>
                                              ) : (
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${status.bg} ${status.text} border border-current/20 uppercase tracking-wide inline-flex items-center gap-1.5`}>
                                                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                                                  {status.label}
                                                </span>
                                              )}
                                            </div>
                                          </div>

                                          {/* Título de la Vacante */}
                                          <div>
                                            <h4 className="text-base font-extrabold text-slate-800 tracking-tight leading-snug group-hover:text-[#235b4e] transition-colors">
                                              {v.puestoOfrecido}
                                            </h4>
                                            {v.escolaridad && (
                                              <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                                                <GraduationCap size={13} className="text-[#bc955c] shrink-0" />
                                                <span>{v.escolaridad}</span>
                                              </p>
                                            )}
                                          </div>

                                          {/* Métricas Principales (Salario, Plazas, Vigencia) */}
                                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                                            {/* Salario */}
                                            <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-2.5 flex flex-col justify-center">
                                              <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                                                <DollarSign size={11} /> Salario Mensual
                                              </span>
                                              <span className="text-sm font-extrabold text-emerald-950 mt-0.5">
                                                ${(v.salario || 0).toLocaleString()}
                                              </span>
                                            </div>

                                            {/* Plazas */}
                                            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex flex-col justify-center">
                                              <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                                                <Users size={11} /> Plazas Disp.
                                              </span>
                                              <span className="text-sm font-extrabold text-slate-800 mt-0.5">
                                                {v.noPlazas || 1} {v.noPlazas === 1 ? 'plaza' : 'plazas'}
                                              </span>
                                            </div>

                                            {/* Vigencia */}
                                            <div className={`rounded-xl p-2.5 flex flex-col justify-center col-span-2 sm:col-span-1 border ${
                                              isVencida 
                                                ? 'bg-rose-50/60 border-rose-200/70 text-rose-800' 
                                                : 'bg-slate-50 border border-slate-200/80 text-slate-700'
                                            }`}>
                                              <span className={`text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-1 ${isVencida ? 'text-rose-600' : 'text-slate-500'}`}>
                                                <Clock size={11} /> Vigencia
                                              </span>
                                              <span className="text-xs font-bold mt-0.5 truncate" title={vigenciaText}>
                                                {vigenciaText}
                                              </span>
                                            </div>
                                          </div>

                                          {/* Acordeón de Candidatos Canalizados */}
                                          <div className="pt-1">
                                            <button
                                              type="button"
                                              onClick={() => setSelectedVacancyForCandidates(isExpanded ? null : v.id)}
                                              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                                isExpanded
                                                  ? 'bg-[#235b4e]/5 border-[#235b4e]/30 text-[#235b4e]'
                                                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                                              }`}
                                            >
                                              <div className="flex items-center gap-2">
                                                <Users size={14} className={isExpanded ? 'text-[#235b4e]' : 'text-slate-500'} />
                                                <span>Candidatos Canalizados</span>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                                  candidates.length > 0 
                                                    ? 'bg-[#235b4e] text-white' 
                                                    : 'bg-slate-200 text-slate-600'
                                                }`}>
                                                  {candidates.length > 0 ? candidates.length : (v.postuladosCount ?? 0)}
                                                </span>
                                              </div>
                                              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                                                <span>{isExpanded ? 'Ocultar' : 'Ver postulados'}</span>
                                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                              </div>
                                            </button>

                                            {/* Panel Desplegable de Candidatos */}
                                            {isExpanded && (
                                              <div className="mt-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 shadow-inner space-y-2.5 animate-fade-in">
                                                <h5 className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                                                  <span>Postulaciones ({candidates.length})</span>
                                                  <span className="text-[9px] text-slate-400 font-normal">SIVILAB SNE</span>
                                                </h5>
                                                {candidates.length > 0 ? (
                                                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                                    {candidates.map((ap: any) => (
                                                      <div
                                                        key={ap.id}
                                                        className="p-2.5 rounded-lg bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                                      >
                                                        <div className="min-w-0">
                                                          <p className="font-bold text-xs text-slate-800 truncate">
                                                            {ap.buscador?.nombre} {ap.buscador?.paterno || ''}
                                                          </p>
                                                          <p className="text-[10px] text-slate-400 font-mono">
                                                            {ap.buscador?.curp || 'Sin CURP'}
                                                          </p>
                                                          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                                                            Envío: {ap.fechaEnvio || '—'}
                                                            {(ap.colocado === 'S' || ap.status === 4) && ap.fechaCol && (
                                                              <span className="text-green-600 ml-1.5 font-bold">✓ Colocado ({ap.fechaCol})</span>
                                                            )}
                                                            {ap.fechaRechazo && (
                                                              <span className="text-rose-600 ml-1.5 font-bold">✗ Rechazado ({ap.fechaRechazo})</span>
                                                            )}
                                                          </div>
                                                        </div>

                                                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                                                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                                            ap.colocado === 'S' || ap.status === 4 
                                                              ? 'bg-green-100 text-green-700' 
                                                              : ap.fechaRechazo 
                                                                ? 'bg-rose-100 text-rose-700' 
                                                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                          }`}>
                                                            {ap.colocado === 'S' || ap.status === 4 ? 'Colocado' : (ap.fechaRechazo ? 'Rechazado' : 'En Proceso')}
                                                          </span>
                                                          <button
                                                            type="button"
                                                            onClick={() => handleNavigateToManageBuscador(ap.buscador?.id)}
                                                            className="bg-[#235b4e]/10 hover:bg-[#235b4e]/20 text-[#235b4e] font-bold text-[9px] uppercase px-2.5 py-1 rounded transition-colors cursor-pointer"
                                                          >
                                                            Gestionar
                                                          </button>
                                                          <button
                                                            type="button"
                                                            onClick={() => handleOpenSeguimiento(ap)}
                                                            className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[9px] uppercase px-2.5 py-1 rounded transition-colors cursor-pointer"
                                                          >
                                                            Seguimiento
                                                          </button>
                                                        </div>
                                                      </div>
                                                    ))}
                                                  </div>
                                                ) : (
                                                  <p className="text-xs text-slate-400 italic text-center py-3">Sin candidatos canalizados para esta vacante.</p>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        {/* Barra de Acciones Inferior de la Tarjeta */}
                                        <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            {isVigente && isOfertaCertificada(v) && (
                                              <button
                                                type="button"
                                                onClick={() => handleOpenMatchingCandidatesModal(v)}
                                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                                                title="Buscar e invitar candidatos con Match SNE"
                                              >
                                                <Zap className="w-3.5 h-3.5" />
                                                Match SNE
                                              </button>
                                            )}
                                            {carterasHistory.some(c => c.vacanteId === Number(v.id || v.cveVacante)) && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  handleOpenMatchingCandidatesModal(v);
                                                  setMatchingModalTab('carteras');
                                                }}
                                                className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                                title="Consultar o regenerar carteras compartidas de esta vacante"
                                              >
                                                <Share2 className="w-3.5 h-3.5 text-amber-700" />
                                                <span>Cartera</span>
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => handleEditVacancyClick(v)}
                                              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                                            >
                                              <Edit2 className="w-3 h-3 text-slate-500" />
                                              {v.estatus === 1 ? 'Editar' : 'Consultar'}
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => handleUseVacancyAsTemplate(v)}
                                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                              title="Abrir nueva oferta con los datos de esta vacante para modificar y registrar una nueva"
                                            >
                                              <Copy className="w-3 h-3 text-indigo-600" />
                                              Usar como plantilla
                                            </button>

                                            {isVigente && (
                                              <OfertaCertificacionMenu
                                                vacante={v}
                                                isOpen={openCertMenuKey === `emp-card-${v.id || v.cveVacante}`}
                                                isWorking={certifyingVacancyId === Number(v.id || v.cveVacante)}
                                                align="left"
                                                empresaCertificacion={
                                                  proxyEmpresa?.publicarBUE
                                                    ? 'BUET'
                                                    : proxyEmpresa?.certificacionTipo === 'BOLSA_INTERNA'
                                                      ? 'BOLSA_INTERNA'
                                                      : v?.empresa?.publicarBUE
                                                        ? 'BUET'
                                                        : v?.empresa?.certificacionTipo === 'BOLSA_INTERNA'
                                                          ? 'BOLSA_INTERNA'
                                                          : null
                                                }
                                                onToggle={() => {
                                                  const k = `emp-card-${v.id || v.cveVacante}`;
                                                  setOpenCertMenuKey((prev) => (prev === k ? null : k));
                                                }}
                                                onSelectStatus={(newStatus) => handleCambiarCertificacionVacante(v, newStatus)}
                                              />
                                            )}

                                            {/* Botón Promoción Digital y Código QR (solo vigente y certificada) */}
                                            {isVigente && isCertificada && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setSelectedVacancyForQr(v);
                                                    setShowQrModal(true);
                                                  }}
                                                  className="bg-emerald-50 hover:bg-emerald-100 text-[#235b4e] border border-emerald-300 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                                                  title="Generar Código QR y enlace público para promocionar esta oferta"
                                                >
                                                  <QrCode className="w-3.5 h-3.5 text-[#235b4e]" />
                                                  <span>Código QR</span>
                                                </button>

                                                {/* Botón Generar Distintivo Digital de Empresa */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setSelectedEmpresaForDistintivo({
                                                      nombre: proxyEmpresa?.nombre || proxyEmpresa?.razonSocial || v.empresa || v.nombreEmpresa || 'Empresa SNE Chiapas',
                                                      vacantesCount: proxyEmpresaVacancies?.length || 1,
                                                      rfc: proxyEmpresa?.rfc,
                                                      folioSIISNE: proxyEmpresa?.folioSIISNE,
                                                      municipio: proxyEmpresa?.municipio?.nombre || proxyCompanyForm?.municipio || v.municipio || 'Chiapas',
                                                      puestoEjemplo: v.puestoOfrecido,
                                                      anio: 2026,
                                                    });
                                                    setShowDistintivoModal(true);
                                                  }}
                                                  className="bg-amber-50 hover:bg-amber-100 text-[#235b4e] border border-[#bc955c]/60 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                                                  title="Generar Distintivo Digital SNE Chiapas para esta empresa"
                                                >
                                                  <span>🏅 Generar Distintivo</span>
                                                </button>
                                              </>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-2">
                                            {v.estatus === 3 ? (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (confirm('¿Estás seguro de que deseas reactivar esta oferta?')) {
                                                      handleReactivarVacante(v.id || v.cveVacante, { usuario: userInfo?.nombre || 'Usuario SIVILAB' });
                                                    }
                                                  }}
                                                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-colors border border-emerald-200 cursor-pointer inline-flex items-center gap-1"
                                                  title="Reactivar Oferta de Empleo"
                                                >
                                                  <RefreshCw className="w-3 h-3" />
                                                  Reactivar
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setViewingCancelDetails(v)}
                                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-colors border border-rose-200 cursor-pointer inline-flex items-center gap-1"
                                                >
                                                  <Info className="w-3 h-3" />
                                                  Ver Motivo
                                                </button>
                                              </>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => handleOpenCancelModal(v)}
                                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors border border-rose-200 cursor-pointer inline-flex items-center gap-1"
                                              >
                                                <XCircle className="w-3 h-3" />
                                                Cancelar
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                /* ── VISTA DE TABLA TRADICIONAL ── */
                                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                  <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[10px]">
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
                                      {vacanciesList.map((v: any) => {
                                        const status = getVacancyStatusColor(v);
                                        const isExpanded = selectedVacancyForCandidates === v.id;
                                        const targetVacId = Number(v.id || v.cveVacante);
                                        const candidates = proxyEmpresaApplicants.filter((ap: any) => {
                                          const apVacId = Number(ap.vacante?.id || ap.vacante?.cveVacante || ap.cveVacante);
                                          return apVacId === targetVacId;
                                        });
                                        const vigenciaTabla = getVigenciaText(v.vigencia);
                                        const isVencidaTabla = vigenciaTabla.toLowerCase().includes('vencid') || v.estatus === 2;
                                        const isVigenteTabla = !isVencidaTabla && v.estatus !== 3;
                                        const isCertificadaTabla = isOfertaVerificadaBuet(v);

                                        return (
                                        <Fragment key={v.id}>
                                        <tr 
                                          className={`transition-colors cursor-pointer ${isExpanded ? 'bg-[#235b4e]/5' : 'hover:bg-slate-50'}`}
                                          onClick={() => setSelectedVacancyForCandidates(isExpanded ? null : v.id)}
                                        >
                                          <td className="p-3 font-mono text-xs font-bold text-slate-700">#{v.id || v.cveVacante}</td>
                                          <td className="p-3 font-bold text-slate-800">{v.puestoOfrecido}</td>
                                          <td className="p-3 font-medium text-slate-700">Plazas: {v.noPlazas || 1} <br/> <span className="text-[10px] text-slate-500">Postulados: {candidates.length > 0 ? candidates.length : (v.postuladosCount ?? 0)}</span></td>
                                          <td className="p-3 font-mono text-slate-700">${(v.salario || 0).toLocaleString()}</td>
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
                                            {isVigenteTabla && isOfertaCertificada(v) && (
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
                                            {carterasHistory.some(c => c.vacanteId === Number(v.id || v.cveVacante)) && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  handleOpenMatchingCandidatesModal(v);
                                                  setMatchingModalTab('carteras');
                                                }}
                                                className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-amber-300 cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                                title="Consultar o regenerar carteras compartidas de esta vacante"
                                              >
                                                <Share2 className="w-2.5 h-2.5 text-amber-700" />
                                                Cartera
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => handleEditVacancyClick(v)}
                                              className="bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-blue-200 cursor-pointer"
                                            >
                                              {v.estatus === 1 ? 'Editar' : 'Consultar'}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleUseVacancyAsTemplate(v)}
                                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-indigo-200 cursor-pointer inline-flex items-center gap-1"
                                              title="Abrir nueva oferta con los datos de esta vacante"
                                            >
                                              <Copy className="w-2.5 h-2.5 text-indigo-600" />
                                              Usar como plantilla
                                            </button>
                                            {isVigenteTabla && (
                                              <OfertaCertificacionMenu
                                                vacante={v}
                                                isOpen={openCertMenuKey === `emp-table-${v.id || v.cveVacante}`}
                                                isWorking={certifyingVacancyId === Number(v.id || v.cveVacante)}
                                                compact
                                                empresaCertificacion={
                                                  proxyEmpresa?.publicarBUE
                                                    ? 'BUET'
                                                    : proxyEmpresa?.certificacionTipo === 'BOLSA_INTERNA'
                                                      ? 'BOLSA_INTERNA'
                                                      : v?.empresa?.publicarBUE
                                                        ? 'BUET'
                                                        : v?.empresa?.certificacionTipo === 'BOLSA_INTERNA'
                                                          ? 'BOLSA_INTERNA'
                                                          : null
                                                }
                                                onToggle={() => {
                                                  const k = `emp-table-${v.id || v.cveVacante}`;
                                                  setOpenCertMenuKey((prev) => (prev === k ? null : k));
                                                }}
                                                onSelectStatus={(newStatus) => handleCambiarCertificacionVacante(v, newStatus)}
                                              />
                                            )}
                                            {isVigenteTabla && isCertificadaTabla && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setSelectedVacancyForQr(v);
                                                  setShowQrModal(true);
                                                }}
                                                className="bg-emerald-50 hover:bg-emerald-100 text-[#235b4e] font-bold text-[9px] uppercase px-2 py-0.5 rounded transition-colors border border-emerald-300 cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                                title="Generar Código QR y enlace público para promocionar esta oferta"
                                              >
                                                <QrCode className="w-2.5 h-2.5 text-[#235b4e]" />
                                                <span>QR</span>
                                              </button>
                                            )}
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
                                            <td colSpan={7} className="p-4 border-b border-slate-200 shadow-inner">
                                              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                                <h5 className="text-[10px] font-bold text-slate-600 uppercase mb-3">Candidatos Canalizados ({candidates.length})</h5>
                                                {candidates.length > 0 ? (
                                                  <table className="w-full text-left border-collapse text-xs">
                                                    <thead>
                                                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase tracking-wider text-[9px]">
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
                                                              className="bg-[#235b4e]/10 hover:bg-[#235b4e]/20 text-[#235b4e] font-bold text-[9px] uppercase px-2.5 py-1 rounded transition-colors cursor-pointer"
                                                            >
                                                              Gestionar
                                                            </button>
                                                            <button
                                                              type="button"
                                                              onClick={() => handleOpenSeguimiento(ap)}
                                                              className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[9px] uppercase px-2.5 py-1 rounded transition-colors cursor-pointer ml-1.5"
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
                              )
                            ) : (
                              <div className="bg-white p-12 rounded-xl border border-dashed border-slate-300 text-center space-y-3">
                                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                                  <Briefcase size={22} />
                                </div>
                                {baseVacancies.length === 0 ? (
                                  <>
                                    <h5 className="text-sm font-bold text-slate-700">Sin Vacantes Registradas</h5>
                                    <p className="text-xs text-slate-400 max-w-sm mx-auto">Esta empresa aún no cuenta con vacantes publicadas en el ejercicio en curso.</p>
                                  </>
                                ) : (
                                  <>
                                    <h5 className="text-sm font-bold text-slate-700">Sin vacantes para este filtro</h5>
                                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                      No se encontraron ofertas que coincidan con el criterio seleccionado ({
                                        empresaVacancyFilter === 'proximas' ? 'próximas a vencer' :
                                        empresaVacancyFilter === 'vencidas' ? 'vencidas' :
                                        empresaVacancyFilter === 'sin_postulaciones' ? 'sin postulaciones' :
                                        empresaVacancyFilter === 'salario_alto' ? 'salario alto' : 'búsqueda activa'
                                      }).
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEmpresaVacancyFilter('todas');
                                        setEmpresaVacancySearch('');
                                      }}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#235b4e] bg-[#235b4e]/10 hover:bg-[#235b4e]/20 transition-colors cursor-pointer"
                                    >
                                      Restablecer filtros
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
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
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#bc955c] via-[#235b4e] to-[#bc955c]"></div>
            <div className="relative w-16 h-16 mb-6">
              <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-[#235b4e] rounded-full border-t-transparent animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="w-2 h-2 bg-[#bc955c] rounded-full animate-pulse"></span>
              </div>
            </div>
            <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-widest mb-2">Preparando Gestión</h3>
            <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
              {isLoadingProxyEmpresa 
                ? "Cargando perfil institucional, vacantes activas y expedientes de candidatos..."
                : "Cargando perfil del candidato, recomendaciones y postulaciones..."}
            </p>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR NUEVO CANDIDATO POR CONSEJERO */}
      {showNewBuscadorModal && !(consejeroTab === 'gestion' && consejeroSubView === 'menu') && (
        <NuevoBuscadorModal 
          onClose={() => setShowNewBuscadorModal(false)}
          onSuccess={(nuevoId, candidateData) => {
             setShowNewBuscadorModal(false);
             if (nuevoId) {
               toast.success('Candidato registrado exitosamente.');
               handleNavigateToManageBuscador(nuevoId);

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

      {/* MODAL SOLICITUD ACTIVA DEL CANDIDATO */}
      {showSolicitudModal && proxyBuscador && !(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') && (
        <BuscadorSolicitudModal
          isOpen={true}
          isInline={false}
          onClose={() => setShowSolicitudModal(false)}
          token={token || ''}
          seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante}
          seekerName={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''} ${proxyBuscador.materno || ''}`}
          onSolicitudUpdated={refreshSeekerSolicitudes}
        />
      )}

      {showEditBuscadorModal && proxyBuscador && !(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 md:p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border w-[95vw] max-w-5xl flex flex-col shadow-2xl overflow-hidden h-[95vh] md:h-[88vh]">
            {/* Modal Header con alto contraste institucional */}
            <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white p-4.5 flex justify-between items-center border-b-2 border-[#bc955c] shadow-md shrink-0">
              <div className="flex-1 mr-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2.5 text-white drop-shadow-sm">
                    <User className="w-5 h-5 text-[#f5d085]" />
                    Perfil del Candidato: {proxyBuscador.nombre} {proxyBuscador.paterno || ''}
                  </h3>
                  {(proxyBuscador.id || proxyBuscador.cveSolicitante) && (
                    <span className="bg-[#bc955c] text-white text-xs font-black px-3 py-1 rounded-md shadow-sm uppercase tracking-wider flex items-center gap-1.5 border border-white/40">
                      <span className="opacity-90">ID Buscador:</span>
                      <span className="text-white font-mono text-sm underline decoration-white/60 font-black">#{proxyBuscador.id || proxyBuscador.cveSolicitante}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-100 font-medium uppercase mt-1 tracking-wide">
                  Edición integral de datos personales, estudios, entorno socioeconómico y perfilamiento
                </p>
              </div>
              <button 
                onClick={() => setShowEditBuscadorModal(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 text-2xl font-bold cursor-pointer transition-colors ml-4 leading-none"
                title="Cerrar modal"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col p-4 md:p-6 pt-2">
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
                  const scrollEl = document.getElementById('buscador-profile-scroll-container');
                  if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 40) {
                    const isAtBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 60;
                    if (!isAtBottom) {
                      scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
                      showToast('Atención: Campos Inferiores', 'Por favor revisa y valida los campos de la parte inferior antes de guardar.');
                      return;
                    }
                  }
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
                className="bg-[#235b4e] hover:bg-[#1a473d] disabled:bg-slate-400 text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-all cursor-pointer shadow-sm flex items-center gap-2"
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
      {showNewVacancyModal && activeRole === 'CONSEJERO' && proxyEmpresa && !(consejeroSubView === 'empresa' && empresaProxyTab === 'ofertas') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-4xl w-full flex flex-col shadow-2xl overflow-hidden h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white p-4.5 flex justify-between items-center border-b-2 border-[#bc955c] shadow-md shrink-0">
              <div className="flex-1 mr-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2.5 text-white drop-shadow-sm">
                    <Briefcase className="w-5 h-5 text-[#f5d085]" />
                    {editingVacancyId ? 'Edición de Vacante' : 'Registro de Vacante'} (Consejero Proxy — {proxyEmpresa.nombre || proxyEmpresa.razonSocial})
                  </h3>
                  {(newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id) && (
                    <span className="bg-[#bc955c] text-white text-xs font-black px-3 py-1 rounded-md shadow-sm uppercase tracking-wider flex items-center gap-1.5 border border-white/40">
                      <span className="opacity-90">Folio de Oferta:</span>
                      <span className="text-white font-mono text-sm underline decoration-white/60 font-black">#{newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-100 font-medium uppercase mt-1 tracking-wide">
                  Registre ofertas de empleo vinculadas directamente a esta empresa
                </p>
              </div>
              <button 
                onClick={() => setShowNewVacancyModal(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 text-2xl font-bold cursor-pointer transition-colors ml-4 leading-none"
                title="Cerrar modal"
              >
                &times;
              </button>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex border-b border-slate-300 bg-slate-100 p-2.5 gap-2 text-xs font-bold uppercase tracking-wider shrink-0 overflow-x-auto shadow-inner">
              <button
                onClick={() => setVacancyModalTab('generales')}
                className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  vacancyModalTab === 'generales' 
                    ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
                }`}
              >
                <FileText className={`w-4 h-4 ${vacancyModalTab === 'generales' ? 'text-[#f5d085]' : 'text-slate-500'}`} />
                Datos Generales
              </button>
              <button
                onClick={() => setVacancyModalTab('prestaciones')}
                className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  vacancyModalTab === 'prestaciones' 
                    ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
                }`}
              >
                <Clock className={`w-4 h-4 ${vacancyModalTab === 'prestaciones' ? 'text-[#f5d085]' : 'text-slate-500'}`} />
                Requisitos y Actividades
              </button>
              <button
                onClick={() => setVacancyModalTab('empresa')}
                className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  vacancyModalTab === 'empresa' 
                    ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
                }`}
              >
                <Building2 className={`w-4 h-4 ${vacancyModalTab === 'empresa' ? 'text-[#f5d085]' : 'text-slate-500'}`} />
                Empresa / Sucursal
              </button>
              <button
                onClick={() => setVacancyModalTab('complementaria')}
                className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  vacancyModalTab === 'complementaria' 
                    ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
                }`}
              >
                <Info className={`w-4 h-4 ${vacancyModalTab === 'complementaria' ? 'text-[#f5d085]' : 'text-slate-500'}`} />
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
            <div id="proxy-vacante-scroll-container" className="flex-1 overflow-y-auto p-6 form-scroll-container">
              <div className={`space-y-6 ${newVacancyForm.estatus !== 1 ? 'pointer-events-none opacity-80' : ''}`}>
              
              {/* TAB 1: DATOS GENERALES */}
              {vacancyModalTab === 'generales' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-gob-border pb-1.5 flex-wrap gap-2">
                      <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                        Datos Personales y del Puesto
                      </h4>
                      {(newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id) && (
                        <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                          <span className="text-[10px] uppercase text-slate-400 font-extrabold">Folio de Oferta (CveVacante):</span>
                          <span className="bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono font-black px-2 py-0.5 rounded text-xs">
                            #{newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id}
                          </span>
                        </div>
                      )}
                    </div>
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
                          <option value="Por Obra Determinado">Por Obra Determinada</option>
                          <option value="Honorarios">Honorarios</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1 md:col-span-2">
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

                  {/* Descripción de Oferta y Actividades */}
                  <div className="space-y-4 font-semibold">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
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
                          min={1}
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-bold bg-white"
                          value={newVacancyForm.noPlazas === 0 || newVacancyForm.noPlazas === null || newVacancyForm.noPlazas === undefined ? '' : newVacancyForm.noPlazas}
                          onChange={e => {
                            const val = e.target.value;
                            setNewVacancyForm({
                              ...newVacancyForm,
                              noPlazas: val === '' ? ('' as any) : Math.max(1, parseInt(val) || 1)
                            });
                          }}
                          onBlur={() => {
                            if (!newVacancyForm.noPlazas || Number(newVacancyForm.noPlazas) < 1) {
                              setNewVacancyForm({ ...newVacancyForm, noPlazas: 1 });
                            }
                          }}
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
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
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
                          <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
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
                        <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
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
                            className="bg-[#235b4e] hover:bg-[#4d0e28] text-white text-xs font-bold px-4 py-2 rounded transition-colors uppercase cursor-pointer shadow-xs"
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
                                    <span className="bg-[#bc955c]/20 text-[#235b4e] text-[10px] font-bold px-2 py-0.5 rounded border border-[#bc955c]/40">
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
                        <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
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
                          <optgroup label="Locales / Estatales">
                            {LICENCIAS_MANEJO_MEXICO.filter(l => l.grupo === 'Locales / Estatales').map(l => (
                              <option key={l.id} value={l.descripcion}>{l.descripcion}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Federales (SICT)">
                            {LICENCIAS_MANEJO_MEXICO.filter(l => l.grupo === 'Federales (SICT)').map(l => (
                              <option key={l.id} value={l.descripcion}>{l.descripcion}</option>
                            ))}
                          </optgroup>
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
                        <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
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
                                className="text-[#235b4e] focus:ring-[#235b4e]"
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
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Disponibilidad para Viajar
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.disponibilidadRadicarFuera}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, disponibilidadRadicarFuera: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Disponibilidad para Radicar Fuera
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.licenciaMotociclista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, licenciaMotociclista: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Licencia de Motociclista
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.pasaporte}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, pasaporte: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Pasaporte
                      </label>
                    </div>
                  </div>
                  
                  {/* Prestaciones Ofrecidas */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Prestaciones Ofrecidas
                    </h4>
                    <div className="border border-gob-border p-3.5 rounded bg-slate-50 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.prestacionesLey}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, prestacionesLey: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Prestaciones de Ley
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.capacitacionEntrenamiento}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, capacitacionEntrenamiento: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Capacitación/Entrenamiento
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPlanta}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPlanta: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Posibilidades de Planta
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-750">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPromocion}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPromocion: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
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



                </div>
              )}

              {/* TAB 3: EMPRESA */}
              {vacancyModalTab === 'empresa' && (
                <div className="space-y-6 animate-fade-in text-xs font-semibold">
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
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
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                      Ubicación de la Vacante (Centro de Trabajo)
                    </h4>

                    {/* Selector: ¿Mismo domicilio o cambia? */}
                    <div className="bg-slate-50/90 border border-gob-border p-3.5 rounded-lg space-y-3 font-sans">
                      <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide block">
                        ¿El centro de trabajo es el mismo domicilio registrado de la empresa?
                      </label>
                      <div className="flex flex-col sm:flex-row gap-3 text-xs font-semibold">
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          esMismoDomicilio ? 'bg-white border-[#235b4e] shadow-xs text-[#235b4e]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioConsejero"
                            checked={esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(true)}
                            className="text-[#235b4e] focus:ring-[#235b4e]"
                          />
                          <span>Sí, es el mismo domicilio de la empresa</span>
                        </label>
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          !esMismoDomicilio ? 'bg-white border-[#235b4e] shadow-xs text-[#235b4e]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioConsejero"
                            checked={!esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(false)}
                            className="text-[#235b4e] focus:ring-[#235b4e]"
                          />
                          <span>No, cambia domicilio (Nuevo centro de trabajo)</span>
                        </label>
                      </div>

                      {esMismoDomicilio ? (
                        <div className="bg-white p-3 rounded border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5 shadow-2xs mt-2">
                          <Building className="w-4 h-4 text-[#235b4e] shrink-0 mt-0.5" />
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
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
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
                onClick={() => {
                  const el = document.getElementById('proxy-vacante-scroll-container');
                  if (el) {
                    const { scrollTop, scrollHeight, clientHeight } = el;
                    if (scrollHeight > clientHeight + 40 && scrollTop + clientHeight < scrollHeight - 60) {
                      el.scrollTo({ top: scrollHeight, behavior: 'smooth' });
                      setToastMessage({
                        title: 'Campos pendientes por revisar',
                        text: 'Por favor revisa y valida todos los campos inferiores de esta sección antes de guardar.'
                      });
                      setTimeout(() => setToastMessage(null), 5000);
                      return;
                    }
                  }
                  handleCreateVacante();
                }}
                disabled={newVacancyForm.estatus !== 1}
                className={`${newVacancyForm.estatus !== 1 ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-[#235b4e] hover:bg-[#1a473d] text-white cursor-pointer shadow-sm'} font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-all flex items-center gap-1.5`}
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
              <h3 className="text-lg font-bold text-[#235b4e] uppercase tracking-wider flex items-center gap-2">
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
              {/* Left Column: History & Expediente */}
              <div className="flex flex-col h-full border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 shrink-0 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSeguimientoLeftTab('expediente')}
                      className={`text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                        seguimientoLeftTab === 'expediente'
                          ? 'bg-[#235b4e] text-white shadow-xs'
                          : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Expediente ({seguimientoExpedienteItems.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeguimientoLeftTab('observaciones')}
                      className={`text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                        seguimientoLeftTab === 'observaciones'
                          ? 'bg-[#235b4e] text-white shadow-xs'
                          : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Observaciones ({seguimientoCandidatoInfo.seguimientos?.length || 0})
                    </button>
                  </div>
                  {isLoadingSeguimientoExpediente && (
                    <div className="flex items-center gap-1.5 text-xs text-[#bc955c] font-semibold">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span className="text-[11px]">Cargando...</span>
                    </div>
                  )}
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

                  {isLoadingSeguimientoExpediente && seguimientoExpedienteItems.length === 0 && (!seguimientoCandidatoInfo.seguimientos || seguimientoCandidatoInfo.seguimientos.length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
                      <RefreshCw className="w-7 h-7 text-[#bc955c] animate-spin" />
                      <p className="text-xs font-semibold text-slate-500">Recuperando expediente e historial del candidato...</p>
                    </div>
                  ) : seguimientoLeftTab === 'expediente' ? (
                    seguimientoExpedienteItems.length === 0 ? (
                      <div className="text-center text-slate-400 text-sm py-12 italic flex flex-col items-center justify-center gap-2">
                        <FolderOpen className="w-8 h-8 text-slate-300 stroke-1" />
                        <span>No hay registros en el expediente aún.</span>
                      </div>
                    ) : (
                      <div className="relative border-l-2 border-[#bc955c]/30 ml-3 space-y-4">
                        {seguimientoExpedienteItems.map((item: any, idx: number) => {
                          const tipoUpper = (item.tipo || '').toUpperCase();
                          const isCita = tipoUpper === 'CITA';
                          const isPostulacion = tipoUpper === 'POSTULACION';
                          const isColocacion = tipoUpper === 'COLOCACION';
                          const isEvento = tipoUpper === 'EVENTO';
                          const isPsico = tipoUpper === 'PERFILAMIENTO_PSIC';

                          let dotBg = 'bg-[#bc955c]';
                          let badgeBg = 'bg-slate-100 text-slate-700 border-slate-200';
                          let badgeText = item.tipo;
                          let icon = <Info className="w-3 h-3" />;

                          if (isCita) {
                            dotBg = 'bg-blue-600';
                            badgeBg = 'bg-blue-50 text-blue-800 border-blue-200';
                            badgeText = 'Cita de Atención';
                            icon = <Calendar className="w-3 h-3 text-blue-600" />;
                          } else if (isPostulacion) {
                            dotBg = 'bg-emerald-600';
                            badgeBg = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                            badgeText = 'Canalización / Oferta';
                            icon = <Briefcase className="w-3 h-3 text-emerald-600" />;
                          } else if (isColocacion) {
                            dotBg = 'bg-green-600';
                            badgeBg = 'bg-green-50 text-green-800 border-green-200';
                            badgeText = 'Colocación Exitosa';
                            icon = <CheckCircle className="w-3 h-3 text-green-600" />;
                          } else if (isEvento) {
                            dotBg = 'bg-purple-600';
                            badgeBg = 'bg-purple-50 text-purple-800 border-purple-200';
                            badgeText = 'Evento de Reclutamiento';
                            icon = <Users className="w-3 h-3 text-purple-600" />;
                          } else if (isPsico) {
                            dotBg = 'bg-indigo-600';
                            badgeBg = 'bg-indigo-50 text-indigo-800 border-indigo-200';
                            badgeText = 'Psicometría';
                            icon = <FileText className="w-3 h-3 text-indigo-600" />;
                          }

                          const fechaStr = item.fecha ? item.fecha.toString().split('T')[0] : '';
                          const dateParts = fechaStr ? fechaStr.split('-') : [];
                          const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : fechaStr;

                          return (
                            <div key={`exp-${idx}`} className="relative pl-5">
                              <div className={`absolute w-3 h-3 ${dotBg} rounded-full -left-[7px] top-2 shadow`}></div>
                              <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start mb-2 gap-2 flex-wrap">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border flex items-center gap-1 ${badgeBg}`}>
                                    {icon}
                                    {badgeText}
                                  </span>
                                  <div className="flex items-center gap-1.5 ml-auto">
                                    {item.estatus && (
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                        item.estatus === 'Colocado' ? 'bg-green-100 text-green-800' :
                                        item.estatus === 'Rechazado' ? 'bg-red-100 text-red-800' :
                                        item.estatus === 'En Proceso' ? 'bg-amber-100 text-amber-800' :
                                        'bg-slate-100 text-slate-700'
                                      }`}>
                                        {item.estatus}
                                      </span>
                                    )}
                                    {formattedDate && (
                                      <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                                        {formattedDate}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {item.puestoOfrecido && (
                                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                                    <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{item.puestoOfrecido}</span>
                                  </div>
                                )}

                                {item.empresaNombre && (
                                  <div className="text-xs text-slate-600 flex items-center gap-1.5 mb-1 font-medium">
                                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{item.empresaNombre}</span>
                                  </div>
                                )}

                                {item.sueldo != null && Number(item.sueldo) > 0 && (
                                  <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mb-1">
                                    <DollarSign className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    <span>{new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(item.sueldo)}</span>
                                  </div>
                                )}

                                {item.descripcion && (
                                  <div className="mt-2 text-xs bg-slate-50 p-2.5 rounded border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-wrap">
                                    {isCita && <span className="font-bold text-[#235b4e] block mb-1">Observación registrada:</span>}
                                    {item.descripcion}
                                  </div>
                                )}

                                {(item.consejeroCita || item.consejeroObservacion || item.fechaObservacion) && (
                                  <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                                    {(item.consejeroCita || item.consejeroObservacion) && (
                                      <div className="flex items-center gap-1">
                                        <User className="w-3 h-3" />
                                        <span>Atendido por: {item.consejeroCita || item.consejeroObservacion}</span>
                                      </div>
                                    )}
                                    {item.fechaObservacion && (
                                      <div className="flex items-center gap-1 text-slate-600 font-medium">
                                        <Clock className="w-3 h-3 text-[#bc955c]" />
                                        <span>Obs: {new Date(item.fechaObservacion).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' })} {item.horaObservacion ? `(${item.horaObservacion})` : ''}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : (
                    /* Tab Observaciones */
                    !seguimientoCandidatoInfo.seguimientos || seguimientoCandidatoInfo.seguimientos.length === 0 ? (
                      <div className="text-center text-slate-400 text-sm py-12 italic flex flex-col items-center justify-center gap-2">
                        <MessageSquare className="w-8 h-8 text-slate-300 stroke-1" />
                        <span>No hay observaciones registradas aún.</span>
                      </div>
                    ) : (
                      <div className="relative border-l-2 border-[#bc955c]/30 ml-3 space-y-5">
                        {seguimientoCandidatoInfo.seguimientos.map((seg: any) => (
                          <div key={seg.id} className="relative pl-5">
                            <div className="absolute w-3 h-3 bg-[#bc955c] rounded-full -left-[7px] top-1.5 shadow"></div>
                            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
                              <div className="flex justify-between items-start mb-2">
                                <span className="font-bold text-xs text-[#235b4e] bg-pink-50 px-2 py-0.5 rounded border border-pink-100">
                                  {seg.origen || 'Registro de Seguimiento'}
                                </span>
                                <div className="flex gap-2 items-center">
                                  {(userInfo?.id === seg.cveUser || userInfo?.idRol === 1) && (
                                    <button 
                                      onClick={() => {
                                        setEditObservacionId(seg.id);
                                        setEditObservacionText(seg.observacion || '');
                                      }}
                                      className="text-slate-400 hover:text-[#bc955c] transition-colors cursor-pointer"
                                      title="Editar observación"
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                  )}
                                  <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                                    {seg.fecha}
                                  </span>
                                </div>
                              </div>
                              {seg.vacantePuesto && (
                                <div className="text-[11px] text-slate-600 mb-1.5 font-medium flex items-center gap-1">
                                  <Briefcase className="w-3 h-3 text-slate-400" />
                                  <span>{seg.vacantePuesto} {seg.empresaNombre ? `(${seg.empresaNombre})` : ''}</span>
                                </div>
                              )}
                              {editObservacionId === seg.id ? (
                                <div className="mt-2 space-y-2">
                                  <div className="bg-white rounded border border-slate-300 focus-within:border-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:min-h-[80px] [&_.ql-editor]:text-xs">
                                    <ReactQuill 
                                      theme="snow"
                                      modules={quillModules}
                                      value={editObservacionText}
                                      onChange={setEditObservacionText}
                                    />
                                  </div>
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
                                      onClick={async () => {
                                        await updateObservacion(seg.id, editObservacionText);
                                        setEditObservacionId(null);
                                      }} 
                                      className="px-2.5 py-1 text-[10px] bg-[#bc955c] text-white rounded hover:bg-[#a07c4c] cursor-pointer font-bold"
                                    >
                                      Guardar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-xs text-slate-700 leading-relaxed">
                                  {seg.observacion ? renderObservacionHtml(seg.observacion) : <span className="italic text-slate-400">Sin detalles</span>}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Right Column: New Tracking Form */}
              <div className="flex flex-col h-full border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 shrink-0">
                  <h4 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-[#235b4e]" />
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
                          <label key={opt} className={`flex items-center gap-2 text-xs p-2 rounded border transition-colors ${disabled ? 'opacity-60 cursor-not-allowed bg-slate-50 border-slate-200' : (seguimientoForm.opcion === opt ? 'border-[#235b4e] bg-[#235b4e]/5 cursor-pointer' : 'border-slate-200 hover:bg-slate-50 cursor-pointer')}`}>
                            <input 
                              type="radio" 
                              name="opcion" 
                              value={opt} 
                              checked={seguimientoForm.opcion === opt}
                              onChange={() => !disabled && handleOpcionChange(opt)}
                              disabled={disabled}
                              className={`accent-[#235b4e] w-3.5 h-3.5 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                            />
                            <span className={`font-medium ${disabled ? 'text-slate-400' : (seguimientoForm.opcion === opt ? 'text-[#235b4e]' : 'text-slate-600')}`}>{opt}</span>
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
                          className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-2 focus:ring-[#bc955c]/30 shadow-sm transition-all text-slate-700"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 uppercase">Vía</label>
                        <select 
                          value={seguimientoForm.viaSeguimiento}
                          onChange={(e) => setSeguimientoForm({...seguimientoForm, viaSeguimiento: e.target.value})}
                          className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-2 focus:ring-[#bc955c]/30 shadow-sm transition-all text-slate-700 cursor-pointer"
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
                        className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-2 focus:ring-[#bc955c]/30 shadow-sm transition-all text-slate-700 placeholder-slate-400"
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

                    <div className="space-y-1.5 mt-2">
                        <label className="text-[10px] font-bold text-[#235b4e] uppercase tracking-wider flex items-center gap-1 mb-1">
                          <FileText className="w-3.5 h-3.5 text-[#bc955c]" />
                          Observaciones / Detalles
                        </label>
                        <div className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-2 focus-within:ring-[#bc955c]/30 shadow-sm overflow-hidden transition-all [&_.quill]:flex [&_.quill]:flex-col [&_.quill]:h-[180px] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-toolbar]:bg-slate-50 [&_.ql-container]:border-none [&_.ql-container]:flex-1 [&_.ql-container]:overflow-y-auto [&_.ql-editor]:text-sm [&_.ql-editor]:font-medium [&_.ql-editor]:text-slate-700">
                          <ReactQuill 
                            theme="snow"
                            modules={quillModules}
                            value={seguimientoForm.observaciones}
                            onChange={(val) => setSeguimientoForm({...seguimientoForm, observaciones: val})}
                            placeholder="Escribe aquí de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."
                          />
                        </div>
                      </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-4 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSeguimientoModal(false)}
                      className="border border-slate-300 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-md transition-all cursor-pointer text-slate-600 bg-white shadow-sm hover:shadow"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="bg-gradient-to-r from-[#235b4e] to-[#8a1a48] hover:from-[#4a0d26] hover:to-[#235b4e] text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded-md shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-2 transform hover:-translate-y-0.5"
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

      {showGenerarCvModal && proxyBuscador && !(consejeroTab === 'gestion' && consejeroSubView === 'buscador' && buscadorProxyTab === 'perfil') && (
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
                      cvStyleTemplate === 'classic' ? 'bg-[#235b4e] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                        <div className="border-b-4 border-[#235b4e] pb-6 mb-6">
                          <div className="flex justify-between items-start">
                            <div>
                              <h1 className="text-3xl font-extrabold text-[#235b4e] uppercase tracking-wide">
                                {editBuscadorForm.nombre || proxyBuscador.nombre} {editBuscadorForm.paterno || proxyBuscador.paterno} {editBuscadorForm.materno || proxyBuscador.materno}
                              </h1>
                              <h2 className="text-sm font-bold text-[#bc955c] uppercase tracking-widest mt-1">
                                PUESTO SOLICITADO: {puestoSolicitado}
                              </h2>
                            </div>
                            <div className="text-right text-[11px] font-mono text-slate-500">
                              <div className="font-bold text-[#235b4e]">SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</div>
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
                          <h3 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b-2 border-[#235b4e]/20 pb-1 mb-2">
                            Semblanza Profesional / Resumen Curricular
                          </h3>
                          <div 
                            className="text-xs text-slate-700 leading-relaxed font-sans prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(editBuscadorForm.otrosestudios) }}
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
                        <div className="font-bold text-[#235b4e] uppercase tracking-wider">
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
            <div className="bg-[#235b4e] text-white p-4 flex justify-between items-center border-b border-[#bc955c]/30">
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
                  Está por cambiar el estatus de la vacante <span className="font-extrabold font-mono">"{cancelingVacante.puestoOfrecido}"</span> (Folio: #{cancelingVacante.id || cancelingVacante.cveVacante || cancelingVacante.noVacante}) a <span className="font-bold text-rose-700">CANCELADA</span>.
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
                <span className="text-xs text-slate-500 font-mono block">Folio Oficial: #{viewingCancelDetails.id || viewingCancelDetails.cveVacante || viewingCancelDetails.noVacante}</span>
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
                <p className="text-xs text-white/80 font-medium mt-1 flex items-center gap-2 flex-wrap">
                  <span>
                    Recomendaciones para: <span className="font-bold text-white uppercase">{matchingVacancyModal.puestoOfrecido}</span> (Folio: #{matchingVacancyModal.id || matchingVacancyModal.cveVacante || matchingVacancyModal.noVacante})
                  </span>
                  {isOfertaCertificada(matchingVacancyModal) ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                      <ShieldCheck className="w-3 h-3" />{' '}
                      {Number(matchingVacancyModal?.estatus) === 7
                        ? 'Solo Colocación'
                        : Number(matchingVacancyModal?.estatus) === 9
                          ? 'Bolsa Interna'
                          : 'Oferta Verificada BUET'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40">
                      <AlertTriangle className="w-3 h-3" /> Oferta sin certificar (No canalizable)
                    </span>
                  )}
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

            {/* Sub-pestañas: Motor de Match vs Carteras Compartidas de esta Oferta */}
            {(() => {
              const currentVacanteId = Number(matchingVacancyModal.id || matchingVacancyModal.cveVacante);
              const carterasDeEstaOferta = carterasHistory.filter(c => c.vacanteId === currentVacanteId);
              return (
                <div className="bg-[#1b4339] px-6 py-2.5 flex items-center justify-between border-b border-[#2d5f52] shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMatchingModalTab('match')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                        matchingModalTab === 'match'
                          ? 'bg-white text-[#13322b] shadow-xs'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Motor de Compatibilidad ({matchingCandidatesList.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMatchingModalTab('carteras')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                        matchingModalTab === 'carteras'
                          ? 'bg-white text-[#13322b] shadow-xs'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Share2 className="w-3.5 h-3.5 text-amber-300" />
                      <span>Carteras Compartidas</span>
                      {carterasDeEstaOferta.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-amber-950">
                          {carterasDeEstaOferta.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {matchingModalTab === 'carteras' && carterasDeEstaOferta.length > 0 && (
                    <span className="text-[11px] text-emerald-200 font-medium hidden sm:inline">
                      Haga clic en Generar o Imprimir para volver a obtener el PDF oficial
                    </span>
                  )}
                </div>
              );
            })()}

            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              {matchingModalTab === 'carteras' ? (
                /* Vista del apartado de Carteras Compartidas para esta oferta específica */
                (() => {
                  const currentVacanteId = Number(matchingVacancyModal.id || matchingVacancyModal.cveVacante);
                  const carterasDeEstaOferta = carterasHistory.filter(c => c.vacanteId === currentVacanteId);

                  if (carterasDeEstaOferta.length === 0) {
                    return (
                      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
                        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                          <Share2 className="w-7 h-7" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                          No se han compartido carteras para esta oferta aún
                        </h4>
                        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                          Seleccione los candidatos compatibles en la pestaña <strong>Motor de Compatibilidad</strong> y haga clic en <strong>Compartir Cartera</strong> para vincularlos y generar el expediente PDF oficial.
                        </p>
                        <button
                          type="button"
                          onClick={() => setMatchingModalTab('match')}
                          className="mt-2 px-4 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-xs inline-flex items-center gap-2"
                        >
                          <Zap className="w-4 h-4 text-emerald-300" />
                          Ir al Motor de Compatibilidad
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-emerald-900 font-bold">
                          <CheckCircle className="w-4 h-4 text-emerald-700" />
                          <span>Expedientes compartidos y vinculados con la empresa para esta vacante ({carterasDeEstaOferta.length})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMatchingModalTab('match')}
                          className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
                        >
                          + Compartir nueva cartera
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        {carterasDeEstaOferta.map((item, idx) => (
                          <div key={item.id || idx} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4.5 hover:shadow-md transition-all space-y-3">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="bg-[#17463b] text-white font-bold text-[10px] uppercase px-2.5 py-0.5 rounded">
                                    Cartera #{carterasDeEstaOferta.length - idx}
                                  </span>
                                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    {item.fecha} a las {item.hora} hrs
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1">
                                  Candidatos vinculados: <strong className="text-emerald-700 font-bold">{item.candidatos?.length || 0} postulantes</strong>
                                  {item.consejeroNombre && (
                                    <span className="text-slate-400 text-[11px] ml-2">por {item.consejeroNombre}</span>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleRegenerarCartera(item)}
                                  className="px-3.5 py-2 bg-gradient-to-r from-[#17463b] to-[#235b4e] hover:from-[#133a31] hover:to-[#1c493f] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5 border border-[#bc955c]/40"
                                  title="Volver a generar y descargar el PDF oficial"
                                >
                                  <FileText className="w-3.5 h-3.5 text-amber-300" />
                                  <span>Generar / Ver PDF</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleRegenerarCartera(item)}
                                  className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
                                  title="Imprimir cartera"
                                >
                                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                                  <span>Imprimir</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteCarteraHistorial(item.id, e)}
                                  className="p-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                                  title="Eliminar de este historial"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Candidatos incluidos en esta entrega */}
                            <div>
                              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Candidatos incluidos en esta entrega:</span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                                {item.candidatos?.map((cand: any, cIdx: number) => {
                                  const seeker = cand?.buscador || cand;
                                  const nombre = `${seeker?.nombre || ''} ${seeker?.paterno || ''}`.trim() || 'Candidato';
                                  const seekerId = seeker?.id || seeker?.cveSolicitante || seeker?.seekerId;
                                  const score = cand?.match?.scoreTotal ?? cand?.score ?? 0;
                                  const escolaridad = seeker?.escolaridad || cand?.escolaridad || 'Escolaridad registrada';
                                  return (
                                    <div
                                      key={cIdx}
                                      className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 flex flex-col justify-between"
                                    >
                                      <div className="flex items-start justify-between gap-1">
                                        <span className="font-bold text-xs text-slate-800 uppercase truncate">
                                          {nombre}
                                        </span>
                                        <span className="text-[10px] font-black font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 shrink-0">
                                          {score}%
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                                        <span className="font-mono">#{seekerId}</span>
                                        <span className="truncate max-w-[120px]">{escolaridad}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()
              ) : isLoadingMatchingCandidates ? (
                <div className="flex flex-col items-center justify-center h-48 space-y-4">
                  <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                  <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Ejecutando motor de emparejamiento...</p>
                </div>
              ) : matchingCandidatesList && matchingCandidatesList.length > 0 ? (
                <div className="space-y-4">
                  {/* Barra de herramientas para selección de Cartera Compartida */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleToggleSelectAllCandidates}
                        className="text-xs font-bold text-emerald-800 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-md border border-emerald-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        {selectedCandidateIdsForCartera.length === matchingCandidatesList.length ? (
                          <>
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                            <span>Deseleccionar Todos</span>
                          </>
                        ) : (
                          <>
                            <Square className="w-4 h-4 text-emerald-600" />
                            <span>Seleccionar Todos ({matchingCandidatesList.length})</span>
                          </>
                        )}
                      </button>

                      <span className="text-xs text-slate-700 font-medium">
                        <strong className="text-emerald-700 font-black">{selectedCandidateIdsForCartera.length}</strong> de {matchingCandidatesList.length} seleccionados para <strong>Cartera Compartida</strong>
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Al compartir se vincularán a la vacante y se generará el PDF oficial</span>
                    </div>
                  </div>

                  {/* Tarjetas de Candidatos */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {matchingCandidatesList.map((matchInfo, idx) => {
                      const seeker = matchInfo.buscador || matchInfo || {};
                      const seekerId = seeker.id || seeker.cveSolicitante || seeker.seekerId || idx;
                      const scoreTotal = matchInfo.match?.scoreTotal ?? matchInfo.score ?? 0;
                      const isSelected = selectedCandidateIdsForCartera.includes(Number(seekerId));
                      const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';
                      const expAnos = matchInfo.solicitud?.experienciaAnos || seeker.solicitud?.experienciaAnos || seeker.experiencia || 'No especificada';

                      return (
                        <div 
                          key={seekerId} 
                          className={`p-4 rounded-lg border transition-all flex flex-col relative group ${
                            isSelected 
                              ? 'bg-emerald-50/40 border-emerald-500 shadow-sm ring-1 ring-emerald-400' 
                              : 'bg-white border-gob-border hover:border-slate-300'
                          }`}
                        >
                          {/* Encabezado con Checkbox de Cartera */}
                          <div className="flex justify-between items-start mb-3 border-b border-slate-100 pb-3 gap-2">
                            <div className="flex items-start gap-2.5">
                              <label className="flex items-center pt-0.5 cursor-pointer" title="Seleccionar para Cartera Compartida">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleCandidateForCartera(Number(seekerId))}
                                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                                />
                              </label>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="text-sm font-bold text-slate-800 uppercase">{seeker.nombre || 'Candidato'} {seeker.paterno || ''} {seeker.materno || ''}</h4>
                                  <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">Folio: #{seekerId}</span>
                                  {isCandidatoVerificadoBuet(seeker) ? (
                                    <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3" /> Verificado BUET
                                    </span>
                                  ) : (
                                    <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-1">
                                      <AlertTriangle className="w-3 h-3" /> Sin certificar BUET
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 font-mono mt-0.5">{seeker.curp || 'NO REGISTRADA'}</p>
                              </div>
                            </div>
                            <span className={`px-2.5 py-1 text-[11px] font-extrabold font-mono rounded border shadow-sm shrink-0 ${matchBg}`}>
                              ⚡ {scoreTotal}% MATCH
                            </span>
                          </div>

                          {/* Datos para compartir con la empresa */}
                          <div className="space-y-1.5 mb-3 flex-1 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 font-medium">Ocupación/Puesto:</span>
                              <span className="font-bold text-slate-700 max-w-[190px] truncate" title={seeker.ocupacionPrincipal?.descripcion || seeker.ocupacion || matchInfo.solicitud?.puestoSol}>
                                {seeker.ocupacionPrincipal?.descripcion || seeker.ocupacion || matchInfo.solicitud?.puestoSol || 'No especificada'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 font-medium">Experiencia:</span>
                              <span className="font-bold text-slate-800">
                                {expAnos}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 font-medium">Escolaridad:</span>
                              <span className="font-bold text-slate-700 max-w-[190px] truncate" title={seeker.escolaridad?.descripcion || seeker.escolaridad}>
                                {seeker.escolaridad?.descripcion || seeker.escolaridad || 'No especificada'}
                              </span>
                            </div>

                            {/* Contacto directo a compartir */}
                            <div className="bg-slate-50 p-2 rounded border border-slate-200 mt-2 space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-slate-500 flex items-center gap-1"><Phone className="w-3 h-3 text-emerald-600" /> Teléfono:</span>
                                <span className="font-bold text-slate-800 font-mono">{seeker.telefono || 'Sin teléfono'}</span>
                              </div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-slate-500 flex items-center gap-1"><Mail className="w-3 h-3 text-blue-600" /> Email:</span>
                                <span className="font-medium text-slate-700 max-w-[170px] truncate" title={seeker.email || 'Sin correo'}>{seeker.email || 'Sin correo'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-2">
                            {/* Botones de Consulta y Análisis */}
                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenCandidateProfileFromMatch(seeker)}
                                className="bg-white hover:bg-slate-100 text-slate-700 font-bold text-[10px] uppercase tracking-wider py-1.5 px-1 rounded transition-all cursor-pointer border border-slate-300 flex items-center justify-center gap-1 shadow-xs"
                                title="Ver y editar perfil completo del candidato"
                              >
                                <User className="w-3.5 h-3.5 text-[#bc955c]" />
                                <span>Perfil</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenCandidateSolicitudFromMatch(seeker)}
                                className="bg-white hover:bg-amber-50 text-amber-800 font-bold text-[10px] uppercase tracking-wider py-1.5 px-1 rounded transition-all cursor-pointer border border-amber-300 flex items-center justify-center gap-1 shadow-xs"
                                title="Ver solicitud de empleo del candidato"
                              >
                                <FileText className="w-3.5 h-3.5 text-amber-600" />
                                <span>Solicitud</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setViewingMatchDetails({ ...matchInfo, vacante: matchingVacancyModal })}
                                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] uppercase tracking-wider py-1.5 px-1 rounded transition-all cursor-pointer border border-indigo-200 flex items-center justify-center gap-1 shadow-xs"
                                title="Ver desglose completo de compatibilidad"
                              >
                                <Info className="w-3.5 h-3.5 text-indigo-500" />
                                <span>Desglose</span>
                              </button>
                            </div>

                            {/* Botón de vinculación directa individual */}
                            {(() => {
                              const buetBlockMsg = getCanalizacionBuetError(matchingVacancyModal, seeker);
                              const isBlocked = Boolean(buetBlockMsg);
                              return (
                                <button
                                  type="button"
                                  onClick={() => handleVincularCandidateToVacante(Number(seekerId))}
                                  disabled={linkingCandidateId === Number(seekerId)}
                                  className={`w-full font-bold text-xs uppercase tracking-wider py-2 rounded-md transition-all cursor-pointer border shadow-sm flex justify-center items-center gap-1.5
                                    ${linkingCandidateId === Number(seekerId)
                                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                      : isBlocked
                                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                                        : 'bg-[#175247] hover:bg-[#0f3830] text-white border-emerald-800'}`}
                                  title={buetBlockMsg || 'Canalizar / Vincular directamente al candidato a esta vacante'}
                                >
                                  {linkingCandidateId === Number(seekerId) ? (
                                    <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> Vinculando...</span>
                                  ) : isBlocked ? (
                                    <><AlertTriangle className="w-4 h-4 text-amber-600" /> Requiere Certificación BUET</>
                                  ) : (
                                    <><CheckCircle className="w-4 h-4 text-emerald-300" /> Vincular Candidato</>
                                  )}
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-center px-4 bg-white rounded-lg border border-dashed border-slate-300">
                  <AlertCircle className="w-10 h-10 text-slate-300 mb-3" />
                  <p className="text-slate-500 font-medium text-sm">No se encontraron candidatos con perfiles compatibles.</p>
                  <p className="text-slate-400 text-xs mt-1">El motor requiere similitud en ocupación, habilidades o escolaridad.</p>
                </div>
              )}
            </div>

            <div className="bg-[#f5f5f7] p-4 flex flex-wrap justify-between items-center gap-3 border-t border-gob-border shrink-0">
              {matchingModalTab === 'carteras' ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs text-slate-500 font-medium">
                    Historial guardado localmente de carteras compartidas para esta oferta.
                  </span>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={() => setMatchingVacancyModal(null)}
                      className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer shadow-xs"
                    >
                      Cerrar Panel
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatchingModalTab('match')}
                      className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                    >
                      <Zap className="w-4 h-4 text-emerald-300" />
                      <span>Ir al Motor de Compatibilidad</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">
                      Mostrando {matchingCandidatesList.length} resultados del SNE Match Engine
                    </span>
                    {selectedCandidateIdsForCartera.length > 0 && (
                      <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                        {selectedCandidateIdsForCartera.length} seleccionados
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button 
                      type="button"
                      onClick={() => setMatchingVacancyModal(null)}
                      className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer shadow-xs"
                    >
                      Cerrar Panel
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenCarteraConfirm}
                      disabled={isSharingCartera || selectedCandidateIdsForCartera.length === 0}
                      className={`font-bold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer flex items-center gap-2 shadow-sm ${
                        selectedCandidateIdsForCartera.length === 0
                          ? 'bg-slate-300 text-slate-500 cursor-not-allowed border border-slate-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white border border-emerald-700 shadow-md'
                      }`}
                      title="Compartir cartera con el empresario, vincular candidatos y generar PDF oficial"
                    >
                      {isSharingCartera ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                          <span>Vinculando y Generando Cartera...</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4 text-emerald-100" />
                          <span>Compartir Cartera para esta Oferta ({selectedCandidateIdsForCartera.length})</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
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
                  Candidato: {viewingMatchDetails.buscador?.nombre || viewingMatchDetails.nombre || 'Candidato'} {viewingMatchDetails.buscador?.paterno || viewingMatchDetails.paterno || ''}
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

      {/* Modal Perfil del Candidato desde Match Engine */}
      {selectedCandidateForProfile && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 md:p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border w-[95vw] max-w-5xl flex flex-col shadow-2xl overflow-hidden h-[95vh] md:h-[88vh]">
            <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white p-4.5 flex justify-between items-center border-b-2 border-[#bc955c] shadow-md shrink-0">
              <div className="flex-1 mr-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2.5 text-white drop-shadow-sm">
                    <User className="w-5 h-5 text-[#f5d085]" />
                    Perfil del Candidato: {selectedCandidateForProfile.nombre} {selectedCandidateForProfile.paterno || ''}
                  </h3>
                  <span className="bg-[#bc955c] text-white text-xs font-black px-3 py-1 rounded-md shadow-sm uppercase tracking-wider flex items-center gap-1.5 border border-white/40">
                    <span className="opacity-90">ID Buscador:</span>
                    <span className="text-white font-mono text-sm underline decoration-white/60 font-black">
                      #{selectedCandidateForProfile.seekerId || selectedCandidateForProfile.id || selectedCandidateForProfile.cveSolicitante}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-emerald-100 font-medium uppercase mt-1 tracking-wide">
                  Consulta de datos personales, formación académica, experiencia y perfilamiento
                </p>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedCandidateForProfile(null)}
                className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 text-2xl font-bold cursor-pointer transition-colors ml-4 leading-none"
                title="Cerrar modal"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col p-4 md:p-6 pt-2">
              <BuscadorProfileForm 
                formData={selectedCandidateForProfile} 
                setFormData={setSelectedCandidateForProfile} 
                token={token}
                isBuscadorView={false} 
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gob-border shrink-0 px-4 md:px-6 pb-3 bg-slate-50">
              <button 
                type="button"
                onClick={() => setSelectedCandidateForProfile(null)}
                className="px-5 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors uppercase cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Solicitud del Candidato desde Match Engine */}
      {selectedCandidateForSolicitud && (
        <BuscadorSolicitudModal
          isOpen={true}
          isInline={false}
          onClose={() => setSelectedCandidateForSolicitud(null)}
          token={token || ''}
          seekerId={Number(selectedCandidateForSolicitud.seekerId || selectedCandidateForSolicitud.id || selectedCandidateForSolicitud.cveSolicitante)}
          seekerName={`${selectedCandidateForSolicitud.nombre || ''} ${selectedCandidateForSolicitud.paterno || ''} ${selectedCandidateForSolicitud.materno || ''}`.trim()}
          onSolicitudUpdated={() => {}}
        />
      )}
      {showNewVacancyModal && !(consejeroSubView === 'empresa' && empresaProxyTab === 'ofertas') && (
        <VacanteFormModal isReadOnly={isVacancyReadOnly} />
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

      {/* MODAL DETALLE DE POSTULADOS DE UNA OFERTA (SEGUIMIENTO OFERTAS) */}
      {selectedOfertaForPostulados && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-xl border border-gob-border max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-[#235b4e] text-white p-5 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/10 border border-white/20">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold uppercase tracking-wider text-white">
                    Postulados — {selectedOfertaForPostulados.puestoOfrecido}
                  </h3>
                  <p className="text-xs text-white/80 font-medium mt-0.5">
                    {selectedOfertaForPostulados.empresaNombre} (Folio: #{selectedOfertaForPostulados.id || selectedOfertaForPostulados.cveVacante || selectedOfertaForPostulados.noVacante})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOfertaForPostulados(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors p-1"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-50 space-y-4">
              {isLoadingOfertaPostulados ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-3">
                  <div className="w-8 h-8 border-3 border-[#235b4e] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs font-semibold text-slate-500">Cargando candidatos vinculados...</p>
                </div>
              ) : ofertaPostuladosList.length > 0 ? (
                <div className="space-y-3">
                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Total de Candidatos Canalizados:</span>
                    <span className="font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200 font-mono">
                      {ofertaPostuladosList.length} postulado(s)
                    </span>
                  </div>

                  <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#f5f5f7] border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                          <th className="p-3">Candidato</th>
                          <th className="p-3">CURP / Contacto</th>
                          <th className="p-3">Fecha Postulación</th>
                          <th className="p-3">Estatus</th>
                          <th className="p-3 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                        {ofertaPostuladosList.map((app: any) => (
                          <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3">
                              <span className="font-bold text-slate-800 block">
                                {app.buscador?.nombre} {app.buscador?.paterno} {app.buscador?.materno}
                              </span>
                              {app.observacion && (
                                <span className="text-[10px] text-slate-500 block truncate max-w-xs mt-0.5">
                                  {app.observacion}
                                </span>
                              )}
                            </td>
                            <td className="p-3 font-mono text-[10px] text-slate-600">
                              <div>{app.buscador?.curp}</div>
                              <div className="text-slate-400 mt-0.5">{app.buscador?.telefono || '—'}</div>
                            </td>
                            <td className="p-3 font-mono text-[10px] text-slate-500">
                              {app.fechaEnvio}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                app.status === 4 || app.statusDesc === 'Colocado' ? 'bg-emerald-100 text-emerald-800' :
                                app.status === 3 || app.statusDesc === 'Rechazado' ? 'bg-red-100 text-red-800' :
                                app.status === 2 || app.statusDesc === 'Entrevista' ? 'bg-amber-100 text-amber-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {app.statusDesc}
                              </span>
                            </td>
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOfertaForPostulados(null);
                                  handleOpenSeguimiento(app);
                                }}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded transition-all cursor-pointer border border-emerald-200"
                              >
                                Seguimiento
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOfertaForPostulados(null);
                                  handleNavigateToManageBuscador(app.buscador?.id);
                                }}
                                className="bg-[#4a90e2]/15 hover:bg-[#4a90e2]/25 text-[#4a90e2] font-bold text-[10px] uppercase px-2.5 py-1.5 rounded transition-all cursor-pointer"
                              >
                                Expediente
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs italic">
                  No se encontraron candidatos registrados para esta oferta de empleo.
                </div>
              )}
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end border-t border-gob-border">
              <button
                type="button"
                onClick={() => setSelectedOfertaForPostulados(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs uppercase px-5 py-2 rounded-lg transition-all cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL DE CONFIRMACIÓN / ENVÍO DE GUÍA PSICOMÉTRICA POR CORREO ─── */}
      {guiaEmailModal.open && guiaEmailModal.alerta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-scale-up">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#235b4e] to-[#10312b] text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/10 rounded-lg">
                  <Mail className="w-5 h-5 text-[#C5A572]" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">Notificar Guía de Evaluación Psicométrica</h3>
                  <p className="text-[11px] text-rose-100/80">Servicio Nacional de Empleo Chiapas • SIVILAB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuiaEmailModal({ open: false, alerta: null, email: '', tipoPrueba: '' })}
                className="text-white/70 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Candidato:</span>
                  <span className="font-bold text-slate-800">{guiaEmailModal.alerta.personaNombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">CURP:</span>
                  <span className="font-mono font-bold text-slate-800">{guiaEmailModal.alerta.personaCurp || 'No registrada'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Batería Asignada:</span>
                  <span className="font-bold text-[#235b4e]">{guiaEmailModal.tipoPrueba}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  Correo Electrónico de Destino <span className="text-rose-600">*</span>
                </label>
                <input
                  type="email"
                  value={guiaEmailModal.email}
                  onChange={(e) => setGuiaEmailModal(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="ejemplo@correo.com"
                  className="w-full bg-[#f8fafc] border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Se enviará la plantilla institucional con las instrucciones de acceso, credenciales e introducción oficial a la prueba.
                </p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  Al confirmar el envío, el buscador recibirá inmediatamente las instrucciones paso a paso para contestar su evaluación en el portal.
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setGuiaEmailModal({ open: false, alerta: null, email: '', tipoPrueba: '' })}
                className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleMarcarGuiaEnviada(guiaEmailModal.alerta.idReferencia, guiaEmailModal.email)}
                className="px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                title="Quitar de notificaciones sin enviar correo si ya se envió previamente"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Ya enviada (Quitar alerta)
              </button>
              <button
                type="button"
                onClick={() => handleEnviarGuiaPsicometria(guiaEmailModal.alerta.idReferencia, guiaEmailModal.email, guiaEmailModal.tipoPrueba)}
                disabled={sendingGuiaId === guiaEmailModal.alerta.idReferencia || !guiaEmailModal.email.includes('@')}
                className="px-5 py-2.5 rounded-xl bg-[#235b4e] hover:bg-[#1a473d] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center gap-2"
              >
                {sendingGuiaId === guiaEmailModal.alerta.idReferencia ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Enviando Guía...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Enviar Guía Oficial
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showFormatoAtencionSessionModal && (
        <FormatoAtencionModal
          token={token || ''}
          isOpen={showFormatoAtencionSessionModal}
          onClose={() => setShowFormatoAtencionSessionModal(false)}
          data={formatoAtencionSessionData}
        />
      )}
      {/* Modal para Compartir Oferta */}
      {sharingVacancy && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden flex flex-col animate-scale-up">
            {/* Cabecera del Modal */}
            <div className="p-4 bg-gradient-to-r from-[#003B5C] to-[#00273d] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-amber-300">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black tracking-wide">Compartir Oferta de Empleo</h4>
                  <p className="text-[11px] text-slate-300">Folio: #{sharingVacancy.cveVacante || sharingVacancy.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSharingVacancy(null)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cuerpo del Modal */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Tarjeta Resumen */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h5 className="text-base font-extrabold text-slate-900">{sharingVacancy.puestoOfrecido}</h5>
                <p className="text-xs font-bold text-[#bc955c] mt-0.5">{sharingVacancy.empresa?.nombre || 'Empresa Registrada'}</p>
                <div className="flex flex-wrap gap-2 mt-3 text-xs">
                  <span className="bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-md border border-emerald-200">
                    Sueldo: ${sharingVacancy.salario?.toLocaleString() || 'No especificado'}
                  </span>
                  <span className="bg-indigo-50 text-indigo-800 font-bold px-2 py-0.5 rounded-md border border-indigo-200">
                    📍 {sharingVacancy.municipio?.nombre || 'Chiapas'}
                  </span>
                </div>
              </div>

              {/* Botones de Acción Rápida */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(sharingVacancy)}
                  className="bg-[#25D366] hover:bg-[#20ba59] text-white p-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar por WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyVacancyShare(sharingVacancy)}
                  className="bg-[#003B5C] hover:bg-[#00273d] text-white p-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  {copiedShare ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      ¡Copiado al Portapapeles!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copiar Ficha de Oferta
                    </>
                  )}
                </button>
              </div>

              {/* Opción Nativa si disponible */}
              {typeof navigator !== 'undefined' && !!navigator.share && (
                <button
                  type="button"
                  onClick={() => handleNativeShare(sharingVacancy)}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 p-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-300"
                >
                  <Share2 className="w-4 h-4 text-slate-600" />
                  Compartir en otras aplicaciones del sistema
                </button>
              )}

              {/* Vista Previa del Texto a Compartir */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                  Texto que se compartirá:
                </span>
                <pre className="bg-slate-900 text-emerald-300 p-3 rounded-xl text-[11px] font-mono whitespace-pre-wrap leading-relaxed select-all border border-slate-800">
                  {getVacancyShareSummary(sharingVacancy)}
                </pre>
              </div>
            </div>

            {/* Pie del Modal */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSharingVacancy(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Profesional de Confirmación de Cartera Compartida */}
      {showCarteraConfirmModal && matchingVacancyModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full flex flex-col shadow-2xl overflow-hidden">
            {/* Header con degradado institucional y detalles dorados */}
            <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white p-5 border-b-2 border-[#bc955c] flex items-start justify-between relative overflow-hidden">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-32 h-32 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center gap-3.5 relative z-10">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400/20 to-emerald-400/10 border border-amber-300/30 flex items-center justify-center text-amber-300 shadow-inner">
                  <Share2 className="w-5 h-5 text-[#f5d085]" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-wide text-white drop-shadow-xs">
                    Compartir Cartera de Candidatos
                  </h3>
                  <p className="text-xs text-emerald-100 font-medium tracking-normal mt-0.5">
                    Vinculación formal y generación de expediente PDF para la empresa
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !isSharingCartera && setShowCarteraConfirmModal(false)}
                disabled={isSharingCartera}
                className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors cursor-pointer leading-none relative z-10"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido / Cuerpo del Modal */}
            <div className="p-6 space-y-4 bg-slate-50/60">
              {/* Tarjeta de la Vacante Destino */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/70 inline-flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-emerald-700" />
                    Oferta de Empleo
                  </span>
                  <span className="font-mono font-bold text-slate-700 text-[11px]">
                    #{matchingVacancyModal.id || matchingVacancyModal.cveVacante || matchingVacancyModal.noVacante}
                  </span>
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900 uppercase">
                    {matchingVacancyModal.puestoOfrecido}
                  </h4>
                  <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mt-0.5">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    {matchingVacancyModal.empresa?.nombreComercial || matchingVacancyModal.empresa?.razonSocial || matchingVacancyModal.nombreEmpresa || 'Empresa Registrada'}
                  </p>
                </div>
              </div>

              {/* Lista compacta de candidatos seleccionados */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-700" />
                    Candidatos Seleccionados para Compartir:
                  </span>
                  <span className="text-xs font-black bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-300">
                    {selectedCandidateIdsForCartera.length} de {matchingCandidatesList.length}
                  </span>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100">
                  {matchingCandidatesList
                    .filter(c => c && selectedCandidateIdsForCartera.includes(Number(c.seekerId || c.id || c.cveSolicitante)))
                    .map((c, i) => {
                      const seeker = c?.buscador || c;
                      if (!seeker) return null;
                      const seekerId = seeker?.id || seeker?.cveSolicitante || seeker?.seekerId;
                      const score = c?.match?.scoreTotal ?? c?.score ?? 0;
                      return (
                        <div key={seekerId || i} className="pt-1.5 first:pt-0 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 truncate mr-2">
                            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                              {i + 1}
                            </span>
                            <span className="font-bold text-slate-800 uppercase truncate">
                              {seeker?.nombre || 'Candidato'} {seeker?.paterno || ''}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              #{seekerId}
                            </span>
                          </div>
                          <span className="text-[10px] font-black font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            ⚡ {score}% Match
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Consecuencias y puntos clave */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-emerald-50/80 rounded-xl p-3 border border-emerald-200/80 flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-emerald-950 uppercase tracking-tight">
                      Vinculación Oficial
                    </h5>
                    <p className="text-[11px] text-emerald-800 leading-tight mt-0.5">
                      Los candidatos quedarán postulados y vinculados formalmente a esta vacante.
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50/80 rounded-xl p-3 border border-amber-200/80 flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-amber-950 uppercase tracking-tight">
                      Expediente PDF
                    </h5>
                    <p className="text-[11px] text-amber-800 leading-tight mt-0.5">
                      Se generará la "Cartera Compartida" oficial lista para descargar o imprimir.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer con botones de decisión claros y amigables */}
            <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCarteraConfirmModal(false)}
                disabled={isSharingCartera}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
              >
                Cancelar y Regresar
              </button>

              <button
                type="button"
                onClick={executeCompartirCartera}
                disabled={isSharingCartera}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] hover:from-[#133a31] hover:to-[#1c493f] text-white font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center gap-2 border border-[#bc955c]/50 disabled:opacity-50"
              >
                {isSharingCartera ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Vinculando y Generando...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Sí, Compartir y Vincular ({selectedCandidateIdsForCartera.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Historial Global de Carteras Compartidas */}
      {showHistorialCarterasModal && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header Institucional */}
            <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white p-5 border-b-2 border-[#bc955c] flex items-start justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-amber-300 border border-white/20 shrink-0">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-wider text-white">
                    Historial de Carteras Compartidas
                  </h3>
                  <p className="text-xs text-white/80 font-medium mt-0.5">
                    Expedientes oficiales de candidatos compartidos con empresas. Puede volver a generarlos o imprimirlos en cualquier momento.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHistorialCarterasModal(false)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors p-1"
                title="Cerrar ventana"
              >
                &times;
              </button>
            </div>

            {/* Barra de Búsqueda y Métricas */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchCarterasHistory}
                  onChange={(e) => setSearchCarterasHistory(e.target.value)}
                  placeholder="Buscar por vacante, empresa, puesto o candidato..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
                />
                {searchCarterasHistory && (
                  <button
                    type="button"
                    onClick={() => setSearchCarterasHistory('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                  >
                    &times;
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg font-bold text-slate-700 shadow-2xs">
                  📁 Total: <strong className="text-emerald-700">{carterasHistory.length}</strong> cartera(s)
                </span>
                {carterasHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('¿Está seguro de que desea limpiar todo el historial de carteras compartidas?')) {
                        setCarterasHistory([]);
                        localStorage.removeItem('sivilab_carteras_compartidas_history');
                        toast.success('Historial de carteras vaciado.');
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border border-rose-200 font-bold"
                    title="Vaciar todo el historial"
                  >
                    Vaciar Historial
                  </button>
                )}
              </div>
            </div>

            {/* Contenido Principal con Scroll */}
            <div className="p-5 overflow-y-auto flex-1 bg-slate-100/60 space-y-3.5">
              {(() => {
                const query = searchCarterasHistory.trim().toLowerCase();
                const filtered = carterasHistory.filter(item => {
                  if (!query) return true;
                  const matchPuesto = (item.puestoOfrecido || '').toLowerCase().includes(query);
                  const matchEmpresa = (item.empresaNombre || '').toLowerCase().includes(query);
                  const cleanQ = query.replace(/^#/, '');
                  const matchNoVacante = (item.noVacante || '').toLowerCase().includes(query) ||
                                         String(item.vacanteId || item.cveVacante || item.id || '').includes(cleanQ);
                  const matchCandidatos = item.candidatos?.some((c: any) => {
                    const seeker = c.buscador || c;
                    const full = `${seeker.nombre || ''} ${seeker.paterno || ''} ${seeker.materno || ''}`.toLowerCase();
                    return full.includes(query);
                  });
                  return matchPuesto || matchEmpresa || matchNoVacante || matchCandidatos;
                });

                if (carterasHistory.length === 0) {
                  return (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
                        <Share2 className="w-8 h-8" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                        No hay carteras compartidas registradas
                      </h4>
                      <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                        Cuando utilice el botón <strong>"Compartir Cartera para esta Oferta"</strong> dentro del motor de compatibilidad de una vacante, el expediente generado se guardará aquí automáticamente.
                      </p>
                    </div>
                  );
                }

                if (filtered.length === 0) {
                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                      No se encontraron carteras compartidas que coincidan con "<strong>{searchCarterasHistory}</strong>".
                    </div>
                  );
                }

                return (
                  <div className="space-y-3.5">
                    {filtered.map((item, idx) => {
                      const totalCands = item.candidatos?.length || 0;
                      return (
                        <div
                          key={item.id || idx}
                          className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-4.5 space-y-3"
                        >
                          {/* Fila Superior */}
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  #{item.vacanteId || item.cveVacante || item.id || item.noVacante}
                                </span>
                                <h4 className="text-sm font-extrabold text-slate-900 uppercase">
                                  {item.puestoOfrecido}
                                </h4>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
                                <span className="font-bold text-[#bc955c] flex items-center gap-1">
                                  <Building2 className="w-3.5 h-3.5" />
                                  {item.empresaNombre}
                                </span>
                                <span>&bull;</span>
                                <span className="text-slate-500 flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  {item.fecha} a las {item.hora} hrs
                                </span>
                                {item.consejeroNombre && (
                                  <>
                                    <span>&bull;</span>
                                    <span className="text-slate-400">Por {item.consejeroNombre}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Botones de Acción */}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setShowHistorialCarterasModal(false);
                                  handleRegenerarCartera(item);
                                }}
                                className="px-4 py-2 bg-gradient-to-r from-[#17463b] to-[#235b4e] hover:from-[#133a31] hover:to-[#1c493f] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5 border border-[#bc955c]/40"
                                title="Volver a generar y descargar el PDF oficial"
                              >
                                <FileText className="w-4 h-4 text-amber-300" />
                                <span>Generar / Ver PDF</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setShowHistorialCarterasModal(false);
                                  handleRegenerarCartera(item);
                                }}
                                className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
                                title="Imprimir cartera oficial"
                              >
                                <Printer className="w-4 h-4 text-slate-600" />
                                <span>Imprimir</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => handleDeleteCarteraHistorial(item.id, e)}
                                className="p-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                                title="Quitar de este historial"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Chips de Candidatos Compartidos */}
                          <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-200/80">
                            <div className="flex items-center justify-between text-xs mb-2">
                              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-emerald-700" />
                                {totalCands} Candidato(s) Compartido(s) y Vinculados:
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                              {item.candidatos?.map((cand: any, cIdx: number) => {
                                const seeker = cand?.buscador || cand;
                                const nombre = `${seeker?.nombre || ''} ${seeker?.paterno || ''}`.trim() || 'Candidato';
                                const seekerId = seeker?.id || seeker?.cveSolicitante || seeker?.seekerId;
                                const score = cand?.match?.scoreTotal ?? cand?.score ?? 0;
                                const escolaridad = seeker?.escolaridad || cand?.escolaridad || 'Escolaridad registrada';
                                return (
                                  <div
                                    key={cIdx}
                                    className="bg-white rounded-lg p-2.5 border border-slate-200 shadow-2xs flex flex-col justify-between"
                                  >
                                    <div className="flex items-start justify-between gap-1">
                                      <span className="font-bold text-xs text-slate-800 uppercase truncate">
                                        {nombre}
                                      </span>
                                      <span className="text-[10px] font-black font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 shrink-0">
                                        {score}%
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                                      <span className="font-mono">#{seekerId}</span>
                                      <span className="truncate max-w-[120px]">{escolaridad}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="p-3 bg-white border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowHistorialCarterasModal(false)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cerrar Ventana
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Oficial de Cartera Compartida con Generación de PDF */}
      <CarteraCompartidaModal
        isOpen={carteraModalData.isOpen}
        onClose={() => setCarteraModalData({ isOpen: false, vacante: null, candidatos: [] })}
        vacante={carteraModalData.vacante}
        candidatos={carteraModalData.candidatos}
        consejeroInfo={userInfo}
      />

      {/* Modal de Código QR y Postulaciones Abiertas */}
      {showQrModal && !(consejeroSubView === 'empresa' && empresaProxyTab === 'ofertas') && (
        <QrOfertaModal
          isOpen={showQrModal}
          onClose={() => {
            setShowQrModal(false);
            setSelectedVacancyForQr(null);
            setSelectedEmpresaForQr(null);
          }}
          vacante={selectedVacancyForQr}
          empresa={selectedEmpresaForQr}
          token={token}
        />
      )}

      {/* Modal de Plantillas WhatsApp para Consejeros */}
      <WhatsAppPlantillasModal
        isOpen={showWhatsAppPanel}
        onClose={() => setShowWhatsAppPanel(false)}
        selectedTemplate={whatsappTemplate}
        onSelectTemplate={setWhatsappTemplate}
        initialData={{
          nombre: proxyBuscador?.nombre ? `${proxyBuscador.nombre} ${proxyBuscador.paterno || ''}`.trim() : '',
          empresa: proxyEmpresa?.nombre || proxyEmpresa?.razonSocial || '',
          telefono: proxyBuscador?.telefono || proxyEmpresa?.telefono || '',
          municipio: proxyBuscador?.municipio?.nombre || proxyEmpresa?.municipio?.nombre || '',
        }}
      />

      {/* Modal de Solicitudes de Empresas Exprés (/publicar-oferta) */}
      <SolicitudesEmpresaModal
        isOpen={showSolicitudesEmpresaModal}
        onClose={() => setShowSolicitudesEmpresaModal(false)}
        consejeroNombre={userInfo?.nombreCompleto || userInfo?.username || 'Consejero SNE'}
        onCountChange={setNuevasSolicitudesEmpresaCount}
      />

      {/* Modal de Distintivo Digital de Empresa */}
      {!(consejeroSubView === 'empresa' && empresaProxyTab === 'ofertas') && (
        <DistintivoEmpresaModal
          isOpen={showDistintivoModal}
          onClose={() => {
            setShowDistintivoModal(false);
            setSelectedEmpresaForDistintivo(null);
          }}
          empresa={selectedEmpresaForDistintivo}
        />
      )}

      {/* Panel Flotante de Match Instantáneo SNE tras guardar vacante */}
      {matchInstantaneoData && (
        <MatchInstantaneoPanel
          total={matchInstantaneoData.total}
          vacante={matchInstantaneoData.vacante}
          onVerCandidatos={() => handleOpenMatchingCandidatesModal(matchInstantaneoData.vacante)}
          onEnviarCartera={() => handleEnviarACarteraInmediata(matchInstantaneoData.vacante)}
          onClose={() => {
            if (matchPanelTimerRef.current) {
              clearTimeout(matchPanelTimerRef.current);
              matchPanelTimerRef.current = null;
            }
            setMatchInstantaneoData(null);
          }}
        />
      )}
    </div>
  );
}







