import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { 
  ShieldCheck, 
  Building2, 
  Briefcase, 
  Users, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Award, 
  RefreshCw, 
  AlertTriangle, 
  Edit3, 
  Sparkles, 
  Check, 
  X, 
  Sliders, 
  Target, 
  BadgeCheck,
  LayoutGrid,
  List,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  AlertCircle,
  FileCheck2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Calendar,
  Copy,
  UserCheck,
  Inbox,
  Download,
  Share2,
  Terminal,
  ExternalLink,
  Eye,
  EyeOff,
  Trash2,
  Key,
  Info,
  CheckCircle,
  Send,
  Code,
  MessageSquare,
  Clock,
  ArrowLeft,
  Save,
  RotateCcw
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { EmpresaModal } from '../components/EmpresaModal';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { BuetEvaluacionModal } from '../components/BuetEvaluacionModal';
import { BuscadorProfileForm } from '../components/BuscadorProfileForm';
import { BuscadorSolicitudModal } from '../components/BuscadorSolicitudModal';
import { parseVacancyToForm, mapBuetVacanteToForm, mapBuetCandidatoToForms } from '../utils/vacancyUtils';
import { OfertaCertificacionMenu, EmpresaCertificacionMenu } from '../components/OfertaCertificacionMenu';

// Valor de respaldo para Salario Mínimo General Vigente en México (se actualiza dinámicamente desde Admin -> Datos Claves)
const DEFAULT_SALARIO_MINIMO_MENSUAL_MEXICO = 7468;

function getVigenciaInfo(vigenciaStr?: string | null) {
  if (!vigenciaStr) {
    return {
      hasFecha: false,
      vigenciaLabel: 'Vigente',
      fechaLimiteText: 'Sin fecha límite',
      diasText: 'Vigencia abierta',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      daysColorClass: 'text-slate-500'
    };
  }

  const datePart = vigenciaStr.split('T')[0];
  const parts = datePart.split('-');
  let vigenciaDate: Date;
  if (parts.length === 3) {
    vigenciaDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  } else {
    vigenciaDate = new Date(vigenciaStr);
  }

  if (Number.isNaN(vigenciaDate.getTime())) {
    return {
      hasFecha: false,
      vigenciaLabel: 'Vigente',
      fechaLimiteText: vigenciaStr,
      diasText: '—',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      daysColorClass: 'text-slate-500'
    };
  }

  vigenciaDate.setHours(0, 0, 0, 0);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const diffDays = Math.round((vigenciaDate.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  const fechaLimiteText = vigenciaDate.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return {
      hasFecha: true,
      vigenciaLabel: 'Vencida',
      fechaLimiteText,
      diasText: `Vencida hace ${abs} día${abs === 1 ? '' : 's'}`,
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      daysColorClass: 'text-rose-600 font-bold'
    };
  }

  if (diffDays === 0) {
    return {
      hasFecha: true,
      vigenciaLabel: 'Por vencer',
      fechaLimiteText,
      diasText: 'Vence hoy',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
      daysColorClass: 'text-amber-700 font-bold'
    };
  }

  if (diffDays <= 7) {
    return {
      hasFecha: true,
      vigenciaLabel: 'Por vencer',
      fechaLimiteText,
      diasText: `Falta${diffDays === 1 ? '' : 'n'} ${diffDays} día${diffDays === 1 ? '' : 's'}`,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
      daysColorClass: 'text-amber-700 font-bold'
    };
  }

  return {
    hasFecha: true,
    vigenciaLabel: 'Vigente',
    fechaLimiteText,
    diasText: `Faltan ${diffDays} días`,
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    daysColorClass: 'text-emerald-700 font-semibold'
  };
}

export default function ValidacionView() {
  const navigate = useNavigate();
  const { 
    token, 
    userInfo, 
    setNewVacancyForm, 
    setEditingVacancyId, 
    setShowNewVacancyModal,
    showNewVacancyModal,
    handleNavigateToManageBuscador
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<'empresas' | 'vacantes' | 'candidatos' | 'entrantes_buet'>('vacantes');
  const [ofertasViewMode, setOfertasViewMode] = useState<'tarjetas_empresa' | 'tabla'>('tarjetas_empresa');
  const [candidatosViewMode, setCandidatosViewMode] = useState<'tarjetas' | 'tabla'>('tarjetas');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>({
    empresas: [],
    vacantes: [],
    candidatos: [],
    metricas: {
      totalEmpresas: 0,
      empresasVerificadas: 0,
      empresasPendientes: 0,
      porcentajeEmpresasVerificadas: 0,
      totalVacantes: 0,
      vacantesVerificadas: 0,
      vacantesSoloColocacion: 0,
      vacantesBolsaInterna: 0,
      vacantesVigentes: 0,
      vacantesPendientes: 0,
      porcentajeVacantesVerificadas: 0,
      totalCandidatos: 0,
      candidatosVerificados: 0,
      candidatosPendientes: 0,
      porcentajeCandidatosVerificados: 0
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [remoteCandidatos, setRemoteCandidatos] = useState<any[] | null>(null);
  const [searchingCandidatos, setSearchingCandidatos] = useState(false);
  const [filtroVerificacion, setFiltroVerificacion] = useState<'TODOS' | 'VERIFICADOS' | 'PENDIENTES'>('TODOS');
  const [expandedEmpresas, setExpandedEmpresas] = useState<Record<number, boolean>>({});
  const [openCertMenuKey, setOpenCertMenuKey] = useState<string | null>(null);
  const [salarioMinimoMensual, setSalarioMinimoMensual] = useState<number>(DEFAULT_SALARIO_MINIMO_MENSUAL_MEXICO);

  useEffect(() => {
    api.getDatosClaves(token)
      .then((res) => {
        if (res && typeof res.salarioMinimoMensual === 'number' && res.salarioMinimoMensual > 0) {
          setSalarioMinimoMensual(res.salarioMinimoMensual);
        }
      })
      .catch(() => {
        // Mantiene el valor de respaldo si falla la consulta
      });
  }, [token]);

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
  
  // Estados para Entrantes BUET (Buzón Inbound Webhook)
  const [entrantesBuet, setEntrantesBuet] = useState<any[]>([]);
  const [loadingEntrantes, setLoadingEntrantes] = useState(false);
  const [filtroTipoEntrante, setFiltroTipoEntrante] = useState<'TODOS' | 'SOLICITANTE' | 'VACANTE' | 'EMPRESA' | 'POSTULACION'>('TODOS');
  const [filtroEstatusEntrante, setFiltroEstatusEntrante] = useState<'TODOS' | 'PENDIENTE' | 'INCORPORADO' | 'DESCARTADO'>('PENDIENTE');
  const [expandedJsonItems, setExpandedJsonItems] = useState<Record<string, boolean>>({});
  const [showApiDocModal, setShowApiDocModal] = useState(false);
  const [webhookPingStatus, setWebhookPingStatus] = useState<any | null>(null);
  const [testingPing, setTestingPing] = useState(false);

  // Modales
  const [showEmpresaModal, setShowEmpresaModal] = useState(false);
  const [selectedEmpresaToEdit, setSelectedEmpresaToEdit] = useState<any | null>(null);
  const [selectedBuzonItem, setSelectedBuzonItem] = useState<any | null>(null);
  const [showEvaluacionModal, setShowEvaluacionModal] = useState(false);
  const [selectedEvaluacionItem, setSelectedEvaluacionItem] = useState<any | null>(null);
  const [isVacancyPreviewReadOnly, setIsVacancyPreviewReadOnly] = useState(false);
  const [showBuetCandidateFormModal, setShowBuetCandidateFormModal] = useState(false);
  const [buetCandidateFormTab, setBuetCandidateFormTab] = useState<'perfil' | 'solicitud'>('perfil');
  const [buetCandidateFormData, setBuetCandidateFormData] = useState<any>({});
  const [buetSolicitudPreview, setBuetSolicitudPreview] = useState<any>(null);
  const [buetCandidateModalTitle, setBuetCandidateModalTitle] = useState<string>('');
  const [selectedBuetFormSourceItem, setSelectedBuetFormSourceItem] = useState<any | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [copiedCurp, setCopiedCurp] = useState<string | null>(null);
  const [selectedVacanteIds, setSelectedVacanteIds] = useState<number[]>([]);
  const [selectedCandidatoIds, setSelectedCandidatoIds] = useState<number[]>([]);
  const [selectedEmpresaIds, setSelectedEmpresaIds] = useState<number[]>([]);
  const [sendingLoteBuzon, setSendingLoteBuzon] = useState(false);

  // Perfil embebido de Candidato (sin modal)
  const [inlineCandidatoId, setInlineCandidatoId] = useState<number | null>(null);
  const [inlineCandidatoMeta, setInlineCandidatoMeta] = useState<any | null>(null);
  const [inlineCandidatoData, setInlineCandidatoData] = useState<any | null>(null);
  const [loadingInlineCandidato, setLoadingInlineCandidato] = useState(false);
  const [savingInlineCandidato, setSavingInlineCandidato] = useState(false);

  const handleOpenInlineCandidato = async (c: any) => {
    const seekerId = Number(c.cveSolicitante || c.id);
    if (!seekerId) return;
    setInlineCandidatoId(seekerId);
    setInlineCandidatoMeta(c);
    setInlineCandidatoData(null);
    setLoadingInlineCandidato(true);
    try {
      const profile = await api.getBuscadorProfileById(token, seekerId);
      setInlineCandidatoData({
        ...profile,
        id: profile?.id || seekerId,
        cveSolicitante: seekerId,
        origenBuet: Boolean(profile?.origenBuet ?? c.origenBuet)
      });
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo cargar el perfil del candidato.', 'error');
      setInlineCandidatoId(null);
    } finally {
      setLoadingInlineCandidato(false);
    }
  };

  const handleSaveInlineCandidato = async () => {
    if (!inlineCandidatoId || !inlineCandidatoData) return;
    setSavingInlineCandidato(true);
    try {
      await api.updateBuscador(token, inlineCandidatoId, inlineCandidatoData);
      Swal.fire({
        icon: 'success',
        title: 'Perfil actualizado',
        text: 'Los datos del candidato se guardaron correctamente.',
        timer: 1800,
        showConfirmButton: false
      });
      fetchResumen();
    } catch (err: any) {
      Swal.fire('Error al guardar', err?.message || 'No se pudieron guardar los cambios.', 'error');
    } finally {
      setSavingInlineCandidato(false);
    }
  };

  const fetchResumen = async () => {
    setLoading(true);
    try {
      const res = await api.getValidacionResumen(token);
      if (res) {
        setData(res);
      }
      if (activeTab === 'candidatos' && searchQuery.trim().length >= 2) {
        const buscados = await api.buscarCandidatosValidacion(token, searchQuery.trim());
        setRemoteCandidatos(Array.isArray(buscados) ? buscados : []);
      }
    } catch (err) {
      console.error('Error al cargar resumen de validación:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'candidatos' && inlineCandidatoId !== null) {
      setInlineCandidatoId(null);
      setInlineCandidatoData(null);
      setInlineCandidatoMeta(null);
    }
  }, [activeTab]);

  useEffect(() => {
    const term = searchQuery.trim();
    if (activeTab !== 'candidatos' || term.length < 2) {
      setRemoteCandidatos(null);
      setSearchingCandidatos(false);
      return;
    }

    let cancelled = false;
    setSearchingCandidatos(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.buscarCandidatosValidacion(token, term);
        if (!cancelled) {
          setRemoteCandidatos(Array.isArray(res) ? res : []);
        }
      } catch (err) {
        console.error('Error buscando candidatos en servidor:', err);
      } finally {
        if (!cancelled) {
          setSearchingCandidatos(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeTab, searchQuery, token]);

  const fetchEntrantesBuet = async () => {
    setLoadingEntrantes(true);
    try {
      const res = await api.getPendientesIncorporacion(token);
      if (Array.isArray(res)) {
        setEntrantesBuet(res);
      } else if (res && Array.isArray((res as any).value)) {
        setEntrantesBuet((res as any).value);
      } else {
        setEntrantesBuet([]);
      }
    } catch (err) {
      console.error('Error al cargar pendientes de incorporación:', err);
    } finally {
      setLoadingEntrantes(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'entrantes_buet' || tabParam === 'empresas' || tabParam === 'vacantes' || tabParam === 'candidatos') {
      setActiveTab(tabParam);
    }
    if (token) {
      fetchResumen();
      fetchEntrantesBuet();
    }
  }, [token]);

  const showToast = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  const toggleExpandJson = (key: string) => {
    setExpandedJsonItems(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleTestWebhookPing = async () => {
    setTestingPing(true);
    try {
      const res = await api.probarWebhookPing();
      setWebhookPingStatus(res);
      Swal.fire({
        title: 'Webhook BUET Activo',
        html: `<div class="text-left text-xs font-mono bg-slate-50 p-3 rounded border">
          <p class="text-emerald-700 font-bold mb-1">✓ Receptor de Notificaciones Online</p>
          <p><strong>Servicio:</strong> ${res.servicio || 'Operativo'}</p>
          <p><strong>Estado:</strong> ${res.estado || 'OK'}</p>
          <p><strong>Timestamp:</strong> ${res.timestamp || ''}</p>
        </div>`,
        icon: 'success',
        confirmButtonColor: '#13322e'
      });
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo comunicar con el webhook de SIVILAB.', 'error');
    } finally {
      setTestingPing(false);
    }
  };

  const handleIncorporarItem = async (item: any) => {
    const tipo = (item.tipoEntidad || '').toUpperCase();

    // Si es una Empresa, cargar al modal de empresas para que el personal verifique que los datos estén en las casillas correctas
    if (tipo === 'EMPRESA') {
      let parsed: any = {};
      try {
        parsed = typeof item.jsonData === 'string' ? JSON.parse(item.jsonData) : (item.jsonData || {});
      } catch {
        parsed = {};
      }
      const p = parsed.payload && typeof parsed.payload === 'object' ? parsed.payload : parsed;

      // Buscar si la empresa ya existe en SIVILAB por RFC para enlazar su ID
      const rfcTarget = (p.rfc || parsed.rfc || (item.referencia && item.referencia.length <= 13 ? item.referencia : '')).trim().toUpperCase();
      let existingEmpresa = data?.empresas?.find((e: any) => e.rfc && e.rfc.trim().toUpperCase() === rfcTarget);

      if (!existingEmpresa && rfcTarget) {
        try {
          const searchRes = await api.searchEmpresas(token, rfcTarget);
          if (Array.isArray(searchRes) && searchRes.length > 0) {
            existingEmpresa = searchRes.find((e: any) => e.rfc && e.rfc.trim().toUpperCase() === rfcTarget) || searchRes[0];
          }
        } catch { }
      }

      const empresaDataParaModal = {
        ...(existingEmpresa || {}),
        id: existingEmpresa?.id || existingEmpresa?.cveEmpresa,
        cveEmpresa: existingEmpresa?.cveEmpresa || existingEmpresa?.id,
        nombre: p.nombre || p.razon_social || p.razonSocial || existingEmpresa?.nombre || item.referencia || '',
        razonSocial: p.nombre || p.razon_social || p.razonSocial || existingEmpresa?.nombre || item.referencia || '',
        rfc: rfcTarget || existingEmpresa?.rfc || '',
        email: p.email_empresa || p.email || p.correo || existingEmpresa?.email || '',
        telefono: p.telefono_empresa || p.telefono || existingEmpresa?.telefono || '',
        codigoPostal: p.codigo_postal || p.codigoPostal || p.cp || existingEmpresa?.codigoPostal || '',
        direccion: p.direccion_fiscal || p.direccion || p.calle || p.domicilio || existingEmpresa?.direccion || '',
        numExterior: p.num_exterior || p.numExterior || p.numero_exterior || existingEmpresa?.numExterior || '',
        cveEstados: p.estado_id ?? p.cveEstados ?? existingEmpresa?.cveEstados ?? 7, // Chiapas
        cveMunicipios: p.municipio_id ?? p.cveMunicipios ?? existingEmpresa?.cveMunicipios ?? 14,
        cveLocalidad: p.cveLocalidad ?? existingEmpresa?.cveLocalidad ?? 1,
        cveActividad: p.actividad_economica_id ?? p.cveActividad ?? existingEmpresa?.cveActividad ?? 1,
        cveNoTrab: p.tamaño_empresa_id ?? p.cveNoTrab ?? existingEmpresa?.cveNoTrab ?? 2,
        psServicio: p.nombre_contacto_rh || p.contacto || existingEmpresa?.psServicio || '',
        puestoPSS: p.puesto_contacto_rh || existingEmpresa?.puestoPSS || '',
        entrevistador: p.nombre_contacto_rh || existingEmpresa?.entrevistador || '',
        puestoEntr: p.puesto_contacto_rh || existingEmpresa?.puestoEntr || '',
        horarioEntr: p.horario_entrevistas || p.horarioEntr || existingEmpresa?.horarioEntr || '',
        diaEntr: p.dias_entrevista || p.diaEntr || existingEmpresa?.diaEntr || '',
        folioSIISNE: item.idBue ? item.idBue.toString() : (p.id || existingEmpresa?.folioSIISNE || ''),
        noEmpresa: p.id || existingEmpresa?.noEmpresa || '',
        publicarBUE: true, // Dictaminar como Verificada para BUET
        _buzonItem: item,
        _idBuzon: item.id,
        _idBue: item.idBue
      };

      setSelectedEmpresaToEdit(empresaDataParaModal);
      setSelectedBuzonItem(item);
      setShowEmpresaModal(true);
      return;
    }

    // Para VACANTE (Módulo de Ofertas), SOLICITANTE/CANDIDATO (Perfil del Candidato) y POSTULACION (Indicativo de postulado a oferta)
    setSelectedEvaluacionItem(item);
    setShowEvaluacionModal(true);
  };

  const handleOpenBuzonInForm = async (item: any) => {
    const tipo = (item?.tipoEntidad || '').toUpperCase();
    setSelectedBuetFormSourceItem(item);
    if (tipo === 'VACANTE') {
      let extraEmpresas = data.empresas || [];
      try {
        const raw = typeof item?.jsonData === 'string' ? JSON.parse(item.jsonData) : (item?.jsonData || {});
        const p = raw?.payload && typeof raw.payload === 'object' ? raw.payload : raw;
        const empUuid = String(p?.empresa_id || '').trim().toLowerCase();
        if (empUuid && !extraEmpresas.some((e: any) => String(e?.noEmpresa || '').trim().toLowerCase() === empUuid)) {
          const foundApi = await api.searchEmpresas(token, empUuid);
          if (Array.isArray(foundApi) && foundApi.length > 0) {
            extraEmpresas = [...extraEmpresas, ...foundApi];
          }
        }
      } catch {
        // ignore fallback lookup error
      }
      const mapped = mapBuetVacanteToForm(item, extraEmpresas, entrantesBuet || []);
      setNewVacancyForm(mapped);
      setEditingVacancyId(null);
      setIsVacancyPreviewReadOnly(true);
      setShowNewVacancyModal(true);
      return;
    }
    if (tipo === 'SOLICITANTE' || tipo === 'CANDIDATO') {
      const { fullName, profileFormData, solicitudPreview } = mapBuetCandidatoToForms(item);
      setBuetCandidateModalTitle(fullName);
      setBuetCandidateFormData(profileFormData);
      setBuetSolicitudPreview(solicitudPreview);
      setBuetCandidateFormTab('perfil');
      setShowBuetCandidateFormModal(true);
    }
  };

  const handleGestionarCandidatoBuzon = async (item: any, parsedJson: any) => {
    setProcessingId(item.id);
    try {
      const payload = parsedJson?.payload && typeof parsedJson.payload === 'object' ? parsedJson.payload : parsedJson;
      const candUuid = (payload?.id || payload?.noCandidato || parsedJson?.entidadIdOrigen || '').toString().trim().toLowerCase();
      const candCurp = (payload?.curp || '').toString().trim().toUpperCase();
      const idBueStr = item.idBue ? String(item.idBue) : '';

      const match = (data.candidatos || []).find((c: any) =>
        (candUuid && c.noCandidato && String(c.noCandidato).toLowerCase() === candUuid) ||
        (candCurp && c.curp && String(c.curp).toUpperCase() === candCurp) ||
        (idBueStr && c.folioSiisne && String(c.folioSiisne) === idBueStr)
      );

      let buscadorId: number | null = match ? (match.id || match.cveSolicitante) : null;

      if (!buscadorId) {
        const query = candCurp || (payload?.rfc || '').toString().trim() || item.referencia || '';
        if (query.length >= 2) {
          const results = await api.searchBuscadores(token, query);
          if (Array.isArray(results) && results.length > 0) {
            const exact = results.find((r: any) =>
              (candCurp && r.curp && String(r.curp).toUpperCase() === candCurp) ||
              (candUuid && r.noCandidato && String(r.noCandidato).toLowerCase() === candUuid)
            ) || results[0];
            buscadorId = exact?.id || exact?.cveSolicitante || null;
          }
        }
      }

      if (buscadorId) {
        handleNavigateToManageBuscador(buscadorId);
        navigate('/consejero');
      } else {
        Swal.fire('No encontrado', 'No se localizó el expediente del candidato en SIVILAB.', 'warning');
      }
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo abrir el panel de gestión del candidato.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmarIncorporacionModal = async (
    item: any,
    estadoValidacion: string = 'APROBADA',
    motivoRechazo?: string
  ) => {
    setProcessingId(item.id);
    try {
      const res = await api.incorporarItemBuet(token, item.tipoEntidad, item.id, estadoValidacion, motivoRechazo);
      setShowEvaluacionModal(false);
      setSelectedEvaluacionItem(null);
      const vr = res?.validacionResponse;
      await Swal.fire({
        title: estadoValidacion === 'APROBADA' ? '¡Incorporación Exitosa!' : `Dictamen ${estadoValidacion} Enviado`,
        html: `<div class="text-left text-xs space-y-2">
          <p>${res?.mensaje || `El elemento "${item.referencia}" ha sido evaluado.`}</p>
          ${vr ? `<div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] space-y-0.5">
            <div><strong>correlationId:</strong> ${vr.correlationId}</div>
            <div><strong>estadoValidacion:</strong> ${vr.estadoValidacion}</div>
            ${vr.entidadIdSivilab ? `<div><strong>entidadIdSivilab:</strong> ${vr.entidadIdSivilab}</div>` : ''}
            ${vr.motivoRechazo ? `<div><strong>motivoRechazo:</strong> ${vr.motivoRechazo}</div>` : ''}
          </div>` : ''}
        </div>`,
        icon: 'success',
        confirmButtonColor: '#13322e'
      });
      fetchEntrantesBuet();
      fetchResumen();
    } catch (err: any) {
      Swal.fire('Error al incorporar', err?.message || 'Ocurrió un error al procesar la incorporación.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDescartarItem = async (item: any, motivoInicial?: string) => {
    const confirmRes = await Swal.fire({
      title: '¿Rechazar / Descartar este Registro?',
      text: `Se enviará el dictamen RECHAZADA al Microservicio BUET para "${item.referencia}".`,
      input: 'text',
      inputLabel: 'Motivo de rechazo (opcional)',
      inputValue: motivoInicial || '',
      inputPlaceholder: 'Ej. Datos incompletos o duplicados',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, Rechazar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b'
    });

    if (!confirmRes.isConfirmed) return;

    setProcessingId(item.id);
    try {
      const res = await api.descartarItemBuet(token, item.tipoEntidad, item.id, confirmRes.value || motivoInicial, 'RECHAZADA');
      const vr = res?.validacionResponse;
      showToast(
        vr
          ? `Registro "${item.referencia}" rechazado (${vr.estadoValidacion} · ${vr.correlationId}).`
          : `Registro "${item.referencia}" descartado del buzón.`
      );
      fetchEntrantesBuet();
    } catch (err: any) {
      Swal.fire('Error al descartar', err?.message || 'Ocurrió un error al descartar el elemento.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCopyCurp = (curp: string) => {
    if (!curp) return;
    navigator.clipboard.writeText(curp);
    setCopiedCurp(curp);
    showToast(`CURP "${curp}" copiada al portapapeles.`);
    setTimeout(() => setCopiedCurp(null), 2500);
  };

  // Certificación Empresa (BUET | BOLSA_INTERNA | REVOCAR)
  const handleToggleVerificarEmpresa = async (
    empresa: any,
    tipo?: 'BUET' | 'BOLSA_INTERNA' | 'REVOCAR'
  ) => {
    setOpenCertMenuKey(null);
    const targetTipo: 'BUET' | 'BOLSA_INTERNA' | 'REVOCAR' =
      tipo || (empresa.publicarBUE ? 'REVOCAR' : 'BUET');
    const nextPublicarBUE = targetTipo === 'BUET';
    const nextCertTipo = targetTipo === 'REVOCAR' ? null : targetTipo;
    const wasVerificada = Boolean(empresa.publicarBUE);

    setProcessingId(empresa.id);
    try {
      await api.verificarEmpresa(token, empresa.id, nextPublicarBUE, targetTipo);
      showToast(
        targetTipo === 'BUET'
          ? `Empresa "${empresa.nombre}" certificada en BUET.`
          : targetTipo === 'BOLSA_INTERNA'
            ? `Empresa "${empresa.nombre}" certificada en Bolsa Interna.`
            : `Certificación de "${empresa.nombre}" revocada.`
      );
      setData((prev: any) => ({
        ...prev,
        empresas: prev.empresas.map((e: any) =>
          e.id === empresa.id ? { ...e, publicarBUE: nextPublicarBUE, certificacionTipo: nextCertTipo } : e
        ),
        vacantes: prev.vacantes.map((v: any) =>
          v.cveEmpresa === empresa.id
            ? { ...v, empresaVerificada: nextPublicarBUE, empresaCertificacionTipo: nextCertTipo }
            : v
        ),
        metricas: {
          ...prev.metricas,
          empresasVerificadas:
            prev.metricas.empresasVerificadas + (nextPublicarBUE === wasVerificada ? 0 : nextPublicarBUE ? 1 : -1),
          empresasPendientes:
            prev.metricas.empresasPendientes + (nextPublicarBUE === wasVerificada ? 0 : nextPublicarBUE ? -1 : 1)
        }
      }));
    } catch (err: any) {
      alert(err.message || 'Error al actualizar certificación de la empresa.');
    } finally {
      setProcessingId(null);
    }
  };

  // Enviar entidad (empresa o vacante) directamente al Microservicio BUET (outbox/events)
  const enviarEntidadMicroservicio = async (
    id: number,
    entidadLabel: string,
    callApi: () => Promise<any>
  ) => {
    setProcessingId(id);
    try {
      const res = await callApi();
      if (res.exitoso) {
        Swal.fire({
          icon: 'success',
          title: '¡Entregado a Microservicio BUET!',
          html: `<div class="text-left text-xs space-y-2">
            <p class="font-bold text-slate-800">${res.mensaje}</p>
            <div class="p-2.5 bg-slate-100 rounded-lg font-mono text-[11px] text-slate-700">
              <p><strong>Estatus:</strong> HTTP ${res.statusCode} Created</p>
              <p><strong>Evento ID:</strong> ${res.remoteId || 'Asignado'}</p>
              <p><strong>Correlation ID:</strong> ${res.correlationId || '—'}</p>
            </div>
            <p class="text-slate-500 text-[11px]">El Microservicio BUET (<code class="text-indigo-600 font-bold">api.interop.seyt.gob.mx/outbox/events</code>) ha recibido ${entidadLabel} y la despachará hacia BUET.</p>
          </div>`,
          confirmButtonColor: '#009887'
        });
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Aviso del Microservicio',
          text: res.mensaje || 'No fue posible completar la entrega al microservicio.',
          confirmButtonColor: '#009887'
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error de Envío',
        text: err.message || 'Error al conectar con el microservicio BUET.',
        confirmButtonColor: '#009887'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleEnviarEmpresaMicroservicio = (empresa: any) =>
    enviarEntidadMicroservicio(empresa.id, 'la empresa', () =>
      api.enviarEmpresaAlMicroservicio(token, empresa.id)
    );

  const handleEnviarVacanteMicroservicio = (vacante: any) =>
    enviarEntidadMicroservicio(vacante.id, 'la oferta laboral', () =>
      api.enviarVacanteAlMicroservicio(token, vacante.id)
    );

  const handleEnviarCandidatoMicroservicio = (candidato: any) =>
    enviarEntidadMicroservicio(candidato.id, 'el candidato', () =>
      api.enviarCandidatoAlMicroservicio(token, candidato.id)
    );

  // Cambiar estatus de oferta
  const handleUpdateOfertaStatus = async (vacante: any, newStatus: number) => {
    setOpenCertMenuKey(null);
    setProcessingId(vacante.id);
    try {
      const willPublish = newStatus === 8;
      await api.updateOfertaEstatus(token, vacante.id, newStatus, willPublish);
      const label =
        newStatus === 8
          ? 'BUET (Sello Oficial · Estatus 8)'
          : newStatus === 7
            ? 'Solo Colocación SNE (Estatus 7)'
            : newStatus === 9
              ? 'Bolsa Interna SIVILAB (Estatus 9)'
              : 'Certificación Revocada · Vigente (Estatus 1)';
      showToast(`Oferta "${vacante.puestoOfrecido}" actualizada a: ${label}`);
      
      setData((prev: any) => ({
        ...prev,
        vacantes: prev.vacantes.map((v: any) => v.id === vacante.id ? { 
          ...v, 
          estatus: newStatus, 
          publicarBUE: willPublish 
        } : v)
      }));
      fetchResumen();
    } catch (err: any) {
      let msg = err?.message || 'Error al actualizar estatus de la oferta.';
      const jsonMatch = msg.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed?.error) msg = parsed.error;
          else if (parsed?.message) msg = parsed.message;
        } catch {}
      }
      Swal.fire({
        icon: 'warning',
        title: 'Acción no permitida',
        text: msg,
        confirmButtonColor: '#13322e',
        confirmButtonText: 'Entendido'
      });
    } finally {
      setProcessingId(null);
    }
  };

  // Agregar observaciones acumulativas (con autor y fecha) de por qué no se otorgó el sello BUET
  const handleObservacionesSinSello = async (vacante: any) => {
    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const historialLineas = (vacante.observaciones || '')
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter(Boolean);

    const historialHtml = historialLineas.length > 0
      ? `<div class="mt-2 max-h-48 overflow-y-auto space-y-2 border border-slate-200 rounded-lg p-2.5 bg-slate-50">
          ${historialLineas.map((linea: string) => {
            const match = linea.match(/^\[(.+?)\s*-\s*(.+?)\]\s*(.*)$/);
            if (match) {
              return `<div class="bg-white border border-slate-200 rounded-md p-2 text-left">
                <div class="flex items-center justify-between gap-2 text-[10px] text-slate-500 font-semibold mb-0.5">
                  <span class="text-[#13322e] font-bold">👤 ${escapeHtml(match[2])}</span>
                  <span class="font-mono">${escapeHtml(match[1])}</span>
                </div>
                <p class="text-xs text-slate-800 whitespace-pre-wrap">${escapeHtml(match[3])}</p>
              </div>`;
            }
            return `<div class="bg-white border border-slate-200 rounded-md p-2 text-left text-xs text-slate-800 whitespace-pre-wrap">${escapeHtml(linea)}</div>`;
          }).join('')}
        </div>`
      : `<div class="mt-2 p-2.5 rounded-lg border border-dashed border-slate-200 bg-slate-50 text-[11px] text-slate-400 italic">
          Sin observaciones registradas aún.
        </div>`;

    const res = await Swal.fire({
      title: 'Historial de Observaciones (Sin Sello)',
      html: `<div class="text-left text-xs text-slate-600 mb-2">
        <p><strong>Oferta:</strong> ${escapeHtml(vacante.puestoOfrecido || '—')} (Folio: ${escapeHtml(String(vacante.folioSIISNE || vacante.noVacante || ''))})</p>
        <p class="mt-2 font-bold text-slate-700 uppercase text-[10px] tracking-wider">Historial acumulado (${historialLineas.length})</p>
        ${historialHtml}
        <p class="mt-3 font-bold text-slate-700 uppercase text-[10px] tracking-wider">Agregar nueva observación</p>
      </div>`,
      input: 'textarea',
      inputValue: '',
      inputPlaceholder: 'Ej. Salario menor al mínimo vigente, falta confirmar teléfono de contacto o actividades incompletas...',
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return 'Escribe una observación para agregarla al historial.';
        }
        return null;
      },
      showCancelButton: true,
      confirmButtonText: 'Agregar Observación',
      cancelButtonText: 'Cerrar',
      confirmButtonColor: '#13322e',
      cancelButtonColor: '#64748b'
    });

    if (!res.isConfirmed) return;

    setProcessingId(vacante.id);
    try {
      const obsText = (res.value || '').trim();
      const usuarioActual =
        userInfo?.nombreCompleto ||
        userInfo?.nombre ||
        userInfo?.username ||
        userInfo?.email ||
        '';
      const resp = await api.guardarObservacionesOferta(token, vacante.id, obsText, usuarioActual);
      const acumuladas = resp?.observaciones ?? obsText;
      setData((prev: any) => ({
        ...prev,
        vacantes: prev.vacantes.map((v: any) =>
          v.id === vacante.id ? { ...v, observaciones: acumuladas } : v
        )
      }));
      showToast('Observación agregada al historial de seguimiento.');
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo guardar la observación.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  // Toggle verificación Candidato
  const handleToggleVerificarCandidato = async (candidato: any) => {
    const nextStatus = !candidato.publicarBUE;
    setProcessingId(candidato.id);
    try {
      await api.verificarCandidato(token, candidato.id, nextStatus);
      showToast(nextStatus ? `Candidato "${candidato.nombreCompleto}" validado para BUET.` : `Validación de candidato revocada.`);
      
      setData((prev: any) => ({
        ...prev,
        candidatos: prev.candidatos.map((c: any) => c.id === candidato.id ? { ...c, publicarBUE: nextStatus } : c),
        metricas: {
          ...prev.metricas,
          candidatosVerificados: prev.metricas.candidatosVerificados + (nextStatus ? 1 : -1),
          candidatosPendientes: prev.metricas.candidatosPendientes + (nextStatus ? -1 : 1)
        }
      }));
    } catch (err: any) {
      alert(err.message || 'Error al actualizar verificación del candidato.');
    } finally {
      setProcessingId(null);
    }
  };

  // Abrir modal de edición de vacante trayendo TODOS los datos completos desde la BD
  const handleOpenEditVacante = async (vacanteSummary: any) => {
    const vacanteId = vacanteSummary.id || vacanteSummary.cveVacante;
    setProcessingId(vacanteId);
    try {
      // 1. Obtener la vacante completa desde la API
      const fullVacante = await api.getVacanteById(token, vacanteId);
      // 2. Mapear al formulario con auto-clasificación inteligente
      const parsed = parseVacancyToForm(fullVacante || vacanteSummary);
      setNewVacancyForm(parsed);
      setEditingVacancyId(vacanteId);
      setIsVacancyPreviewReadOnly(false);
      setShowNewVacancyModal(true);
    } catch (err) {
      console.warn('Fallback al resumen de vacante:', err);
      const parsed = parseVacancyToForm(vacanteSummary);
      setNewVacancyForm(parsed);
      setEditingVacancyId(vacanteId);
      setIsVacancyPreviewReadOnly(false);
      setShowNewVacancyModal(true);
    } finally {
      setProcessingId(null);
    }
  };

  // =========================================================================
  // CRITERIOS DE AUDITORÍA Y VALIDACIÓN DEFINIDOS POR EL USUARIO
  // =========================================================================

  // 1. EMPRESAS:
  const validateEmpresa = (e: any) => {
    const hasFolioSilap = Boolean((e.folioSIISNE && e.folioSIISNE.trim().length > 0) || (e.id && e.id > 0));
    const rfcClean = (e.rfc || '').trim().toUpperCase();
    const isRfcValido = Boolean(rfcClean && /^[A-Z&Ñ]{3,4}\d{6}[A-V1-9][A-Z1-9][0-9A]$/i.test(rfcClean));
    
    const hasNombre = Boolean(e.nombre && e.nombre.trim().length >= 3);
    const cleanPhone = (e.telefono || '').replace(/\D/g, '');
    const hasTelefono = cleanPhone.length === 10;
    const hasEmail = Boolean(e.email && /\S+@\S+\.\S+/.test(e.email.trim()));
    const hasDomicilio = Boolean((e.direccion && e.direccion.trim().length > 3) && (e.codigoPostal && e.codigoPostal.length === 5));
    const hasContacto = Boolean((e.entrevistador && e.entrevistador.trim().length > 2) || (e.psServicio && e.psServicio.trim().length > 2));
    const isCamposCompletos = hasNombre && hasTelefono && hasEmail && hasDomicilio && hasContacto;

    const puntosCubiertos = (hasFolioSilap ? 1 : 0) + (isRfcValido ? 1 : 0) + (isCamposCompletos ? 1 : 0);
    const cumpleTodos = puntosCubiertos === 3;

    return {
      hasFolioSilap,
      isRfcValido,
      isCamposCompletos,
      detalles: {
        hasNombre,
        hasTelefono,
        hasEmail,
        hasDomicilio,
        hasContacto
      },
      puntosCubiertos,
      totalPuntos: 3,
      cumpleTodos
    };
  };

  // 2. OFERTAS:
  const validateOferta = (v: any) => {
    const hasFolioSilap = Boolean((v.folioSIISNE && v.folioSIISNE.trim().length > 0) || (v.noVacante && v.noVacante.trim().length > 0));
    const salarioNum = Number(v.salario || 0);
    const isSalarioMayorMinimo = salarioNum >= salarioMinimoMensual;
    const hasPrestacionesLey = Boolean(v.prestacionesLey);

    const hasPuesto = Boolean(v.puestoOfrecido && v.puestoOfrecido.trim().length >= 3);
    const hasPlazas = Boolean(v.noPlazas && v.noPlazas >= 1);
    const hasEscolaridad = Boolean(v.cveEscolaridadMin && Number(v.cveEscolaridadMin) > 0);
    const hasEmpresa = Boolean(v.empresaNombre && v.empresaNombre.trim().length > 0);
    const hasClasificacion = Boolean((v.idClasificacionOcupacion && v.idClasificacionOcupacion > 0) || (v.cveOcupacion && v.cveOcupacion > 0) || (v.puestoOfrecido && v.puestoOfrecido.length > 2));
    const hasDetalleActividades = Boolean(
      (v.actividades && v.actividades.trim().length > 3) || 
      (v.habilidades && v.habilidades.trim().length > 3) ||
      (v.diasLaboralesTipo && v.diasLaboralesTipo.trim().length > 0)
    );
    const isCamposCompletos = hasPuesto && hasPlazas && hasEscolaridad && hasEmpresa && hasClasificacion && hasDetalleActividades;

    const puntosCubiertos = (hasFolioSilap ? 1 : 0) + 
                            (isSalarioMayorMinimo ? 1 : 0) + 
                            (hasPrestacionesLey ? 1 : 0) + 
                            (isCamposCompletos ? 1 : 0);
    const cumpleTodos = puntosCubiertos === 4;

    return {
      hasFolioSilap,
      isSalarioMayorMinimo,
      hasPrestacionesLey,
      isCamposCompletos,
      salarioNum,
      detalles: {
        hasPuesto,
        hasPlazas,
        hasEscolaridad,
        hasEmpresa,
        hasClasificacion,
        hasDetalleActividades
      },
      puntosCubiertos,
      totalPuntos: 4,
      cumpleTodos
    };
  };

  // 3. CANDIDATOS:
  const validateCandidato = (c: any) => {
    const hasFolioSilap = Boolean((c.folioSILAP && c.folioSILAP.trim().length > 0) || (c.id && c.id > 0));
    const cleanPhone = (c.telefono || '').replace(/\D/g, '');
    const isTelefonoValido = cleanPhone.length === 10;
    const isEmailValido = Boolean(c.email && /\S+@\S+\.\S+/.test(c.email.trim()));
    
    const curpClean = (c.curp || '').trim().toUpperCase();
    const isCurpValido = Boolean(curpClean && /^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/i.test(curpClean));
    const hasNombreCompleto = Boolean(c.nombre && c.nombre.trim().length > 1 && c.paterno && c.paterno.trim().length > 1);
    const hasEscolaridad = Boolean(c.cveEscolaridad && Number(c.cveEscolaridad) > 0);
    const isPerfilCompleto = isCurpValido && hasNombreCompleto && hasEscolaridad;

    const puntosCubiertos = (hasFolioSilap ? 1 : 0) + 
                            (isTelefonoValido ? 1 : 0) + 
                            (isEmailValido ? 1 : 0) + 
                            (isPerfilCompleto ? 1 : 0);
    const cumpleTodos = puntosCubiertos === 4;

    return {
      hasFolioSilap,
      isTelefonoValido,
      isEmailValido,
      isPerfilCompleto,
      cleanPhone,
      detalles: {
        isCurpValido,
        hasNombreCompleto,
        hasEscolaridad
      },
      puntosCubiertos,
      totalPuntos: 4,
      cumpleTodos
    };
  };

  // Helper de nombre de escolaridad
  const getEscolaridadLabel = (cve: number | null | undefined) => {
    switch (Number(cve)) {
      case 1: return 'SABER LEER Y ESCRIBIR';
      case 2: return 'PRIMARIA';
      case 3: return 'SECUNDARIA';
      case 4: return 'CARRERA TÉCNICA / COMERCIAL';
      case 5: return 'BACHILLERATO / PREPARATORIA';
      case 6: return 'TÉCNICO SUPERIOR UNIVERSITARIO';
      case 7: return 'LICENCIATURA / INGENIERÍA';
      case 8: return 'MAESTRÍA';
      case 9: return 'DOCTORADO';
      default: return 'MEDIA SUPERIOR / PROFESIONAL';
    }
  };

  // Filtros de listas
  const filteredEmpresas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (data.empresas || []).filter((e: any) => {
      const matchesSearch = !q || 
        (e.nombre && e.nombre.toLowerCase().includes(q)) || 
        (e.rfc && e.rfc.toLowerCase().includes(q)) ||
        (e.folioSIISNE && e.folioSIISNE.toLowerCase().includes(q));
      const matchesFilter = filtroVerificacion === 'TODOS' 
        ? true 
        : filtroVerificacion === 'VERIFICADOS' 
          ? Boolean(e.publicarBUE) 
          : !e.publicarBUE;
      return matchesSearch && matchesFilter;
    });
  }, [data.empresas, searchQuery, filtroVerificacion]);

  const filteredVacantes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (data.vacantes || []).filter((v: any) => {
      const matchesSearch = !q || 
        (v.puestoOfrecido && v.puestoOfrecido.toLowerCase().includes(q)) || 
        (v.noVacante && v.noVacante.toLowerCase().includes(q)) ||
        (String(v.id || v.cveVacante || '').includes(q.replace(/^#/, ''))) ||
        (v.folioSIISNE && v.folioSIISNE.toLowerCase().includes(q)) ||
        (v.empresaNombre && v.empresaNombre.toLowerCase().includes(q));
      const isVerificada = v.estatus === 8 || Boolean(v.publicarBUE);
      const matchesFilter = filtroVerificacion === 'TODOS' 
        ? true 
        : filtroVerificacion === 'VERIFICADOS' 
          ? isVerificada 
          : !isVerificada;
      return matchesSearch && matchesFilter;
    });
  }, [data.vacantes, searchQuery, filtroVerificacion]);

  const filteredCandidatos = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const source = remoteCandidatos !== null ? remoteCandidatos : (data.candidatos || []);
    return source.filter((c: any) => {
      const matchesSearch = !q ||
        (c.cveSolicitante != null && String(c.cveSolicitante).toLowerCase().includes(q)) ||
        (c.nombreCompleto && c.nombreCompleto.toLowerCase().includes(q)) ||
        (c.curp && c.curp.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.telefono && c.telefono.includes(q)) ||
        (c.folioSILAP && c.folioSILAP.toLowerCase().includes(q)) ||
        (c.noCandidato && c.noCandidato.toLowerCase().includes(q));
      const matchesFilter = filtroVerificacion === 'TODOS'
        ? true
        : filtroVerificacion === 'VERIFICADOS'
          ? Boolean(c.publicarBUE)
          : !c.publicarBUE;
      return matchesSearch && matchesFilter;
    });
  }, [data.candidatos, remoteCandidatos, searchQuery, filtroVerificacion]);

  const currentTabIds = useMemo(() => {
    if (activeTab === 'vacantes') return filteredVacantes.map((v: any) => Number(v.id)).filter((id: number) => !Number.isNaN(id));
    if (activeTab === 'candidatos') return filteredCandidatos.map((c: any) => Number(c.id)).filter((id: number) => !Number.isNaN(id));
    if (activeTab === 'empresas') return filteredEmpresas.map((e: any) => Number(e.id)).filter((id: number) => !Number.isNaN(id));
    return [] as number[];
  }, [activeTab, filteredVacantes, filteredCandidatos, filteredEmpresas]);

  const currentSelectedIds =
    activeTab === 'vacantes'
      ? selectedVacanteIds
      : activeTab === 'candidatos'
        ? selectedCandidatoIds
        : activeTab === 'empresas'
          ? selectedEmpresaIds
          : [];

  const setCurrentSelectedIds = (ids: number[]) => {
    if (activeTab === 'vacantes') setSelectedVacanteIds(ids);
    else if (activeTab === 'candidatos') setSelectedCandidatoIds(ids);
    else if (activeTab === 'empresas') setSelectedEmpresaIds(ids);
  };

  const allCurrentSelected =
    currentTabIds.length > 0 && currentTabIds.every((id: number) => currentSelectedIds.includes(id));

  const handleToggleSelectAllTab = () => {
    if (allCurrentSelected) {
      setCurrentSelectedIds([]);
    } else {
      setCurrentSelectedIds(currentTabIds);
    }
  };

  const handleEnviarSeleccionadosAlBuzon = async () => {
    const idsToSend = currentSelectedIds.length > 0 ? currentSelectedIds : currentTabIds;
    if (idsToSend.length === 0) {
      showToast('No hay registros visibles para mandar al Buzón SIVILAB.');
      return;
    }

    const tipo: 'EMPRESA' | 'VACANTE' | 'CANDIDATO' =
      activeTab === 'empresas' ? 'EMPRESA' : activeTab === 'vacantes' ? 'VACANTE' : 'CANDIDATO';
    const labelEntidad =
      activeTab === 'empresas' ? 'empresas' : activeTab === 'vacantes' ? 'ofertas laborales' : 'candidatos';

    const confirm = await Swal.fire({
      title: `¿Mandar ${idsToSend.length} ${labelEntidad} al Buzón SIVILAB?`,
      text: `Se validarán para BUET y se enviarán al Buzón SIVILAB para su despacho al Microservicio BUET.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#13322e',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, mandar al Buzón',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    setSendingLoteBuzon(true);
    try {
      const res = await api.enviarLoteAlBuzonSivilab(token, tipo, idsToSend);
      setCurrentSelectedIds([]);
      await fetchResumen();
      const result = await Swal.fire({
        icon: 'success',
        title: 'Enviado al Buzón SIVILAB',
        text: res.message || `${res.procesados} ${labelEntidad} enviados al Buzón SIVILAB.`,
        showCancelButton: true,
        confirmButtonColor: '#13322e',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ir al Buzón SIVILAB',
        cancelButtonText: 'Seguir aquí'
      });
      if (result.isConfirmed) {
        navigate('/buzonbuet');
      }
    } catch (err: any) {
      Swal.fire('Error', err.message || 'No se pudo enviar el lote al Buzón SIVILAB.', 'error');
    } finally {
      setSendingLoteBuzon(false);
    }
  };

  const pendientesBuzonCount = useMemo(() => {
    return (entrantesBuet || []).filter((item: any) => {
      const est = (item.estatus || 'PENDIENTE').toUpperCase();
      return est === 'PENDIENTE' || est === 'ENTRANTE_BUET';
    }).length;
  }, [entrantesBuet]);

  const filteredEntrantes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (entrantesBuet || []).filter((item: any) => {
      const matchesTipo = filtroTipoEntrante === 'TODOS' || item.tipoEntidad === filtroTipoEntrante;
      const est = (item.estatus || 'PENDIENTE').toUpperCase();
      const matchesEstatus =
        filtroEstatusEntrante === 'TODOS'
          ? true
          : filtroEstatusEntrante === 'PENDIENTE'
            ? est === 'PENDIENTE' || est === 'ENTRANTE_BUET'
            : filtroEstatusEntrante === 'INCORPORADO'
              ? est.includes('INCORPORADO') || est.includes('APROBAD')
              : est.includes('DESCARTAD') || est.includes('RECHAZAD') || est.includes('VETAD');
      const matchesSearch = !q || 
        (item.referencia && item.referencia.toLowerCase().includes(q)) || 
        (item.tipoEntidad && item.tipoEntidad.toLowerCase().includes(q)) ||
        (item.idBue && item.idBue.toString().includes(q)) ||
        (item.jsonData && item.jsonData.toLowerCase().includes(q));
      return matchesTipo && matchesEstatus && matchesSearch;
    });
  }, [entrantesBuet, filtroTipoEntrante, filtroEstatusEntrante, searchQuery]);

  // Agrupación de TODAS las Empresas mostrando solo sus ofertas vigentes
  const empresasConVacantes = useMemo(() => {
    const map = new Map<number, { empresa: any; vacantes: any[] }>();
    const q = searchQuery.toLowerCase().trim();

    // 1. Incluir todas las empresas registradas (filtradas por búsqueda/verificación si aplica)
    (data.empresas || []).forEach((e: any) => {
      const matchesSearch =
        !q ||
        (e.nombre || '').toLowerCase().includes(q) ||
        (e.rfc || '').toLowerCase().includes(q) ||
        (e.folioSIISNE || '').toLowerCase().includes(q);
      if (matchesSearch) {
        map.set(e.id, { empresa: e, vacantes: [] });
      }
    });

    // 2. Asociar solo las ofertas vigentes filtradas a su empresa
    filteredVacantes.forEach((v: any) => {
      const empId = v.cveEmpresa || 0;
      if (!map.has(empId)) {
        const empOriginal = data.empresas.find((e: any) => e.id === empId);
        const empData = empOriginal || {
          id: empId,
          nombre: v.empresaNombre || 'Empresa No Registrada',
          rfc: v.empresaRfc || '—',
          folioSIISNE: v.empresaFolioSIISNE || '',
          publicarBUE: v.empresaVerificada,
          direccion: '',
          telefono: '',
          email: ''
        };
        map.set(empId, { empresa: empData, vacantes: [] });
      }
      map.get(empId)!.vacantes.push(v);
    });

    return Array.from(map.values()).sort((a, b) => b.vacantes.length - a.vacantes.length);
  }, [filteredVacantes, data.empresas, searchQuery]);

  const toggleEmpresaExpand = (empresaId: number) => {
    setExpandedEmpresas(prev => ({
      ...prev,
      [empresaId]: prev[empresaId] === undefined ? false : !prev[empresaId]
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 text-left font-sans pb-16">
      {/* 1. Header Institucional */}
      <div className="bg-gradient-to-r from-[#0e2923] via-[#13322e] to-[#1a443e] rounded-xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden border border-[#bc955c]/40">
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#98733d] via-[#e2c99f] to-[#98733d]" />
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-[#bc955c]/10 to-transparent pointer-events-none" />
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest bg-[#bc955c] text-[#0f241f] flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                Certificación Institucional BUET
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-white/10 text-[#e8d5b2] border border-[#bc955c]/30">
                SIVILAB · SNE Chiapas
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5 border-none pb-0 mb-0">
              <ShieldCheck className="w-7 h-7 text-[#e2c99f]" />
              Módulo de Validación Institucional
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Auditoría y certificación con puntos clave de calidad. Para que las empresas, sus ofertas y los candidatos cuenten con el <strong>Sello Oficial de Verificación</strong> y puedan sincronizarse con la <strong>Bolsa Única de Empleo (BUET)</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowApiDocModal(true)}
              className="bg-[#bc955c] hover:bg-[#d4ac6e] text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md hover:shadow-lg"
              title="Especificación técnica de endpoints y tokens para el microservicio de BUET"
            >
              <Share2 className="w-4 h-4 text-slate-900" />
              <span>API Webhook BUET</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetchResumen();
                fetchEntrantesBuet();
              }}
              disabled={loading || loadingEntrantes}
              className="bg-white/15 hover:bg-white/25 text-white border border-white/30 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading || loadingEntrantes ? 'animate-spin' : ''}`} />
              <span>Actualizar Auditoría</span>
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {actionSuccessMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* 2. Tarjetas Métricas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Empresas */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#13322e]" />
              Empresas Verificadas
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {data.metricas.porcentajeEmpresasVerificadas}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-slate-900">{data.metricas.empresasVerificadas}</p>
            <p className="text-xs text-slate-500 font-medium">de {data.metricas.totalEmpresas} registradas</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-[#13322e] h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.porcentajeEmpresasVerificadas}%` }} 
            />
          </div>
          <p className="text-[10px] text-amber-700 font-semibold flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            {data.metricas.empresasPendientes} empresas pendientes de sello BUET
          </p>
        </div>

        {/* Ofertas Verificadas */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              Ofertas con Sello Oficial
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
              {data.metricas.porcentajeVacantesVerificadas}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-slate-900">{data.metricas.vacantesVerificadas}</p>
            <p className="text-xs text-slate-500 font-medium">de {data.metricas.totalVacantes} ofertas</p>
          </div>
          <div className="flex items-center justify-between bg-amber-50/80 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
              No. Plazas enviadas a BUET
            </span>
            <span className="text-xs font-black font-mono text-amber-950">
              {data.metricas.plazasVerificadas ??
                (data.vacantes || [])
                  .filter((v: any) => v.estatus === 8 || v.publicarBUE)
                  .reduce((acc: number, v: any) => acc + (Number(v.noPlazas) > 0 ? Number(v.noPlazas) : 1), 0)}{' '}
              <span className="font-semibold text-amber-800/80 text-[10px]">
                de{' '}
                {data.metricas.totalPlazas ??
                  (data.vacantes || []).reduce(
                    (acc: number, v: any) => acc + (Number(v.noPlazas) > 0 ? Number(v.noPlazas) : 1),
                    0
                  )}
              </span>
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-amber-500 h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.porcentajeVacantesVerificadas}%` }} 
            />
          </div>
          <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-600" />
            Estatus 8: Verificadas y con difusión federal
          </p>
        </div>

        {/* Solo Colocación / Bolsa Interna */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              Colocación / Interna
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
              Est. 7 · 9
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-3xl font-black text-indigo-900">
                {(data.metricas.vacantesSoloColocacion || 0) + (data.metricas.vacantesBolsaInterna || 0)}
              </p>
              <p className="text-[10px] text-slate-500 font-medium">ofertas internas</p>
            </div>
            <div className="text-right space-y-0.5">
              <div className="text-[10px] font-bold text-indigo-700">
                Solo Colocación (7): <span className="font-mono font-black">{data.metricas.vacantesSoloColocacion || 0}</span>
              </div>
              <div className="text-[10px] font-bold text-[#235b4e]">
                Bolsa Interna (9): <span className="font-mono font-black">{data.metricas.vacantesBolsaInterna || 0}</span>
              </div>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-600 h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.totalVacantes > 0 ? (((data.metricas.vacantesSoloColocacion || 0) + (data.metricas.vacantesBolsaInterna || 0)) * 100 / data.metricas.totalVacantes) : 0}%` }} 
            />
          </div>
          <p className="text-[10px] text-indigo-700 font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-indigo-600" />
            Certificación SNE e Interna
          </p>
        </div>

        {/* Candidatos */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
              Candidatos BUET
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {data.metricas.porcentajeCandidatosVerificados}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-slate-900">{data.metricas.candidatosVerificados}</p>
            <p className="text-xs text-slate-500 font-medium">de {data.metricas.totalCandidatos} buscadores</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-600 h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.porcentajeCandidatosVerificados}%` }} 
            />
          </div>
          <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#bc955c]" />
            Folio SILAP, contacto y perfil completo
          </p>
        </div>

        {/* 5. Buzón Entrante BUET */}
        <div 
          onClick={() => setActiveTab('entrantes_buet')}
          className="bg-white p-5 rounded-xl border border-[#bc955c]/50 border-l-4 border-l-[#bc955c] shadow-xs space-y-3 relative overflow-hidden cursor-pointer hover:border-[#13322e]/40 hover:shadow-sm transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#13322e] flex items-center gap-1.5">
              <Inbox className="w-4 h-4 text-[#98733d] transition-transform" />
              Buzón Entrante BUET
            </span>
            <span className="text-xs font-bold font-mono tabular-nums px-2 py-0.5 rounded-md bg-[#13322e] text-[#e8cf9b]">
              {pendientesBuzonCount}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-extrabold tabular-nums text-[#13322e]">{pendientesBuzonCount}</p>
            <p className="text-xs text-slate-500 font-medium">por incorporar</p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-[#bc955c] h-full transition-all duration-500 rounded-full" 
              style={{ width: `${Math.min(100, pendientesBuzonCount * 20)}%` }} 
            />
          </div>
          <p className="text-[10.5px] text-slate-600 font-semibold flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Share2 className="w-3 h-3 text-[#98733d]" />
              Eventos vía Webhook
            </span>
            <span className="text-[10px] font-bold text-[#13322e] group-hover:underline">Ver pendientes →</span>
          </p>
        </div>
      </div>

      {/* 3. Panel de Guía de Criterios Clave */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 text-xs text-slate-700">
        <div className="flex items-center gap-2 mb-3">
          <FileCheck2 className="w-4 h-4 text-[#13322e]" />
          <h3 className="font-black uppercase tracking-wider text-slate-900 text-[11px]">
            Directrices Oficiales de Validación para Certificación BUET
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
            <div className="font-extrabold text-[#13322e] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#bc955c]" />
              <span>Puntos Clave para Empresas:</span>
            </div>
            <ul className="space-y-1 text-[11px] text-slate-600 pl-1">
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">1.</span> <span>Folio SILAP registrado.</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">2.</span> <span>RFC Válido (SAT).</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">3.</span> <span>Todos los campos completos con datos válidos (Contacto, Domicilio, Teléfono, Correo).</span></li>
            </ul>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
            <div className="font-extrabold text-[#13322e] flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-amber-500" />
              <span>Puntos Clave para Ofertas:</span>
            </div>
            <ul className="space-y-1 text-[11px] text-slate-600 pl-1">
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">1.</span> <span>Folio SILAP / SIISNE activo.</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">2.</span> <span>Salario mayor al mínimo legal en México (${salarioMinimoMensual.toLocaleString()} MXN).</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">3.</span> <span>Prestaciones de Ley otorgadas.</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">4.</span> <span>Campos completos con datos válidos (Plazas, Escolaridad, Clasificación y Actividades).</span></li>
            </ul>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
            <div className="font-extrabold text-[#13322e] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>Puntos Clave para Candidatos:</span>
            </div>
            <ul className="space-y-1 text-[11px] text-slate-600 pl-1">
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">1.</span> <span>Folio SILAP registrado.</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">2.</span> <span>Teléfono local o móvil válido (10 dígitos).</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">3.</span> <span>Correo electrónico válido.</span></li>
              <li className="flex items-start gap-1.5"><span className="font-bold text-[#13322e]">4.</span> <span>Perfil completo con datos válidos (CURP verificada, Escolaridad).</span></li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4. Controles y Pestañas de Navegación */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
          {/* Pestañas Principales */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('vacantes')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeTab === 'vacantes'
                  ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white shadow-sm font-black'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Briefcase className="w-4 h-4 text-[#f5d085]" />
              <span>1. Validación de Ofertas ({filteredVacantes.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('candidatos')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeTab === 'candidatos'
                  ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white shadow-sm font-black'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 text-[#f5d085]" />
              <span>2. Candidatos ({filteredCandidatos.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('empresas')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeTab === 'empresas'
                  ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white shadow-sm font-black'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-[#f5d085]" />
              <span>3. Empresas ({filteredEmpresas.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('entrantes_buet')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer relative border ${
                activeTab === 'entrantes_buet'
                  ? 'bg-[#13322e] text-white border-[#bc955c]/60 shadow-sm font-bold'
                  : 'bg-[#faf8f4] text-[#13322e] hover:bg-[#f2ede2] border-[#bc955c]/40'
              }`}
            >
              <Inbox className={`w-4 h-4 ${activeTab === 'entrantes_buet' ? 'text-[#e2c99f]' : 'text-[#98733d]'}`} />
              <span>4. Buzón SIVILAB ({pendientesBuzonCount})</span>
              {pendientesBuzonCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums bg-[#bc955c] text-[#0f241f] ml-1">
                  {pendientesBuzonCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {activeTab === 'vacantes' && (
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setOfertasViewMode('tarjetas_empresa')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    ofertasViewMode === 'tarjetas_empresa'
                      ? 'bg-white text-[#13322e] shadow-xs font-black'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Ver ofertas agrupadas bajo la tarjeta institucional de su empresa"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Tarjetas de Empresa</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOfertasViewMode('tabla')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    ofertasViewMode === 'tabla'
                      ? 'bg-white text-[#13322e] shadow-xs font-black'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Ver lista tabular plana de vacantes"
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Tabla</span>
                </button>
              </div>
            )}

            {activeTab === 'candidatos' && (
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setCandidatosViewMode('tarjetas')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    candidatosViewMode === 'tarjetas'
                      ? 'bg-white text-[#13322e] shadow-xs font-black'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Ver candidatos en formato de credencial ejecutiva para descanso visual"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Tarjetas Ejecutivas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCandidatosViewMode('tabla')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    candidatosViewMode === 'tabla'
                      ? 'bg-white text-[#13322e] shadow-xs font-black'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Ver candidatos en tabla condensada"
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Tabla</span>
                </button>
              </div>
            )}

            {activeTab === 'empresas' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEmpresaToEdit(null);
                  setShowEmpresaModal(true);
                }}
                className="bg-[#13322e] hover:bg-[#1e4a43] text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>+ Registrar Empresa</span>
              </button>
            )}

            {activeTab === 'entrantes_buet' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchEntrantesBuet}
                  disabled={loadingEntrantes}
                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Refrescar buzón de eventos entrantes"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingEntrantes ? 'animate-spin' : ''}`} />
                  <span>Refrescar Buzón</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowApiDocModal(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Consultar o compartir documentación técnica del Webhook BUET"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>API Webhook</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Barra de Filtros y Búsqueda */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="relative w-full sm:w-96">
            <input
              type="text"
              placeholder={`Buscar en ${
                activeTab === 'vacantes' 
                  ? 'ofertas o empresas...' 
                  : activeTab === 'candidatos' 
                    ? 'candidatos por folio, nombre, CURP, teléfono...' 
                    : activeTab === 'empresas' 
                      ? 'empresas...' 
                      : 'entrantes del buzón por referencia, ID BUET...'
              }`}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`w-full pl-9 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-[#13322e] focus:ring-1 focus:ring-[#13322e]/20 text-slate-800 font-medium ${
                activeTab === 'candidatos' && searchingCandidatos ? 'pr-28' : 'pr-4'
              }`}
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            {activeTab === 'candidatos' && searchingCandidatos && (
              <span className="absolute right-2.5 top-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-emerald-50 text-[#13322e] border border-emerald-200 text-[11px] font-bold pointer-events-none">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Buscando...
              </span>
            )}
          </div>

          {activeTab === 'entrantes_buet' ? (
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Sliders className="w-3 h-3" />
                Tipo de Entidad:
              </span>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
                {(['TODOS', 'SOLICITANTE', 'VACANTE', 'EMPRESA'] as const).map(tipo => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => setFiltroTipoEntrante(tipo)}
                    className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                      filtroTipoEntrante === tipo ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tipo === 'TODOS' ? 'Todos' : tipo === 'SOLICITANTE' ? 'Candidatos' : tipo === 'VACANTE' ? 'Vacantes' : 'Empresas'}
                  </button>
                ))}
              </div>

              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 ml-2">
                Estatus:
              </span>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
                {(['TODOS', 'PENDIENTE', 'INCORPORADO', 'DESCARTADO'] as const).map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setFiltroEstatusEntrante(est)}
                    className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                      filtroEstatusEntrante === est
                        ? est === 'INCORPORADO'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : est === 'DESCARTADO'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : est === 'PENDIENTE'
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {est === 'TODOS' ? 'Todos' : est === 'PENDIENTE' ? 'Pendientes' : est === 'INCORPORADO' ? 'Incorporados' : 'Descartados'}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
              <button
                type="button"
                onClick={handleToggleSelectAllTab}
                disabled={currentTabIds.length === 0}
                className={`px-3 py-1.5 rounded-xl font-bold text-[11px] uppercase tracking-wider border transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1.5 ${
                  allCurrentSelected
                    ? 'bg-[#13322e] text-white border-[#13322e] shadow-xs'
                    : 'bg-white text-[#13322e] border-slate-300 hover:bg-slate-50'
                }`}
                title="Seleccionar o deseleccionar todos los registros filtrados de esta pestaña"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {allCurrentSelected
                    ? `Deseleccionar (${currentSelectedIds.length})`
                    : `Seleccionar todas (${currentTabIds.length})`}
                </span>
              </button>

              {currentSelectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleEnviarSeleccionadosAlBuzon}
                  disabled={sendingLoteBuzon}
                  className="px-3.5 py-1.5 rounded-xl font-bold text-[11px] uppercase tracking-wider bg-[#bc955c] hover:bg-[#a37e47] text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  title="Validar y mandar los registros seleccionados al Buzón SIVILAB"
                >
                  <Inbox className={`w-3.5 h-3.5 ${sendingLoteBuzon ? 'animate-pulse' : ''}`} />
                  <span>
                    {sendingLoteBuzon
                      ? 'Enviando al Buzón...'
                      : `Mandar al Buzón (${currentSelectedIds.length})`}
                  </span>
                </button>
              )}

              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 ml-1">
                <Sliders className="w-3 h-3" />
                Filtrar Certificación:
              </span>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setFiltroVerificacion('TODOS')}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                    filtroVerificacion === 'TODOS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroVerificacion('VERIFICADOS')}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                    filtroVerificacion === 'VERIFICADOS' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Verificados
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroVerificacion('PENDIENTES')}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                    filtroVerificacion === 'PENDIENTES' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Pendientes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECCIÓN 1: VALIDACIÓN DE OFERTAS CON TARJETAS DE EMPRESA                  */}
      {/* ========================================================================= */}
      {activeTab === 'vacantes' && (
        <div className="space-y-6">
          {ofertasViewMode === 'tarjetas_empresa' ? (
            /* MODO 1: TARJETAS DE EMPRESA CON SUS OFERTAS VIGENTES */
            empresasConVacantes.length > 0 ? (
              <div className="space-y-6">
                {empresasConVacantes.map(({ empresa, vacantes }) => {
                  const checkEmpresa = validateEmpresa(empresa);
                  const isEmpresaVerificada = Boolean(empresa.publicarBUE);
                  const isExpanded = expandedEmpresas[empresa.id] !== false;
                  const vacantesVerificadasCount = vacantes.filter(v => v.estatus === 8 || v.publicarBUE).length;
                  const totalPlazas = vacantes.reduce((acc, v) => acc + (v.noPlazas || 1), 0);

                  return (
                    <div 
                      key={empresa.id} 
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:shadow-md"
                    >
                      {/* Cabecera / Tarjeta de la Empresa */}
                      <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-50 via-white to-slate-50/50 border-b border-slate-200">
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <div className="h-9 w-9 rounded-xl bg-[#13322e] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                                <Building2 className="w-5 h-5 text-[#f5d085]" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-tight">
                                    {empresa.nombre}
                                  </h3>
                                  {isEmpresaVerificada ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      Empresa Verificada BUET
                                    </span>
                                  ) : empresa.certificacionTipo === 'BOLSA_INTERNA' ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#13322e] text-[#e8cf9b] border border-[#bc955c]/40 inline-flex items-center gap-1 shadow-2xs">
                                      <Building2 className="w-3 h-3 text-[#bc955c]" />
                                      Certificada · Bolsa Interna
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                                      Empresa Pendiente de Sello
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-500 font-medium flex-wrap mt-0.5">
                                  <span className="font-mono font-bold text-slate-700">RFC: {empresa.rfc || 'Sin RFC'}</span>
                                  <span>•</span>
                                  <span className="font-mono text-slate-600">
                                    Folio SILAP: <strong className="text-slate-800">{empresa.folioSIISNE || `EMP-${empresa.id}`}</strong>
                                  </span>
                                  {empresa.telefono && (
                                    <>
                                      <span>•</span>
                                      <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {empresa.telefono}</span>
                                    </>
                                  )}
                                  {empresa.email && (
                                    <>
                                      <span>•</span>
                                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {empresa.email}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Checklist de la Empresa: Los 3 Puntos Clave */}
                            <div className="pt-2 flex items-center gap-2 flex-wrap text-[11px]">
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                                Checklist Empresa:
                              </span>

                              {/* 1. Folio SILAP */}
                              <span className={`px-2 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                                checkEmpresa.hasFolioSilap 
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {checkEmpresa.hasFolioSilap ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-rose-600" />}
                                1. Folio SILAP
                              </span>

                              {/* 2. RFC Válido */}
                              <span className={`px-2 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                                checkEmpresa.isRfcValido 
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {checkEmpresa.isRfcValido ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-rose-600" />}
                                2. RFC Válido (SAT)
                              </span>

                              {/* 3. Datos Completos */}
                              <span className={`px-2 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                                checkEmpresa.isCamposCompletos 
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`} title={checkEmpresa.isCamposCompletos ? 'Razón Social, Teléfono, Email, Domicilio y Contacto completos' : 'Faltan campos obligatorios de contacto o domicilio'}>
                                {checkEmpresa.isCamposCompletos ? <Check className="w-3 h-3 text-emerald-600" /> : <AlertCircle className="w-3 h-3 text-amber-600" />}
                                3. Datos Completos ({checkEmpresa.isCamposCompletos ? '100%' : 'Incompletos'})
                              </span>
                            </div>
                          </div>

                          {/* Acciones de la Empresa */}
                          <div className="flex items-center gap-2 self-stretch lg:self-center justify-between lg:justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                            <EmpresaCertificacionMenu
                              empresa={empresa}
                              isOpen={openCertMenuKey === `emp-card-${empresa.id}`}
                              isWorking={processingId === empresa.id}
                              onToggle={() =>
                                setOpenCertMenuKey((prev) =>
                                  prev === `emp-card-${empresa.id}` ? null : `emp-card-${empresa.id}`
                                )
                              }
                              onSelectTipo={(tipo) => handleToggleVerificarEmpresa(empresa, tipo)}
                            />

                            {isEmpresaVerificada && (
                              <button
                                type="button"
                                onClick={() => handleEnviarEmpresaMicroservicio(empresa)}
                                disabled={processingId === empresa.id}
                                className="px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                                title="Enviar o reenviar empresa directamente al Microservicio BUET (outbox/events)"
                              >
                                <Send className={`w-3.5 h-3.5 ${processingId === empresa.id ? 'animate-spin' : ''}`} />
                                <span>Enviar a BUET</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEmpresaToEdit(empresa);
                                setShowEmpresaModal(true);
                              }}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#13322e] hover:bg-slate-100 text-slate-700 hover:text-[#13322e] transition-colors cursor-pointer text-xs font-bold inline-flex items-center gap-1"
                              title="Modificar datos fiscales y de atención de la empresa"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleEmpresaExpand(empresa.id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                              title={isExpanded ? 'Colapsar ofertas' : 'Expandir ofertas'}
                            >
                              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Lista de Ofertas Vigentes de Esta Empresa */}
                      {isExpanded && (
                        <div className="p-4 sm:p-6 bg-white space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                              <Briefcase className="w-4 h-4 text-[#13322e]" />
                              Ofertas Registradas ({vacantes.length}) • {totalPlazas} plazas disponibles
                            </span>
                            <span className="text-[11px] font-bold text-slate-400">
                              {vacantesVerificadasCount} de {vacantes.length} verificadas oficialmente
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-3">
                            {vacantes.map((v: any) => {
                              const checkOferta = validateOferta(v);
                              const vigenciaInfo = getVigenciaInfo(v.vigencia);
                              const isVerificada = v.estatus === 8;
                              const isSoloColocacion = v.estatus === 7;
                              const isBolsaInterna = v.estatus === 9;
                              const isWorking = processingId === v.id;

                              return (
                                <div 
                                  key={v.id}
                                  className={`p-4 rounded-xl border transition-all ${
                                    isVerificada 
                                      ? 'border-amber-300/80 bg-gradient-to-r from-amber-50/30 to-white' 
                                      : isSoloColocacion
                                        ? 'border-indigo-200 bg-indigo-50/20'
                                        : isBolsaInterna
                                          ? 'border-emerald-200 bg-emerald-50/20'
                                          : 'border-slate-200 bg-white hover:border-slate-300'
                                  }`}
                                >
                                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                                    <div className="space-y-1.5 flex-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-mono text-xs font-bold text-slate-700">#{v.id || v.cveVacante}</span>
                                        <h4 className="text-sm font-black text-slate-900 uppercase">
                                          {v.puestoOfrecido}
                                        </h4>

                                        {isVerificada && (
                                          <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider shadow-xs inline-flex items-center gap-1">
                                            <Award className="w-3 h-3 text-amber-200 fill-amber-200" />
                                            Certificación BUET (8)
                                          </span>
                                        )}

                                        {isSoloColocacion && (
                                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                                            <Users className="w-3 h-3 text-indigo-600" />
                                            Solo Colocación SNE (7)
                                          </span>
                                        )}

                                        {isBolsaInterna && (
                                          <span className="px-2.5 py-0.5 rounded-full bg-[#13322e] text-[#e8cf9b] text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 border border-[#bc955c]/40">
                                            <Building2 className="w-3 h-3 text-[#bc955c]" />
                                            Bolsa Interna SIVILAB (9)
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-4 text-xs font-medium text-slate-600 flex-wrap">
                                        <span className="font-bold text-[#9f2241] font-mono text-sm">
                                          ${v.salario ? Number(v.salario).toLocaleString() : '0.00'} MXN/mes
                                        </span>
                                        <span>•</span>
                                        <span>{v.noPlazas || 1} plaza(s)</span>
                                        {v.folioSIISNE && (
                                          <>
                                            <span>•</span>
                                            <span className="font-mono text-slate-500">Folio SILAP: {v.folioSIISNE}</span>
                                          </>
                                        )}
                                      </div>

                                      {/* Vigencia, Fecha Límite y Días Restantes */}
                                      <div className="flex items-center gap-2.5 text-[11px] flex-wrap pt-0.5">
                                        <span className={`px-2 py-0.5 rounded-md border font-bold inline-flex items-center gap-1 ${vigenciaInfo.badgeClass}`}>
                                          <Calendar className="w-3 h-3" />
                                          Vigencia: {vigenciaInfo.vigenciaLabel}
                                        </span>
                                        <span className="text-slate-600 font-medium inline-flex items-center gap-1">
                                          <span className="text-slate-400 font-bold">Fecha límite:</span>
                                          <span className="font-mono font-semibold text-slate-700">{vigenciaInfo.fechaLimiteText}</span>
                                        </span>
                                        <span className={`inline-flex items-center gap-1 ${vigenciaInfo.daysColorClass}`}>
                                          <Clock className="w-3 h-3" />
                                          {vigenciaInfo.diasText}
                                        </span>
                                      </div>

                                      {/* Checklist de Calidad de la Oferta: Los 4 Puntos Clave */}
                                      <div className="pt-1 flex items-center gap-2 flex-wrap text-[10.5px]">
                                        <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider">
                                          Puntos Clave Oferta:
                                        </span>

                                        {/* 1. Folio SILAP */}
                                        <span className={`px-2 py-0.5 rounded border font-semibold flex items-center gap-1 ${
                                          checkOferta.hasFolioSilap 
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}>
                                          {checkOferta.hasFolioSilap ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <X className="w-2.5 h-2.5 text-rose-600" />}
                                          1. Folio SILAP
                                        </span>

                                        {/* 2. Salario Mayor al Mínimo */}
                                        <span className={`px-2 py-0.5 rounded border font-semibold flex items-center gap-1 ${
                                          checkOferta.isSalarioMayorMinimo 
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`} title={checkOferta.isSalarioMayorMinimo ? `Salario igual o mayor al mínimo ($${salarioMinimoMensual.toLocaleString()} MXN)` : '¡Alerta! Salario por debajo del mínimo legal en México'}>
                                          {checkOferta.isSalarioMayorMinimo ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />}
                                          2. Salario &gt; Mínimo
                                        </span>

                                        {/* 3. Prestaciones de Ley */}
                                        <span className={`px-2 py-0.5 rounded border font-semibold flex items-center gap-1 ${
                                          checkOferta.hasPrestacionesLey 
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                            : 'bg-amber-50 text-amber-800 border-amber-200'
                                        }`}>
                                          {checkOferta.hasPrestacionesLey ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <X className="w-2.5 h-2.5 text-amber-600" />}
                                          3. Prestaciones de Ley
                                        </span>

                                        {/* 4. Datos Completos */}
                                        <span className={`px-2 py-0.5 rounded border font-semibold flex items-center gap-1 ${
                                          checkOferta.isCamposCompletos 
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                            : 'bg-slate-100 text-slate-600 border-slate-200'
                                        }`}>
                                          {checkOferta.isCamposCompletos ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <AlertCircle className="w-2.5 h-2.5 text-slate-400" />}
                                          4. Datos y Clasificación OK
                                        </span>
                                      </div>
                                    </div>

                                    {/* Botones de Acción para la Oferta */}
                                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                                      <OfertaCertificacionMenu
                                        vacante={v}
                                        isOpen={openCertMenuKey === `card-${v.id}`}
                                        isWorking={isWorking}
                                        empresaCertificacion={
                                          empresa?.publicarBUE
                                            ? 'BUET'
                                            : empresa?.certificacionTipo === 'BOLSA_INTERNA'
                                              ? 'BOLSA_INTERNA'
                                              : null
                                        }
                                        onToggle={() =>
                                          setOpenCertMenuKey((prev) =>
                                            prev === `card-${v.id}` ? null : `card-${v.id}`
                                          )
                                        }
                                        onSelectStatus={(newStatus) => handleUpdateOfertaStatus(v, newStatus)}
                                      />

                                      {isVerificada && (
                                        <button
                                          type="button"
                                          onClick={() => handleEnviarVacanteMicroservicio(v)}
                                          disabled={isWorking}
                                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer shadow-xs inline-flex items-center gap-1"
                                          title="Enviar oferta verificada directamente al Microservicio BUET (outbox/events)"
                                        >
                                          <Send className={`w-3.5 h-3.5 ${isWorking ? 'animate-spin' : ''}`} />
                                          <span>Enviar a BUET</span>
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => handleObservacionesSinSello(v)}
                                        disabled={isWorking}
                                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer inline-flex items-center gap-1 ${
                                          v.observaciones
                                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                                            : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                                        }`}
                                        title={v.observaciones ? `Observación: ${v.observaciones}` : 'Agregar observación de por qué no se otorgó el sello'}
                                      >
                                        <MessageSquare className="w-3.5 h-3.5" />
                                        <span>
                                          {v.observaciones
                                            ? `Obs. (${v.observaciones.split(/\r?\n/).filter((l: string) => l.trim()).length})`
                                            : 'Observaciones'}
                                        </span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditVacante(v)}
                                        disabled={isWorking}
                                        className="p-2 rounded-xl border border-slate-200 hover:border-[#13322e] hover:bg-slate-100 text-slate-600 hover:text-[#13322e] transition-colors cursor-pointer inline-flex items-center"
                                        title="Editar vacante completa y completar datos faltantes"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 italic">
                No se encontraron empresas con ofertas vigentes bajo los criterios seleccionados.
              </div>
            )
          ) : (
            /* MODO 2: TABLA GENERAL DE OFERTAS */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider border-b border-slate-200">
                      <th className="p-4">Folio</th>
                      <th className="p-4">Puesto Ofrecido</th>
                      <th className="p-4">Empresa Oferente</th>
                      <th className="p-4">Salario</th>
                      <th className="p-4">Plazas</th>
                      <th className="p-4">Vigencia / Límite</th>
                      <th className="p-4">Auditoría 4 Puntos</th>
                      <th className="p-4">Estatus Oferta</th>
                      <th className="p-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredVacantes.length > 0 ? (
                      filteredVacantes.map((v: any) => {
                        const checkOferta = validateOferta(v);
                        const vigenciaInfo = getVigenciaInfo(v.vigencia);
                        const isVerificada = v.estatus === 8 || Boolean(v.publicarBUE);
                        const isSoloColocacion = v.estatus === 7;
                        const isWorking = processingId === v.id;

                        return (
                          <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-4 font-mono font-bold text-slate-700">#{v.id || v.cveVacante}</td>
                            <td className="p-4 font-bold text-slate-900">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>{v.puestoOfrecido}</span>
                                {isVerificada && (
                                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider shadow-xs inline-flex items-center gap-1">
                                    <Award className="w-3 h-3 text-amber-200 fill-amber-200" />
                                    Sello Oficial
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              <p className="font-bold text-slate-800">{v.empresaNombre || 'Empresa Confidencial'}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-slate-400 font-mono">RFC: {v.empresaRfc || '—'}</span>
                                {v.empresaVerificada ? (
                                  <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-emerald-100 text-emerald-800 uppercase">
                                    Empresa OK
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-amber-100 text-amber-800 uppercase">
                                    Empresa Pendiente
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 font-mono font-bold text-[#9f2241]">
                              ${v.salario ? Number(v.salario).toLocaleString() : '0.00'}
                            </td>
                            <td className="p-4 font-mono">{v.noPlazas || 1}</td>
                            <td className="p-4">
                              <div className="space-y-1">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-1 ${vigenciaInfo.badgeClass}`}>
                                  {vigenciaInfo.vigenciaLabel}
                                </span>
                                <div className="text-[11px] font-mono text-slate-700">
                                  Límite: {vigenciaInfo.fechaLimiteText}
                                </div>
                                <div className={`text-[10px] flex items-center gap-1 ${vigenciaInfo.daysColorClass}`}>
                                  <Clock className="w-3 h-3" />
                                  <span>{vigenciaInfo.diasText}</span>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1">
                                <span className={`w-2.5 h-2.5 rounded-full ${checkOferta.hasFolioSilap ? 'bg-emerald-500' : 'bg-rose-500'}`} title="1. Folio SILAP" />
                                <span className={`w-2.5 h-2.5 rounded-full ${checkOferta.isSalarioMayorMinimo ? 'bg-emerald-500' : 'bg-rose-500'}`} title="2. Salario Mayor al Mínimo" />
                                <span className={`w-2.5 h-2.5 rounded-full ${checkOferta.hasPrestacionesLey ? 'bg-emerald-500' : 'bg-amber-500'}`} title="3. Prestaciones de Ley" />
                                <span className={`w-2.5 h-2.5 rounded-full ${checkOferta.isCamposCompletos ? 'bg-emerald-500' : 'bg-slate-300'}`} title="4. Datos y Clasificación OK" />
                                <span className="text-[10px] font-bold text-slate-500 ml-1">
                                  {checkOferta.puntosCubiertos}/4
                                </span>
                              </div>
                            </td>
                            <td className="p-4 font-sans">
                              {v.estatus === 8 ? (
                                <span className="px-2.5 py-0.5 text-[9px] font-black bg-amber-100 text-amber-950 rounded-full border border-amber-300 uppercase">
                                  8 - BUET
                                </span>
                              ) : v.estatus === 7 ? (
                                <span className="px-2.5 py-0.5 text-[9px] font-black bg-indigo-100 text-indigo-800 rounded-full border border-indigo-300 uppercase">
                                  7 - Solo Colocación
                                </span>
                              ) : v.estatus === 9 ? (
                                <span className="px-2.5 py-0.5 text-[9px] font-black bg-[#13322e] text-[#e8cf9b] rounded-full border border-[#bc955c]/40 uppercase">
                                  9 - Bolsa Interna
                                </span>
                              ) : v.estatus === 1 ? (
                                <span className="px-2.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-700 rounded border border-emerald-300 uppercase">
                                  1 - Vigente
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-600 rounded uppercase">
                                  {v.estatus} - Otro
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right space-x-1.5">
                              <OfertaCertificacionMenu
                                vacante={v}
                                isOpen={openCertMenuKey === `table-${v.id}`}
                                isWorking={isWorking}
                                compact
                                onToggle={() =>
                                  setOpenCertMenuKey((prev) =>
                                    prev === `table-${v.id}` ? null : `table-${v.id}`
                                  )
                                }
                                onSelectStatus={(newStatus) => handleUpdateOfertaStatus(v, newStatus)}
                              />





                              {isVerificada && (
                                <button
                                  type="button"
                                  onClick={() => handleEnviarVacanteMicroservicio(v)}
                                  disabled={isWorking}
                                  className="px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer inline-flex items-center gap-1"
                                  title="Enviar oferta verificada directamente al Microservicio BUET"
                                >
                                  <Send className={`w-3 h-3 ${isWorking ? 'animate-spin' : ''}`} />
                                  <span>BUET</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleObservacionesSinSello(v)}
                                disabled={isWorking}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all cursor-pointer inline-flex items-center gap-1 ${
                                  v.observaciones
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                                    : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                                title={v.observaciones ? `Observación: ${v.observaciones}` : 'Agregar observación de por qué no se otorgó el sello'}
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>
                                  {v.observaciones
                                    ? `Obs. (${v.observaciones.split(/\r?\n/).filter((l: string) => l.trim()).length})`
                                    : 'Obs.'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEditVacante(v)}
                                disabled={isWorking}
                                className="p-1.5 rounded-lg border border-slate-200 hover:border-[#13322e] hover:bg-slate-100 text-slate-600 hover:text-[#13322e] transition-colors cursor-pointer inline-flex items-center"
                                title="Editar vacante completa"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-slate-400 italic">
                          No se encontraron vacantes con los criterios seleccionados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECCIÓN 2: CANDIDATOS - TARJETAS EJECUTIVAS PROFESIONALES (DESCANSADAS)    */}
      {/* ========================================================================= */}
      {activeTab === 'candidatos' && (
        <div className="space-y-6">
          {inlineCandidatoId !== null ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
              {/* Barra superior del Perfil Embebido */}
              <div className="bg-gradient-to-r from-[#13322e] via-[#1c4640] to-[#235b4e] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#bc955c]/30">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setInlineCandidatoId(null);
                      setInlineCandidatoData(null);
                      setInlineCandidatoMeta(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Volver</span>
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-black tracking-tight uppercase truncate">
                        {inlineCandidatoMeta?.nombreCompleto || inlineCandidatoData?.nombre || 'Perfil del Candidato'}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#bc955c]/25 border border-[#f5d085]/40 text-[#f5d085] text-[10px] font-mono font-bold">
                        ID #{inlineCandidatoId}
                      </span>
                      {(inlineCandidatoData?.origenBuet || inlineCandidatoMeta?.origenBuet) && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-300/50 text-indigo-100 text-[10px] font-bold uppercase">
                          Origen: BUET
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-emerald-100/80 font-mono truncate">
                      {inlineCandidatoMeta?.curp ? `CURP: ${inlineCandidatoMeta.curp}` : ''}
                      {inlineCandidatoMeta?.folioSILAP ? ` • Folio SILAP: ${inlineCandidatoMeta.folioSILAP}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveInlineCandidato}
                    disabled={loadingInlineCandidato || savingInlineCandidato || !inlineCandidatoData}
                    className="px-4 py-2 rounded-xl bg-[#bc955c] hover:bg-[#a88249] text-[#13322e] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {savingInlineCandidato ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{savingInlineCandidato ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                </div>
              </div>

              {/* Contenido del Perfil Embebido */}
              <div className="p-4 sm:p-6 bg-slate-50/40">
                {loadingInlineCandidato || !inlineCandidatoData ? (
                  <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                    <RefreshCw className="w-7 h-7 animate-spin text-[#235b4e]" />
                    <p className="text-xs font-bold uppercase tracking-wider">Cargando perfil completo del candidato...</p>
                  </div>
                ) : (
                  <BuscadorProfileForm
                    formData={inlineCandidatoData}
                    setFormData={setInlineCandidatoData}
                    token={token}
                    isBuscadorView={false}
                  />
                )}
              </div>
            </div>
          ) : candidatosViewMode === 'tarjetas' ? (
            /* MODO TARJETAS EJECUTIVAS: DISEÑO PROFESIONAL Y DESCANSADO */
            filteredCandidatos.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredCandidatos.map((c: any) => {
                  const checkCandidato = validateCandidato(c);
                  const isVerificado = Boolean(c.publicarBUE);
                  const isWorking = processingId === c.id;

                  // Iniciales para el avatar
                  const initials = (c.nombreCompleto || 'Buscador')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((n: string) => n[0].toUpperCase())
                    .join('');

                  return (
                    <div 
                      key={c.id}
                      className={`bg-white rounded-2xl border transition-all duration-200 shadow-sm hover:shadow-md overflow-hidden flex flex-col justify-between ${
                        isVerificado 
                          ? 'border-emerald-300 ring-1 ring-emerald-200/50 bg-gradient-to-b from-emerald-50/20 via-white to-white' 
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Cabecera de la Credencial */}
                      <div className="p-5 border-b border-slate-100 bg-slate-50/40">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3.5">
                            {/* Avatar con Iniciales */}
                            <div className={`h-12 w-12 rounded-2xl flex items-center justify-center font-black text-sm tracking-wider shadow-sm ring-2 shrink-0 ${
                              isVerificado
                                ? 'bg-gradient-to-tr from-[#13322e] to-[#285c54] text-[#f5d085] ring-emerald-300'
                                : 'bg-gradient-to-tr from-slate-700 to-slate-800 text-white ring-slate-200'
                            }`}>
                              {initials}
                            </div>

                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base font-black text-slate-900 tracking-tight leading-snug">
                                  {c.nombreCompleto}
                                </h3>
                                {isVerificado && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                                    <BadgeCheck className="w-3 h-3 text-emerald-600" />
                                    Certificado BUET
                                  </span>
                                )}
                                {c.origenBuet && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-300 inline-flex items-center gap-1 shadow-2xs" title="Candidato incorporado desde el ecosistema BUET">
                                    <Share2 className="w-3 h-3 text-indigo-600" />
                                    Origen: BUET
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 flex-wrap">
                                <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                  Folio SILAP: {c.folioSILAP || `SOL-${c.id}`}
                                </span>
                                {c.fechaAlta && (
                                  <span className="flex items-center gap-1 text-[11px] text-slate-400">
                                    <Calendar className="w-3 h-3" />
                                    Alta: {new Date(c.fechaAlta).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
                              checkCandidato.cumpleTodos 
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}>
                              {checkCandidato.cumpleTodos ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>4/4 Puntos</span>
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                                  <span>{checkCandidato.puntosCubiertos}/4 Puntos</span>
                                </>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Checklist de Diagnóstico: Los 4 Puntos Clave */}
                        <div className="mt-3.5 pt-3 border-t border-slate-200/60 flex items-center gap-2 flex-wrap text-[11px]">
                          <span className={`px-2.5 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                            checkCandidato.hasFolioSilap 
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {checkCandidato.hasFolioSilap ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-rose-600" />}
                            1. Folio SILAP
                          </span>

                          <span className={`px-2.5 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                            checkCandidato.isTelefonoValido 
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`} title={checkCandidato.isTelefonoValido ? 'Teléfono válido a 10 dígitos' : 'Número telefónico incompleto o inválido'}>
                            {checkCandidato.isTelefonoValido ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-rose-600" />}
                            2. Teléfono Válido
                          </span>

                          <span className={`px-2.5 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                            checkCandidato.isEmailValido 
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {checkCandidato.isEmailValido ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-rose-600" />}
                            3. Correo Electrónico
                          </span>

                          <span className={`px-2.5 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                            checkCandidato.isPerfilCompleto 
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`} title={checkCandidato.isPerfilCompleto ? 'CURP de 18 caracteres y Escolaridad completa' : 'Perfil incompleto'}>
                            {checkCandidato.isPerfilCompleto ? <Check className="w-3 h-3 text-emerald-600" /> : <AlertCircle className="w-3 h-3 text-amber-600" />}
                            4. Perfil Completo
                          </span>
                        </div>
                      </div>

                      {/* Cuerpo de Datos Ejecutivos (Limpio y Amigable a la Vista) */}
                      <div className="p-5 space-y-3.5 text-xs text-slate-700">
                        {/* Fila 1: CURP con botón de copiado rápido */}
                        <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">CURP:</span>
                            <span className="font-mono font-bold text-slate-900 tracking-wider">
                              {c.curp || 'No registrada'}
                            </span>
                          </div>
                          {c.curp && (
                            <button
                              type="button"
                              onClick={() => handleCopyCurp(c.curp)}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition-colors"
                              title="Copiar CURP"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Fila 2: Contacto y Escolaridad */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                              <Phone className="w-3 h-3 text-emerald-600" />
                              Teléfono Contacto:
                            </span>
                            <p className="font-mono font-bold text-slate-900 pl-4">
                              {c.telefono ? (
                                <a href={`tel:${c.telefono}`} className="hover:underline text-emerald-700">
                                  {c.telefono}
                                </a>
                              ) : (
                                <span className="text-slate-400 italic font-sans font-normal">Sin teléfono</span>
                              )}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                              <Mail className="w-3 h-3 text-indigo-600" />
                              Correo Electrónico:
                            </span>
                            <p className="font-sans font-bold text-slate-900 pl-4 truncate" title={c.email}>
                              {c.email ? (
                                <a href={`mailto:${c.email}`} className="hover:underline text-indigo-700">
                                  {c.email}
                                </a>
                              ) : (
                                <span className="text-slate-400 italic font-sans font-normal">Sin correo</span>
                              )}
                            </p>
                          </div>

                          <div className="space-y-1 sm:col-span-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                              <GraduationCap className="w-3.5 h-3.5 text-[#bc955c]" />
                              Nivel de Escolaridad:
                            </span>
                            <div className="pl-4.5 flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-amber-50 text-amber-900 border border-amber-200">
                                {getEscolaridadLabel(c.cveEscolaridad)}
                              </span>
                              {c.direccion && (
                                <span className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  {c.direccion}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Pie de Tarjeta con Acción Destacada */}
                      <div className="p-4 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-between gap-3">
                        <div className="text-[11px] text-slate-500 font-medium">
                          {isVerificado ? (
                            <span className="text-emerald-700 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Elegible para sincronización BUET
                            </span>
                          ) : (
                            <span className="text-amber-800 font-medium flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              Requiere validación institucional
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenInlineCandidato(c)}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                            title="Abrir perfil del candidato embebido en esta página"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#13322e]" />
                            <span>Ver Perfil</span>
                          </button>
                          {c.origenBuet ? (
                            <span
                              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1.5"
                              title="Candidato procedente de BUET; ya fue validado e incorporado a SIVILAB y no requiere re-sincronización"
                            >
                              <Share2 className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Incorporado desde BUET</span>
                            </span>
                          ) : (
                            <>
                              {isVerificado && (
                                <button
                                  type="button"
                                  onClick={() => handleEnviarCandidatoMicroservicio(c)}
                                  disabled={isWorking}
                                  className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                                  title="Enviar candidato certificado directamente al Microservicio BUET (outbox/events)"
                                >
                                  <Send className={`w-3.5 h-3.5 ${isWorking ? 'animate-spin' : ''}`} />
                                  <span>Enviar a BUET</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleToggleVerificarCandidato(c)}
                                disabled={isWorking}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5 ${
                                  isVerificado
                                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                                }`}
                              >
                                {isVerificado ? (
                                  <>
                                    <X className="w-3.5 h-3.5" />
                                    <span>Revocar Sello</span>
                                  </>
                                ) : (
                                  <>
                                    <BadgeCheck className="w-4 h-4 text-[#f5d085]" />
                                    <span>Certificar para BUET</span>
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 italic">
                {searchingCandidatos ? (
                  <span className="inline-flex items-center gap-2 text-[#13322e] font-semibold not-italic">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Buscando candidatos en el padrón...
                  </span>
                ) : (
                  'No se encontraron candidatos con los criterios seleccionados.'
                )}
              </div>
            )
          ) : (
            /* MODO TABLA CONDENSADA */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider border-b border-slate-200">
                      <th className="p-4">Folio SILAP</th>
                      <th className="p-4">Nombre Completo</th>
                      <th className="p-4">CURP</th>
                      <th className="p-4">Contacto</th>
                      <th className="p-4">Auditoría 4 Puntos</th>
                      <th className="p-4">Fecha Alta</th>
                      <th className="p-4">Certificación BUET</th>
                      <th className="p-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredCandidatos.length > 0 ? (
                      filteredCandidatos.map((c: any) => {
                        const checkCandidato = validateCandidato(c);
                        const isVerificado = Boolean(c.publicarBUE);
                        const isWorking = processingId === c.id;

                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-4 font-mono font-bold text-slate-700">
                              {c.folioSILAP || `SOL-${c.id}`}
                            </td>
                            <td className="p-4 font-bold text-slate-900">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>{c.nombreCompleto}</span>
                                {isVerificado && (
                                  <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" title="Candidato Certificado BUET" />
                                )}
                                {c.origenBuet && (
                                  <span className="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase bg-indigo-100 text-indigo-800 border border-indigo-300 inline-flex items-center gap-0.5">
                                    <Share2 className="w-2.5 h-2.5" />
                                    BUET
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 font-mono font-bold text-slate-700">{c.curp || '—'}</td>
                            <td className="p-4">
                              <p className="text-slate-800">{c.email || 'Sin correo'}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{c.telefono || 'Sin teléfono'}</p>
                            </td>
                            <td className="p-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${checkCandidato.hasFolioSilap ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                    1. Folio
                                  </span>
                                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${checkCandidato.isTelefonoValido ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                    2. Teléfono
                                  </span>
                                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${checkCandidato.isEmailValido ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                    3. Email
                                  </span>
                                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${checkCandidato.isPerfilCompleto ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                    4. Perfil
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-medium block">
                                  Cumplimiento: {checkCandidato.puntosCubiertos}/4 puntos
                                </span>
                              </div>
                            </td>
                            <td className="p-4 font-mono text-slate-500">
                              {c.fechaAlta ? new Date(c.fechaAlta).toLocaleDateString() : '—'}
                            </td>
                            <td className="p-4">
                              {isVerificado ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  Verificado BUET
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 inline-flex items-center gap-1">
                                  Pendiente
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right space-x-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenInlineCandidato(c)}
                                className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-all cursor-pointer inline-flex items-center gap-1"
                                title="Abrir perfil del candidato embebido en esta página"
                              >
                                <Eye className="w-3 h-3 text-[#13322e]" />
                                <span>Perfil</span>
                              </button>
                              {c.origenBuet ? (
                                <span
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1"
                                  title="Candidato procedente de BUET; no requiere re-sincronización"
                                >
                                  <Share2 className="w-3 h-3 text-indigo-600" />
                                  <span>Origen BUET</span>
                                </span>
                              ) : (
                                <>
                                  {isVerificado && (
                                    <button
                                      type="button"
                                      onClick={() => handleEnviarCandidatoMicroservicio(c)}
                                      disabled={isWorking}
                                      className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer inline-flex items-center gap-1"
                                      title="Enviar candidato certificado al Microservicio BUET"
                                    >
                                      <Send className={`w-3 h-3 ${isWorking ? 'animate-spin' : ''}`} />
                                      <span>BUET</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleToggleVerificarCandidato(c)}
                                    disabled={isWorking}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs inline-flex items-center gap-1 ${
                                      isVerificado
                                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                                    }`}
                                  >
                                    {isVerificado ? (
                                      <>
                                        <X className="w-3 h-3" />
                                        <span>Revocar</span>
                                      </>
                                    ) : (
                                      <>
                                        <BadgeCheck className="w-3.5 h-3.5 text-[#f5d085]" />
                                        <span>Certificar BUET</span>
                                      </>
                                    )}
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                          {searchingCandidatos ? (
                            <span className="inline-flex items-center gap-2 text-[#13322e] font-semibold not-italic">
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              Buscando candidatos en el padrón...
                            </span>
                          ) : (
                            'No se encontraron candidatos con los criterios seleccionados.'
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECCIÓN 3: AUDITORÍA DE EMPRESAS (3 PUNTOS CLAVE)                         */}
      {/* ========================================================================= */}
      {activeTab === 'empresas' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4">Folio SILAP</th>
                  <th className="p-4">Razón Social</th>
                  <th className="p-4">RFC (SAT)</th>
                  <th className="p-4">Contacto</th>
                  <th className="p-4">Auditoría 3 Puntos</th>
                  <th className="p-4">Ofertas</th>
                  <th className="p-4">Certificación BUET</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredEmpresas.length > 0 ? (
                  filteredEmpresas.map((e: any) => {
                    const checkEmpresa = validateEmpresa(e);
                    const isVerificada = Boolean(e.publicarBUE);
                    const isWorking = processingId === e.id;

                    return (
                      <tr key={e.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4 font-mono font-bold text-slate-700">
                          {e.folioSIISNE || `EMP-${e.id}`}
                        </td>
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span>{e.nombre}</span>
                            {isVerificada && (
                              <Award className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" title="Empresa Verificada Institucionalmente" />
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-mono">
                          <span className={checkEmpresa.isRfcValido ? 'text-slate-800 font-bold' : 'text-rose-600 font-bold'}>
                            {e.rfc || 'Sin RFC'}
                          </span>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-800">{e.email || 'Sin correo'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{e.telefono || 'Sin teléfono'}</p>
                        </td>
                        <td className="p-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${checkEmpresa.hasFolioSilap ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                1. Folio
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${checkEmpresa.isRfcValido ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                2. RFC
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${checkEmpresa.isCamposCompletos ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                3. Datos
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium block">
                              Cumplimiento: {checkEmpresa.puntosCubiertos}/3 puntos
                            </span>
                          </div>
                        </td>
                        <td className="p-4 font-mono">
                          <span className="font-bold text-slate-900">{e.totalVacantes}</span>
                          <span className="text-[10px] text-slate-400 block">({e.totalVacantesVerificadas} verificadas)</span>
                        </td>
                        <td className="p-4">
                          {isVerificada ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              BUET
                            </span>
                          ) : e.certificacionTipo === 'BOLSA_INTERNA' ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#13322e] text-[#e8cf9b] border border-[#bc955c]/40 inline-flex items-center gap-1 shadow-2xs">
                              <Building2 className="w-3.5 h-3.5 text-[#bc955c]" />
                              Bolsa Interna
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              Pendiente
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <EmpresaCertificacionMenu
                            empresa={e}
                            isOpen={openCertMenuKey === `emp-table-${e.id}`}
                            isWorking={isWorking}
                            compact
                            onToggle={() =>
                              setOpenCertMenuKey((prev) =>
                                prev === `emp-table-${e.id}` ? null : `emp-table-${e.id}`
                              )
                            }
                            onSelectTipo={(tipo) => handleToggleVerificarEmpresa(e, tipo)}
                          />

                          {isVerificada && (
                            <button
                              type="button"
                              onClick={() => handleEnviarEmpresaMicroservicio(e)}
                              disabled={isWorking}
                              className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer shadow-xs inline-flex items-center gap-1 disabled:opacity-50"
                              title="Enviar o reenviar empresa directamente al Microservicio BUET (outbox/events)"
                            >
                              <Send className={`w-3 h-3 ${isWorking ? 'animate-spin' : ''}`} />
                              <span>Enviar a BUET</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEmpresaToEdit(e);
                              setShowEmpresaModal(true);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 hover:border-[#13322e] hover:bg-slate-100 text-slate-600 hover:text-[#13322e] transition-colors cursor-pointer inline-flex items-center"
                            title="Modificar datos fiscales y de atención de la empresa"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                      No se encontraron empresas con los criterios seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECCIÓN 4: ENTRANTES BUET (BUZÓN INBOUND Y VALIDACIÓN DE INCORPORACIÓN)  */}
      {/* ========================================================================= */}
      {activeTab === 'entrantes_buet' && (
        <div className="space-y-4">
          {/* Banner Informativo */}
          <div className="bg-gradient-to-r from-[#0e2923] via-[#13322e] to-[#1a443e] rounded-xl p-5 text-white shadow-sm border border-[#bc955c]/40 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#bc955c] text-[#0f241f] flex items-center gap-1">
                  <Inbox className="w-3 h-3" />
                  Buzón SIVILAB · Recepción BUET
                </span>
                <span className="text-[11px] font-mono text-[#e2c99f] tabular-nums">
                  Pendientes: <strong>{pendientesBuzonCount}</strong> · Historial total: <strong>{entrantesBuet.length}</strong>
                </span>
              </div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-0">
                Novedades de BUET en Buzón SIVILAB
              </h2>
              <p className="text-xs text-slate-200 max-w-2xl leading-relaxed">
                Registros notificados vía Webhook desde el Microservicio de BUET (<code className="bg-black/25 px-1.5 py-0.5 rounded text-[#e2c99f] font-mono">api.interop.seyt.gob.mx</code>). Al pulsar <strong>Incorporar a SIVILAB</strong>, el sistema inserta el registro formalmente con <strong>Sello Oficial para BUET</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowApiDocModal(true)}
                className="bg-white hover:bg-[#faf8f4] text-[#13322e] font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer border border-[#bc955c]/40"
              >
                <Share2 className="w-4 h-4 text-[#98733d]" />
                <span>Ver API Webhook</span>
              </button>
            </div>
          </div>

          {/* Listado de Entrantes */}
          {loadingEntrantes ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
              <p className="text-sm font-bold text-slate-700">Consultando eventos entrantes del buzón...</p>
            </div>
          ) : filteredEntrantes.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="w-16 h-16 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto text-indigo-600">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No hay eventos pendientes en el buzón</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Todos los eventos notificados desde BUET han sido incorporados a SIVILAB o no hay nuevos registros recibidos vía Webhook.
              </p>
              <div className="pt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={fetchEntrantesBuet}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Refrescar
                </button>
                <button
                  type="button"
                  onClick={() => setShowApiDocModal(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Especificación de Integración</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredEntrantes.map((item: any) => {
                const isWorking = processingId === item.id;
                const isEmpresa = item.tipoEntidad === 'EMPRESA';
                const isVacante = item.tipoEntidad === 'VACANTE';
                const isPostulacion = item.tipoEntidad === 'POSTULACION';
                const isSolicitante = item.tipoEntidad === 'SOLICITANTE' || item.tipoEntidad === 'CANDIDATO';
                const jsonKey = `${item.tipoEntidad}-${item.id}`;
                const isJsonExpanded = Boolean(expandedJsonItems[jsonKey]);

                let parsedJson: any = null;
                try {
                  parsedJson = item.jsonData ? JSON.parse(item.jsonData) : null;
                } catch {
                  parsedJson = item.jsonData;
                }

                return (
                  <div 
                    key={jsonKey}
                    className={`bg-white rounded-2xl border transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between overflow-hidden ${
                      isEmpresa 
                        ? 'border-purple-200 hover:border-purple-300' 
                        : isVacante 
                          ? 'border-amber-200 hover:border-amber-300'
                          : isPostulacion
                            ? 'border-indigo-200 hover:border-indigo-300'
                            : 'border-emerald-200 hover:border-emerald-300'
                    }`}
                  >
                    {/* Header de Tarjeta */}
                    <div className={`p-4 border-b flex items-center justify-between ${
                      isEmpresa 
                        ? 'bg-purple-50/70 border-purple-100' 
                        : isVacante 
                          ? 'bg-amber-50/70 border-amber-100'
                          : isPostulacion
                            ? 'bg-indigo-50/70 border-indigo-100'
                            : 'bg-emerald-50/70 border-emerald-100'
                    }`}>
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white shadow-xs ${
                          isEmpresa ? 'bg-purple-700' : isVacante ? 'bg-amber-600' : isPostulacion ? 'bg-indigo-700' : 'bg-emerald-700'
                        }`}>
                          {isEmpresa ? <Building2 className="w-4 h-4" /> : isVacante ? <Briefcase className="w-4 h-4" /> : isPostulacion ? <Share2 className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                        </div>
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                            {isEmpresa ? 'Empresa BUET' : isVacante ? 'Oferta de Empleo' : isPostulacion ? 'Postulado a Oferta' : 'Candidato BUET'}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-800">
                            ID BUE: #{item.idBue || '—'}
                          </span>
                        </div>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        (item.estatus || '').toUpperCase().includes('INCORPORADO')
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : (item.estatus || '').toUpperCase().includes('DESCARTAD') || (item.estatus || '').toUpperCase().includes('RECHAZAD')
                            ? 'bg-rose-100 text-rose-900 border-rose-300'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}>
                        {item.estatus || 'Pendiente'}
                      </span>
                    </div>

                    {/* Cuerpo de la Tarjeta */}
                    <div className="p-4 space-y-3 flex-1 text-xs">
                      <div>
                        <h4 className="font-black text-slate-900 text-sm leading-snug line-clamp-2" title={item.referencia}>
                          {item.referencia || 'Sin Referencia'}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Recibido: {item.fechaRecepcion ? new Date(item.fechaRecepcion).toLocaleString('es-MX') : 'Reciente'}</span>
                        </p>
                      </div>

                      {/* Detalles Rápidos del Payload */}
                      {isPostulacion && (() => {
                        const postPayload = (parsedJson && typeof parsedJson === 'object' && parsedJson.payload) ? parsedJson.payload : parsedJson;
                        const vacId = postPayload?.vacante_id || '—';
                        const candId = postPayload?.candidato_id || '—';
                        return (
                          <div className="bg-indigo-50/70 p-3 rounded-xl border border-indigo-200/80 text-[11px] space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-indigo-500 block">Oferta</span>
                                <strong className="text-slate-900 break-words">
                                  {item.ofertaNombre || `Oferta #${vacId}`}
                                </strong>
                              </div>
                              <span className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                item.ofertaExiste
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : 'bg-amber-100 text-amber-800 border-amber-300'
                              }`}>
                                {item.ofertaExiste ? '✓ En SIVILAB' : '⚠ No existe en SIVILAB'}
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] font-bold uppercase text-indigo-500 block">Empresa</span>
                              <span className="font-semibold text-slate-800">
                                {item.empresaNombre || 'No identificada en SIVILAB'}
                              </span>
                            </div>

                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-indigo-500 block">Candidato</span>
                                <strong className="text-slate-900 break-words">
                                  {item.candidatoNombre || `Candidato #${candId}`}
                                </strong>
                              </div>
                              <span className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                item.candidatoExiste
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : 'bg-amber-100 text-amber-800 border-amber-300'
                              }`}>
                                {item.candidatoExiste ? '✓ En SIVILAB' : '⚠ No existe en SIVILAB'}
                              </span>
                            </div>
                          </div>
                        );
                      })()}

                      {!isPostulacion && parsedJson && typeof parsedJson === 'object' && (
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px] space-y-1 font-mono">
                          {parsedJson.curp && (
                            <p className="truncate"><span className="text-slate-400 font-bold">CURP:</span> <strong className="text-slate-800">{parsedJson.curp}</strong></p>
                          )}
                          {parsedJson.rfc && (
                            <p className="truncate"><span className="text-slate-400 font-bold">RFC:</span> <strong className="text-slate-800">{parsedJson.rfc}</strong></p>
                          )}
                          {parsedJson.salario && (
                            <p className="truncate"><span className="text-slate-400 font-bold">Salario:</span> <strong className="text-slate-800">${Number(parsedJson.salario).toLocaleString()} MXN</strong></p>
                          )}
                          {parsedJson.email && (
                            <p className="truncate"><span className="text-slate-400 font-bold">Email:</span> <span className="text-slate-700">{parsedJson.email}</span></p>
                          )}
                          {parsedJson.telefono && (
                            <p className="truncate"><span className="text-slate-400 font-bold">Tel:</span> <span className="text-slate-700">{parsedJson.telefono}</span></p>
                          )}
                        </div>
                      )}

                        {/* Visor Plegable de JSON */}
                        {(isVacante || isSolicitante) && (
                          <button
                            type="button"
                            onClick={() => handleOpenBuzonInForm(item)}
                            className="w-full mb-1.5 text-left text-[11px] font-bold text-[#13322e] bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-200 flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                            title="Abrir los datos recibidos de BUET dentro del formulario correspondiente para verificar el mapeo"
                          >
                            <span className="flex items-center gap-1.5">
                              <Edit3 className="w-3.5 h-3.5 text-[#235b4e]" />
                              <span>{isVacante ? 'Verificar en Form. Vacante' : 'Verificar en Form. Candidato / Solicitud'}</span>
                            </span>
                            <span className="text-[10px] font-mono text-emerald-700">→</span>
                          </button>
                        )}
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleExpandJson(jsonKey)}
                          className="w-full text-left text-[11px] font-bold text-indigo-700 hover:text-indigo-900 flex items-center justify-between p-1.5 rounded-lg hover:bg-indigo-50/60 transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-1">
                            {isJsonExpanded ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{isJsonExpanded ? 'Ocultar Payload JSON' : 'Ver Payload Completo (JSON)'}</span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{isJsonExpanded ? '▲' : '▼'}</span>
                        </button>

                        {isJsonExpanded && (() => {
                          const tipoNorm = isEmpresa ? 'EMPRESA' : isVacante ? 'VACANTE' : isPostulacion ? 'POSTULACION' : 'CANDIDATO';
                          const tipoEvt =
                            tipoNorm === 'POSTULACION'
                              ? 'POSTULACION_ESTADO_ACTUALIZADO'
                              : `${tipoNorm}_MIGRADA_DESDE_SIVILAB`;
                          const fullContractJson =
                            parsedJson && typeof parsedJson === 'object' && parsedJson.payload && parsedJson.tipoEvento
                              ? parsedJson
                              : {
                                  correlationId:
                                    (parsedJson && typeof parsedJson === 'object' && parsedJson.correlationId) ||
                                    (parsedJson && typeof parsedJson === 'object' && parsedJson.id) ||
                                    `SIV-${tipoNorm}-${item.id}`,
                                  tipoEvento: tipoEvt,
                                  tipoEntidad: tipoNorm,
                                  entidadIdOrigen:
                                    (parsedJson && typeof parsedJson === 'object' && parsedJson.id) ||
                                    String(item.idBue || item.id),
                                  sistemaOrigen: 'SIVILAB',
                                  sistemaDestino: 'BUET',
                                  versionContrato: '1.0',
                                  payload:
                                    tipoNorm === 'POSTULACION' && parsedJson && typeof parsedJson === 'object'
                                      ? {
                                          ...parsedJson,
                                          fecha_postulacion:
                                            parsedJson.fecha_postulacion ||
                                            (item.fechaRecepcion ? new Date(item.fechaRecepcion).toISOString() : new Date().toISOString())
                                        }
                                      : parsedJson ?? item.jsonData
                                };
                          const formattedJson = JSON.stringify(fullContractJson, null, 2);

                          return (
                            <div className="mt-2 relative">
                              <pre className="bg-slate-900 text-emerald-400 p-3 rounded-xl font-mono text-[10px] max-h-56 overflow-auto border border-slate-700">
                                {formattedJson}
                              </pre>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(formattedJson);
                                  showToast('JSON completo copiado al portapapeles.');
                                }}
                                className="absolute top-2 right-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded text-[10px] font-mono flex items-center gap-1 border border-slate-600 cursor-pointer"
                              >
                              <Copy className="w-3 h-3" />
                              <span>Copiar</span>
                            </button>
                          </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Acciones de la Tarjeta */}
                    <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                      {(() => {
                        const estUpper = (item.estatus || '').toUpperCase();
                        const isIncorporado = estUpper.includes('INCORPORADO') || estUpper.includes('APROBAD');
                        if (isSolicitante && isIncorporado) {
                          return (
                            <button
                              type="button"
                              onClick={() => handleGestionarCandidatoBuzon(item, parsedJson)}
                              disabled={isWorking}
                              className="flex-1 bg-gradient-to-r from-[#235b4e] to-[#10312b] hover:from-[#1b4a3f] hover:to-[#0d2621] text-white py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                            >
                              {isWorking ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5 text-[#f5d085]" />
                              )}
                              <span>Gestionar Candidato</span>
                            </button>
                          );
                        }
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => handleIncorporarItem(item)}
                              disabled={isWorking}
                              className="flex-1 bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#1b443e] hover:to-[#285c54] text-white py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                            >
                              {isWorking ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5 text-[#f5d085]" />
                              )}
                              <span>Incorporar a SIVILAB</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDescartarItem(item)}
                              disabled={isWorking}
                              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                              title="Descartar este evento del buzón"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL INSTITUCIONAL: ESPECIFICACIÓN Y CONEXIÓN API WEBHOOK BUET           */}
      {/* ========================================================================= */}
      {showApiDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            {/* Header del Modal */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-[#13322e] via-[#1e4a43] to-[#285c54] text-white flex justify-between items-start border-b border-[#bc955c]/30">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#bc955c] text-slate-950 flex items-center gap-1 shadow-sm">
                    <Share2 className="w-3 h-3" />
                    Integración S2S Webhook
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/15 text-slate-200 border border-white/20">
                    SIVILAB Inbound Receptor
                  </span>
                </div>
                <h3 className="text-xl font-black text-white flex items-center gap-2">
                  Especificación de API Webhook: BUET ➔ SIVILAB
                </h3>
                <p className="text-xs text-slate-200 mt-1 max-w-2xl leading-relaxed">
                  Para que el microservicio de BUET (<code className="text-[#f5d085]">api.interop.seyt.gob.mx</code>) notifique en tiempo real a SIVILAB los eventos de empresas, vacantes y solicitantes, encolándolos en el Buzón para su validación e incorporación.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowApiDocModal(false)}
                className="text-slate-300 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Contenido Scrolleable */}
            <div className="p-6 overflow-y-auto space-y-6 text-slate-700 text-xs text-left">
              {/* Bloque 1: Estado y Ping en Vivo */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Salud del Webhook Receptor
                  </span>
                  <p className="text-sm font-bold text-slate-800 flex items-center gap-2 mt-0.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Receptor Activo y Listo en SIVILAB</span>
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Endpoint: <code className="bg-slate-200 px-1 py-0.5 rounded">GET /api/buzonbuet/webhook/ping</code>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleTestWebhookPing}
                  disabled={testingPing}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-4 py-2 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingPing ? 'animate-spin' : ''}`} />
                  <span>Probar Ping en Vivo</span>
                </button>
              </div>

              {/* Bloque 2: Credenciales de Seguridad (Token S2S) */}
              <div className="space-y-2">
                <h4 className="font-black uppercase tracking-wider text-[#13322e] text-xs flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-[#bc955c]" />
                  <span>1. Token de Servicio (Shared Service Token)</span>
                </h4>
                <p className="text-slate-600">
                  Todas las peticiones del microservicio BUET hacia este webhook deben incluir el token en cualquiera de estos dos encabezados HTTP:
                </p>
                <div className="bg-slate-900 text-slate-100 p-3.5 rounded-2xl font-mono text-[11px] flex items-center justify-between border border-slate-800">
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold">Token Configurado en SIVILAB:</p>
                    <p className="text-[#f5d085] font-black text-xs select-all mt-0.5">buet-sivilab-s2s-token-2026-secret-key</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText('buet-sivilab-s2s-token-2026-secret-key');
                      showToast('Token copiado al portapapeles.');
                    }}
                    className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="p-2.5 bg-slate-50 border rounded-xl">
                    <span className="text-slate-400 font-bold block">Opción A (Recomendada):</span>
                    <code className="text-emerald-700 font-bold">X-Service-Token: buet-sivilab-s2s-token-2026-secret-key</code>
                  </div>
                  <div className="p-2.5 bg-slate-50 border rounded-xl">
                    <span className="text-slate-400 font-bold block">Opción B (Bearer):</span>
                    <code className="text-emerald-700 font-bold">Authorization: Bearer buet-sivilab-s2s-token-2026-secret-key</code>
                  </div>
                </div>
              </div>

              {/* Bloque 3: Endpoints Inbound */}
              <div className="space-y-2">
                <h4 className="font-black uppercase tracking-wider text-[#13322e] text-xs flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-[#bc955c]" />
                  <span>2. Endpoints Receptores de Eventos BUET</span>
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-black uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-3">Método</th>
                        <th className="p-3">Ruta</th>
                        <th className="p-3">Descripción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      <tr className="bg-indigo-50/50">
                        <td className="p-3"><span className="px-2 py-0.5 rounded font-black bg-indigo-600 text-white text-[10px]">POST</span></td>
                        <td className="p-3 font-bold text-indigo-900">/api/buzonbuet/webhook/evento</td>
                        <td className="p-3 font-sans text-slate-700"><strong>Endpoint Unificado</strong> (acepta tipo EMPRESA, VACANTE o SOLICITANTE).</td>
                      </tr>
                      <tr>
                        <td className="p-3"><span className="px-2 py-0.5 rounded font-black bg-purple-600 text-white text-[10px]">POST</span></td>
                        <td className="p-3 text-purple-900">/api/buzonbuet/webhook/empresa</td>
                        <td className="p-3 font-sans text-slate-600">Receptor directo para eventos de empresas.</td>
                      </tr>
                      <tr>
                        <td className="p-3"><span className="px-2 py-0.5 rounded font-black bg-amber-600 text-white text-[10px]">POST</span></td>
                        <td className="p-3 text-amber-900">/api/buzonbuet/webhook/vacante</td>
                        <td className="p-3 font-sans text-slate-600">Receptor directo para eventos de ofertas de empleo.</td>
                      </tr>
                      <tr>
                        <td className="p-3"><span className="px-2 py-0.5 rounded font-black bg-emerald-600 text-white text-[10px]">POST</span></td>
                        <td className="p-3 text-emerald-900">/api/buzonbuet/webhook/solicitante</td>
                        <td className="p-3 font-sans text-slate-600">Receptor directo para eventos de solicitantes / candidatos.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bloque 4: Ejemplo cURL */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-black uppercase tracking-wider text-[#13322e] text-xs flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-[#bc955c]" />
                    <span>3. Ejemplo cURL para Enviar Evento a SIVILAB</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      const curlCmd = `curl -X POST "http://localhost:5128/api/buzonbuet/webhook/evento" \\
  -H "Content-Type: application/json" \\
  -H "X-Service-Token: buet-sivilab-s2s-token-2026-secret-key" \\
  -d '{
    "correlationId": "550e8400-e29b-41d4-a716-446655440000",
    "tipoEvento": "EMPRESA_VALIDACION_SOLICITADA",
    "tipoEntidad": "EMPRESA",
    "entidadIdOrigen": "123e4567-e89b-12d3-a456-426614174000",
    "payload": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "nombre": "Empresa de Chiapas S.A. de C.V.",
      "rfc": "EMP123456XYZ",
      "direccion_fiscal": "Av. Central Tuxtla 123",
      "codigo_postal": "29000",
      "telefono_empresa": "9611234567",
      "email_empresa": "contacto@empresa.com",
      "nombre_contacto_rh": "Juan Pérez",
      "puesto_contacto_rh": "Gerente RH",
      "telefono_contacto_th": "9611234568",
      "email_contacto_rh": "rh@empresa.com",
      "estatus_empresa": "ACTIVA"
    }
  }'`;
                      navigator.clipboard.writeText(curlCmd);
                      showToast('Comando cURL copiado al portapapeles.');
                    }}
                    className="text-indigo-700 hover:text-indigo-900 font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar cURL</span>
                  </button>
                </div>
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-2xl font-mono text-[11px] overflow-x-auto border border-slate-800">
{`curl -X POST "http://localhost:5128/api/buzonbuet/webhook/evento" \\
  -H "Content-Type: application/json" \\
  -H "X-Service-Token: buet-sivilab-s2s-token-2026-secret-key" \\
  -d '{
    "correlationId": "550e8400-e29b-41d4-a716-446655440000",
    "tipoEvento": "EMPRESA_VALIDACION_SOLICITADA",
    "tipoEntidad": "EMPRESA",
    "entidadIdOrigen": "123e4567-e89b-12d3-a456-426614174000",
    "payload": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "nombre": "Empresa de Chiapas S.A. de C.V.",
      "rfc": "EMP123456XYZ",
      "direccion_fiscal": "Av. Central Tuxtla 123",
      "codigo_postal": "29000",
      "telefono_empresa": "9611234567",
      "email_empresa": "contacto@empresa.com",
      "nombre_contacto_rh": "Juan Pérez",
      "puesto_contacto_rh": "Gerente RH",
      "telefono_contacto_th": "9611234568",
      "email_contacto_rh": "rh@empresa.com",
      "estatus_empresa": "ACTIVA"
    }
  }'`}
                </pre>
              </div>

              {/* Bloque 5: Snippet para el Microservicio NestJS de BUET */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-black uppercase tracking-wider text-[#13322e] text-xs flex items-center gap-1.5">
                    <Code className="w-4 h-4 text-[#bc955c]" />
                    <span>4. Snippet Listo para NestJS (Microservicio BUET)</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      const nestCode = `import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class SivilabWebhookClientService {
  private readonly logger = new Logger(SivilabWebhookClientService.name);
  private readonly sivilabUrl = process.env.SIVILAB_WEBHOOK_URL || 'https://sivilab.seyt.gob.mx/api/buzonbuet';
  private readonly serviceToken = process.env.SIVILAB_SERVICE_TOKEN || 'buet-sivilab-s2s-token-2026-secret-key';

  constructor(private readonly httpService: HttpService) {}

  async notificarSivilab(tipo: 'EMPRESA' | 'VACANTE' | 'SOLICITANTE', idBue: number, referencia: string, data: any) {
    const endpoint = \`\${this.sivilabUrl}/webhook/evento\`;
    const body = {
      tipo,
      idBue,
      referencia,
      payload: data
    };

    const headers = {
      'Content-Type': 'application/json',
      'X-Service-Token': this.serviceToken
    };

    try {
      const response = await firstValueFrom(this.httpService.post(endpoint, body, { headers }));
      this.logger.log(\`Evento \${tipo} #\${idBue} entregado a SIVILAB: \${JSON.stringify(response.data)}\`);
      return response.data;
    } catch (error: any) {
      this.logger.error(\`Falla al notificar a SIVILAB: \${error.response?.data || error.message}\`);
      throw error;
    }
  }
}`;
                      navigator.clipboard.writeText(nestCode);
                      showToast('Snippet de NestJS copiado al portapapeles.');
                    }}
                    className="text-indigo-700 hover:text-indigo-900 font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Servicio NestJS</span>
                  </button>
                </div>
                <pre className="bg-slate-900 text-emerald-300 p-4 rounded-2xl font-mono text-[11px] max-h-60 overflow-auto border border-slate-800">
{`// sivilab-webhook-client.service.ts (NestJS)
import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class SivilabWebhookClientService {
  private readonly logger = new Logger(SivilabWebhookClientService.name);
  private readonly sivilabUrl = process.env.SIVILAB_WEBHOOK_URL || 'https://sivilab.seyt.gob.mx/api/buzonbuet';
  private readonly serviceToken = process.env.SIVILAB_SERVICE_TOKEN || 'buet-sivilab-s2s-token-2026-secret-key';

  constructor(private readonly httpService: HttpService) {}

  async notificarSivilab(tipo: 'EMPRESA' | 'VACANTE' | 'SOLICITANTE', idBue: number, referencia: string, data: any) {
    const endpoint = \`\${this.sivilabUrl}/webhook/evento\`;
    const body = { tipo, idBue, referencia, payload: data };
    const headers = {
      'Content-Type': 'application/json',
      'X-Service-Token': this.serviceToken
    };

    const response = await firstValueFrom(this.httpService.post(endpoint, body, { headers }));
    return response.data;
  }
}`}
                </pre>
              </div>

              {/* Guía en Markdown */}
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl text-[11px] text-amber-900 flex items-center justify-between">
                <div>
                  <strong>Documentación técnica completa:</strong>
                  <p className="text-amber-800">
                    Puedes consultar el archivo Markdown con todos los detalles en: <code className="bg-white px-1.5 py-0.5 rounded font-mono text-[10px] border border-amber-200">scripBD/ESPECIFICACION_API_BUET_SIVILAB.md</code>
                  </p>
                </div>
                <a
                  href="/ESPECIFICACION_API_BUET_SIVILAB.md"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs uppercase tracking-wider inline-flex items-center gap-1 shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ver Archivo</span>
                </a>
              </div>
            </div>

            {/* Footer del Modal */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowApiDocModal(false)}
                className="bg-[#13322e] hover:bg-[#1e4a43] text-white font-black px-6 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer shadow-xs"
              >
                Cerrar Documentación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Institucional para Crear o Modificar Empresa */}
      <EmpresaModal
        isOpen={showEmpresaModal}
        onClose={() => {
          setShowEmpresaModal(false);
          setSelectedEmpresaToEdit(null);
          setSelectedBuzonItem(null);
        }}
        empresaToEdit={selectedEmpresaToEdit}
        buzonItem={selectedBuzonItem}
        onSuccess={() => {
          fetchResumen();
          fetchEntrantesBuet();
          showToast(selectedEmpresaToEdit ? 'Empresa actualizada y verificada exitosamente.' : 'Nueva empresa registrada y verificada exitosamente.');
        }}
      />

      {/* Modal de Evaluación BUET para Ofertas, Perfil de Candidato y Postulaciones */}
      <BuetEvaluacionModal
        isOpen={showEvaluacionModal}
        item={selectedEvaluacionItem}
        processing={selectedEvaluacionItem ? processingId === selectedEvaluacionItem.id : false}
        onClose={() => {
          setShowEvaluacionModal(false);
          setSelectedEvaluacionItem(null);
        }}
        onVerEnFormulario={(item) => {
          setShowEvaluacionModal(false);
          handleOpenBuzonInForm(item);
        }}
        onIncorporar={handleConfirmarIncorporacionModal}
        onDescartar={(item, motivo) => {
          setShowEvaluacionModal(false);
          setSelectedEvaluacionItem(null);
          handleDescartarItem(item, motivo);
        }}
      />

      {/* VacanteFormModal para editar ofertas completas o verificar mapeo BUET */}
      {showNewVacancyModal && <VacanteFormModal isReadOnly={isVacancyPreviewReadOnly} />}

      {/* Modal de Verificación en Formularios de Candidato y Solicitud (Buzón BUET) */}
      {showBuetCandidateFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-[#13322e] to-[#235b4e] px-6 py-4 flex items-center justify-between text-white shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 block">
                  Verificación de Datos BUET en Formularios SIVILAB
                </span>
                <h3 className="text-lg font-black leading-tight">{buetCandidateModalTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBuetCandidateFormModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setBuetCandidateFormTab('perfil')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  buetCandidateFormTab === 'perfil'
                    ? 'bg-[#235b4e] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
                }`}
              >
                1. Formulario de Candidato
              </button>
              <button
                type="button"
                onClick={() => setBuetCandidateFormTab('solicitud')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  buetCandidateFormTab === 'solicitud'
                    ? 'bg-[#235b4e] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
                }`}
              >
                2. Formulario de Solicitud
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-50/40">
              {buetCandidateFormTab === 'perfil' ? (
                <BuscadorProfileForm
                  formData={buetCandidateFormData}
                  setFormData={setBuetCandidateFormData}
                  token={token}
                  isBuscadorView={true}
                />
              ) : (
                <BuscadorSolicitudModal
                  isOpen={true}
                  isInline={true}
                  onClose={() => {}}
                  token={token}
                  seekerId={0}
                  seekerName={buetCandidateModalTitle}
                  previewSolicitud={buetSolicitudPreview}
                />
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-[11px] text-slate-500">
                Vista de verificación de campos capturados desde el JSON de BUET.
              </span>
              <div className="flex items-center gap-2">
                {selectedBuetFormSourceItem && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowBuetCandidateFormModal(false);
                      setSelectedEvaluacionItem(selectedBuetFormSourceItem);
                      setShowEvaluacionModal(true);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#13322e] hover:bg-[#0d2421] cursor-pointer"
                  >
                    Ir a Dictamen / Incorporar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowBuetCandidateFormModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
