import React, { useState, useEffect } from 'react';
import { 
  X, Calendar, Briefcase, FileText, CheckCircle, Download, Building2, MapPin, DollarSign, Clock, AlertTriangle, FileX, UserX, ShieldAlert, Printer, PhoneCall, FolderOpen,
  User, FileCheck, RefreshCw, Trash2
} from 'lucide-react';
import Swal from 'sweetalert2';
import { toast } from 'sonner';
import { api } from '../services/api';
import { TalonControlModal } from './TalonControlModal';
import { InstitutionalModal } from './common/InstitutionalModal';
import RegistrarLlamadaExpedienteModal from './RegistrarLlamadaExpedienteModal';
import InhabilitarExpedienteModal from './InhabilitarExpedienteModal';
import AperturaExpedienteModal from './AperturaExpedienteModal';
import { BuscadorProfileForm } from './BuscadorProfileForm';
import { BuscadorSolicitudModal } from './BuscadorSolicitudModal';
// @ts-ignore
import html2pdf from 'html2pdf.js';

interface ExpedienteItemData {
  tipo: string;
  fecha: string | null;
  descripcion: string;
  estatus: string;
  fechaEnvio: string | null;
  fechaColocacion: string | null;
  fechaRechazo: string | null;
  puestoOfrecido: string | null;
  sueldo: number | null;
  empresaNombre: string | null;
  empresaRFC: string | null;
  consejeroCita: string | null;
  consejeroReporte?: string | null;
  consejeroObservacion: string | null;
  consejeroGenerador?: string | null;
  cveAtencion?: number | null;
  cveVacante?: number | null;
  fechaObservacion?: string | null;
  horaObservacion?: string | null;
  origenAtencion?: string | null;
}

interface ExpedienteBuscadorModalProps {
  token: string;
  buscadorId: number;
  buscadorNombre: string;
  onClose: () => void;
  inline?: boolean;
  fromCitadosEventos?: boolean;
  onBuscadorStatusChanged?: () => void;
}

export default function ExpedienteBuscadorModal({
  token,
  buscadorId,
  buscadorNombre,
  onClose,
  inline = false,
  fromCitadosEventos = false,
  onBuscadorStatusChanged
}: ExpedienteBuscadorModalProps) {
  const [items, setItems] = useState<ExpedienteItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [pdfHeaders, setPdfHeaders] = useState({ secretaria: '', dependencia: '', direccion: '' });
  const [printEnvioId, setPrintEnvioId] = useState<number | null>(null);
  const [showRegistrarLlamada, setShowRegistrarLlamada] = useState(false);
  const [buscadorEstatus, setBuscadorEstatus] = useState<string>('A');
  const [showInhabilitarModal, setShowInhabilitarModal] = useState(false);
  const [showAperturaModal, setShowAperturaModal] = useState(false);

  // Estados para Perfil y Solicitud del Candidato
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileFormData, setProfileFormData] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [showSolicitudModal, setShowSolicitudModal] = useState(false);

  // Acciones operativas para citados de eventos
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [confirmActionType, setConfirmActionType] = useState<'DESACTIVAR_SOLICITUD' | 'INACTIVAR_BUSCADOR' | 'AMBAS' | null>(null);
  const [actionMotivo, setActionMotivo] = useState('');
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [data, headers, seekerProfile] = await Promise.all([
        api.getExpedienteBuscador(token, buscadorId),
        api.getPdfHeadersConfig(token).catch(() => null),
        api.getBuscadorProfileById(token, buscadorId).catch(() => null)
      ]);
      
      setItems(data || []);
      
      if (seekerProfile && seekerProfile.estatus) {
        setBuscadorEstatus(seekerProfile.estatus);
      }

      if (headers) {
        setPdfHeaders({ 
          secretaria: headers.secretaria || '', 
          dependencia: headers.dependencia || '', 
          direccion: headers.direccion || '' 
        });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error al cargar el expediente.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, buscadorId]);

  const handleOpenProfile = async () => {
    setLoadingProfile(true);
    setShowProfileModal(true);
    try {
      const fullProfile = await api.getBuscadorProfileById(token, buscadorId);
      if (fullProfile) {
        setProfileFormData({
          ...fullProfile,
          id: buscadorId,
          cveSolicitante: buscadorId
        });
      } else {
        setProfileFormData({
          id: buscadorId,
          cveSolicitante: buscadorId,
          nombre: buscadorNombre
        });
      }
    } catch (err: any) {
      console.warn("Error cargando perfil del buscador:", err);
      setProfileFormData({
        id: buscadorId,
        cveSolicitante: buscadorId,
        nombre: buscadorNombre
      });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileFormData) return;
    setIsSavingProfile(true);
    try {
      await api.updateBuscador(token, buscadorId, profileFormData);
      Swal.fire({
        icon: 'success',
        title: '¡Perfil Actualizado!',
        text: 'Los datos del candidato han sido guardados exitosamente.',
        confirmButtonColor: '#13322e',
        timer: 2000
      });
      setShowProfileModal(false);
      fetchData();
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'Error al guardar el perfil del candidato.', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleExecuteAction = async () => {
    if (!confirmActionType) return;
    setIsProcessingAction(true);
    try {
      const desactivar = confirmActionType === 'DESACTIVAR_SOLICITUD' || confirmActionType === 'AMBAS';
      const inactivar = confirmActionType === 'INACTIVAR_BUSCADOR' || confirmActionType === 'AMBAS';
      await api.inactivarBuscadorSolicitud(token, buscadorId, {
        desactivarSolicitud: desactivar,
        inactivarBuscador: inactivar,
        motivo: actionMotivo.trim() || (
          desactivar && inactivar ? 'Desactivación de solicitud e inactivación del buscador por seguimiento de eventos' :
          desactivar ? 'Desactivación de solicitud actual por seguimiento de eventos' :
          'Inactivación del buscador por seguimiento de eventos'
        )
      });
      setActionSuccessMsg('La acción se procesó exitosamente en el sistema.');
      setConfirmActionType(null);
      setActionMotivo('');
      if (onBuscadorStatusChanged) {
        onBuscadorStatusChanged();
      }
      // Refrescar expediente
      const data = await api.getExpedienteBuscador(token, buscadorId);
      setItems(data || []);
    } catch (err: any) {
      alert(err.message || 'Error al procesar la acción.');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleEliminarCita = async (citaId: number) => {
    const { value: motivo, isConfirmed } = await Swal.fire({
      title: '¿Eliminar Cita / Seguimiento?',
      text: 'Esta acción cambiará el estatus a "Eliminada". Dejará de aparecer en el expediente para los consejeros y solo será visible para el Administrador. ¿Desea continuar?',
      icon: 'warning',
      input: 'text',
      inputLabel: 'Motivo de eliminación (opcional)',
      inputPlaceholder: 'Ej. Cita duplicada, error de captura, etc.',
      showCancelButton: true,
      confirmButtonText: 'Sí, Eliminar Cita',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      try {
        await api.eliminarCita(token, citaId, motivo || 'Eliminada por el usuario');
        toast.success('Cita marcada como eliminada correctamente.');
        const updated = await api.getExpedienteBuscador(token, buscadorId);
        setItems(updated || []);
        if (onBuscadorStatusChanged) {
          onBuscadorStatusChanged();
        }
      } catch (err: any) {
        console.error('Error al eliminar cita:', err);
        toast.error(err.message || 'No se pudo eliminar la cita.');
      }
    }
  };


  const getIconForTipo = (tipo: string) => {
    switch (tipo?.toUpperCase()) {
      case 'CITA':
        return <Calendar className="w-5 h-5 text-indigo-500" />;
      case 'SEGUIMIENTO DE CITA':
      case 'SEGUIMIENTO CITA':
      case 'SEGUIMIENTO_CITA':
        return <PhoneCall className="w-5 h-5 text-teal-600" />;
      case 'POSTULACION':
        return <FileText className="w-5 h-5 text-amber-500" />;
      case 'COLOCACION':
        return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'EVENTO':
        return <MapPin className="w-5 h-5 text-cyan-500" />;
      case 'PERFILAMIENTO':
      case 'PERFILAMIENTO_PSIC':
        return <FileText className="w-5 h-5 text-pink-500" />;
      default:
        return <Briefcase className="w-5 h-5 text-slate-500" />;
    }
  };

  const getBadgeColor = (tipo: string) => {
    switch (tipo?.toUpperCase()) {
      case 'CITA':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'SEGUIMIENTO DE CITA':
      case 'SEGUIMIENTO CITA':
      case 'SEGUIMIENTO_CITA':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'POSTULACION':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'COLOCACION':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'EVENTO':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'PERFILAMIENTO':
      case 'PERFILAMIENTO_PSIC':
        return 'bg-pink-100 text-pink-800 border-pink-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Fecha desconocida';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'Fecha desconocida';
    const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0 || d.getSeconds() !== 0;
    return hasTime
      ? d.toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })
      : d.toLocaleDateString('es-MX', { dateStyle: 'long' });
  };

  const handleDownloadPDF = async () => {
    setIsExporting(true);
    try {
      const response = await api.getExpedienteBuscadorPdf(token, buscadorId);
      if (!response.ok) {
        throw new Error('Error al generar el PDF en el servidor');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Expediente_${buscadorNombre.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error generating PDF:", e);
      toast.error('Ocurrió un error al exportar el PDF');
    } finally {
      setIsExporting(false);
    }
  };

  // Normal UI Render
  const renderOfferDetails = (item: ExpedienteItemData) => {
    const isCitaOrSeg = item.tipo.toUpperCase() === 'CITA' || item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA';
    if (isCitaOrSeg) {
      const formatObsDate = () => {
        if (!item.fechaObservacion) return null;
        const d = new Date(item.fechaObservacion);
        const formatted = !isNaN(d.getTime()) 
          ? d.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
          : item.fechaObservacion;
        return item.horaObservacion ? `${formatted} a las ${item.horaObservacion}` : formatted;
      };
      const obsDateFormatted = formatObsDate();
      const labelTipo = item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA' ? 'Seguimiento' : 'Cita';

      return (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {item.consejeroGenerador && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Generó ({labelTipo})</span>
              <span className="text-sm font-medium text-slate-800 mt-1">{item.consejeroGenerador}</span>
            </div>
          )}
          {item.consejeroCita && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Atendió ({labelTipo})</span>
              <span className="text-sm font-medium text-slate-800 mt-1">{item.consejeroCita}</span>
            </div>
          )}
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Observación por</span>
            <span className="text-sm font-medium text-slate-800 mt-1">
              {item.consejeroObservacion || item.consejeroGenerador || item.consejeroCita || 'Personal SIVILAB'}
            </span>
          </div>
          {item.origenAtencion && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold flex items-center gap-1">
                <PhoneCall className="w-3.5 h-3.5 text-blue-500" /> Canal / Origen de Atención
              </span>
              <span className="text-xs font-semibold text-blue-700 mt-1 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md inline-block w-fit">
                {item.origenAtencion}
              </span>
            </div>
          )}
          {obsDateFormatted && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#bc955c]" /> Fecha de Observación
              </span>
              <span className="text-sm font-semibold text-slate-800 mt-1 bg-amber-50/70 border border-amber-200/70 px-2.5 py-1 rounded-md inline-block w-fit text-[#8c6b38]">
                {obsDateFormatted}
              </span>
            </div>
          )}
        </div>
      );
    }

    let relevantDateLabel = "";
    let relevantDateValue = "";
    
    if (item.tipo.toUpperCase() === 'POSTULACION') {
      if (item.estatus === 'Rechazado' && item.fechaRechazo) {
        relevantDateLabel = "Fecha de Rechazo";
        relevantDateValue = formatDate(item.fechaRechazo);
      } else {
        relevantDateLabel = "Fecha de Envío";
        relevantDateValue = item.fechaEnvio ? formatDate(item.fechaEnvio) : 'Desconocida';
      }
    } else if (item.tipo.toUpperCase() === 'COLOCACION') {
      relevantDateLabel = "Fecha de Colocación";
      relevantDateValue = item.fechaColocacion ? formatDate(item.fechaColocacion) : 'Desconocida';
    }

    if (item.tipo.toUpperCase() === 'PERFILAMIENTO_PSIC') {
      return (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col md:col-span-2">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Evaluación</span>
            <span className="text-sm font-medium text-slate-800 mt-1">
              {item.puestoOfrecido}
            </span>
          </div>
          {item.consejeroCita && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Aplicada por</span>
              <span className="text-sm font-medium text-slate-800 mt-1">{item.consejeroCita}</span>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
        {item.puestoOfrecido && (
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Puesto</span>
            <span className="text-sm font-medium text-slate-800 flex items-center gap-1 mt-1">
              <Briefcase className="w-4 h-4 text-slate-400" />
              {item.puestoOfrecido}
            </span>
          </div>
        )}
        {item.sueldo !== null && item.sueldo !== undefined && (
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Sueldo Ofrecido</span>
            <span className="text-sm font-medium text-slate-800 flex items-center gap-1 mt-1">
              <DollarSign className="w-4 h-4 text-slate-400" />
              {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(item.sueldo)}
            </span>
          </div>
        )}
        {item.empresaNombre && (
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Empresa</span>
            <span className="text-sm font-medium text-slate-800 flex items-center gap-1 mt-1">
              <Building2 className="w-4 h-4 text-slate-400" />
              {item.empresaNombre}
            </span>
          </div>
        )}
        {item.empresaRFC && (
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">RFC Empresa</span>
            <span className="text-sm font-medium text-slate-800 flex items-center gap-1 mt-1">
              <FileText className="w-4 h-4 text-slate-400" />
              {item.empresaRFC}
            </span>
          </div>
        )}
        {relevantDateLabel && (
          <div className="flex flex-col md:col-span-2">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">{relevantDateLabel}</span>
            <span className="text-sm font-medium text-slate-800 flex items-center gap-1 mt-1">
              <Clock className="w-4 h-4 text-slate-400" />
              {relevantDateValue}
            </span>
          </div>
        )}
      </div>
    );
  };

  // PDF specific render without Tailwind color classes
  const renderPdfOfferDetails = (item: ExpedienteItemData) => {
    const isCitaOrSeg = item.tipo.toUpperCase() === 'CITA' || item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA';
    if (isCitaOrSeg) {
      const formatObsDate = () => {
        if (!item.fechaObservacion) return null;
        const d = new Date(item.fechaObservacion);
        const formatted = !isNaN(d.getTime()) 
          ? d.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
          : item.fechaObservacion;
        return item.horaObservacion ? `${formatted} a las ${item.horaObservacion}` : formatted;
      };
      const obsDateFormatted = formatObsDate();
      const labelTipo = item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA' ? 'Seguimiento' : 'Cita';

      return (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          {item.consejeroGenerador && (
            <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Generó ({labelTipo})</span>
              <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>{item.consejeroGenerador}</span>
            </div>
          )}
          {item.consejeroCita && (
            <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Atendió ({labelTipo})</span>
              <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>{item.consejeroCita}</span>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Observación por</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>
              {item.consejeroObservacion || item.consejeroGenerador || item.consejeroCita || 'Personal SIVILAB'}
            </span>
          </div>
          {item.origenAtencion && (
            <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Origen de Atención</span>
              <span style={{ fontSize: '0.875rem', fontWeight: '600', marginTop: '0.25rem', color: '#1d4ed8' }}>{item.origenAtencion}</span>
            </div>
          )}
          {obsDateFormatted && (
            <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Fecha de Observación</span>
              <span style={{ fontSize: '0.875rem', fontWeight: '600', marginTop: '0.25rem', color: '#8c6b38' }}>{obsDateFormatted}</span>
            </div>
          )}
        </div>
      );
    }

    let relevantDateLabel = "";
    let relevantDateValue = "";
    
    if (item.tipo.toUpperCase() === 'POSTULACION') {
      if (item.estatus === 'Rechazado' && item.fechaRechazo) {
        relevantDateLabel = "Fecha de Rechazo";
        relevantDateValue = formatDate(item.fechaRechazo);
      } else {
        relevantDateLabel = "Fecha de Envío";
        relevantDateValue = item.fechaEnvio ? formatDate(item.fechaEnvio) : 'Desconocida';
      }
    } else if (item.tipo.toUpperCase() === 'COLOCACION') {
      relevantDateLabel = "Fecha de Colocación";
      relevantDateValue = item.fechaColocacion ? formatDate(item.fechaColocacion) : 'Desconocida';
    }

    if (item.tipo.toUpperCase() === 'PERFILAMIENTO_PSIC') {
      return (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Evaluación</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>
              {item.puestoOfrecido}
            </span>
          </div>
          {item.consejeroCita && (
            <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(50% - 0.5rem)' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Aplicada por</span>
              <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>{item.consejeroCita}</span>
            </div>
          )}
        </div>
      );
    }

    return (
      <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        {item.puestoOfrecido && (
          <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(50% - 0.5rem)' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Puesto</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', color: '#1e293b' }}>
              <Briefcase size={16} color="#94a3b8" />
              {item.puestoOfrecido}
            </span>
          </div>
        )}
        {item.sueldo !== null && item.sueldo !== undefined && (
          <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(50% - 0.5rem)' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Sueldo Ofrecido</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', color: '#1e293b' }}>
              <DollarSign size={16} color="#94a3b8" />
              {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(item.sueldo)}
            </span>
          </div>
        )}
        {item.empresaNombre && (
          <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(50% - 0.5rem)' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Empresa</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', color: '#1e293b' }}>
              <Building2 size={16} color="#94a3b8" />
              {item.empresaNombre}
            </span>
          </div>
        )}
        {item.empresaRFC && (
          <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(50% - 0.5rem)' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>RFC Empresa</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', color: '#1e293b' }}>
              <FileText size={16} color="#94a3b8" />
              {item.empresaRFC}
            </span>
          </div>
        )}
        {relevantDateLabel && (
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>{relevantDateLabel}</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', color: '#1e293b' }}>
              <Clock size={16} color="#94a3b8" />
              {relevantDateValue}
            </span>
          </div>
        )}
      </div>
    );
  };

  const modalBody = (
    <div className="flex flex-col flex-1 overflow-y-auto">

      {/* BARRA SUPERIOR DE ACCIONES RÁPIDAS DEL CANDIDATO */}
      <div className="bg-gradient-to-r from-slate-100 via-white to-slate-100 border-b border-slate-200 px-5 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#13322e] text-[#f5d085] flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
            <User className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase text-slate-900 tracking-wide">
                {buscadorNombre || 'Candidato'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#bc955c]/15 text-[#8c6b38] border border-[#bc955c]/30">
                Folio #{buscadorId}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                buscadorEstatus === 'I' 
                  ? 'bg-rose-100 text-rose-800 border-rose-200' 
                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}>
                {buscadorEstatus === 'I' ? 'Inhabilitado' : 'Activo'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Gestión directa de perfil curricular y solicitudes activas de empleo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleOpenProfile}
            className="px-3.5 py-1.5 bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#1b443e] hover:to-[#285c54] text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            title="Ver y editar perfil completo del candidato"
          >
            <User className="w-3.5 h-3.5 text-[#f5d085]" />
            <span>Perfil</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSolicitudModal(true)}
            className="px-3.5 py-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            title="Ver y gestionar la solicitud activa de empleo del candidato"
          >
            <FileCheck className="w-3.5 h-3.5 text-white" />
            <span>Solicitud</span>
          </button>
        </div>
      </div>

      {/* BANNER EXPEDIENTE INHABILITADO */}
          {buscadorEstatus === 'I' && (
            <div className="bg-rose-50 border-b border-rose-200 p-4 px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-950 animate-fade-in">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0 border border-rose-300">
                  <UserX className="w-4 h-4 text-rose-700" />
                </div>
                <div>
                  <span className="font-bold text-rose-900 uppercase tracking-wide block">
                    Expediente Inhabilitado • Seguimiento Concluido
                  </span>
                  <span className="text-[11px] text-rose-700">
                    El candidato no desea continuar recibiendo el servicio o se concluyó su seguimiento.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAperturaModal(true)}
                className="px-4 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <FolderOpen className="w-4 h-4 text-amber-300" />
                Apertura de Expediente
              </button>
            </div>
          )}

          {/* BARRA DE ACCIÓN: CITADOS PARA EVENTOS */}
          {fromCitadosEventos && (
            <div className="bg-amber-50/95 border-b border-amber-200 p-4 md:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="flex items-start md:items-center gap-2 text-amber-950 font-medium">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 md:mt-0" />
                <span>
                  <strong className="font-bold text-amber-900">Gestión de Citados para Eventos:</strong> Puede desactivar la solicitud vigente o inactivar al buscador.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isProcessingAction}
                  onClick={() => {
                    setConfirmActionType('DESACTIVAR_SOLICITUD');
                    setActionMotivo('Desactivación de solicitud vigente por atención de evento');
                  }}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Cerrar/desactivar la solicitud actual del candidato"
                >
                  <FileX className="w-3.5 h-3.5" />
                  Desactivar Solicitud Actual
                </button>
                <button
                  type="button"
                  disabled={isProcessingAction}
                  onClick={() => {
                    setConfirmActionType('INACTIVAR_BUSCADOR');
                    setActionMotivo('Buscador inactivado por seguimiento de evento');
                  }}
                  className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Inactivar registro de este buscador de empleo"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Inactivar Buscador
                </button>
                <button
                  type="button"
                  disabled={isProcessingAction}
                  onClick={() => {
                    setConfirmActionType('AMBAS');
                    setActionMotivo('Desactivación de solicitud e inactivación del buscador por evento');
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Desactivar la solicitud e inactivar al buscador en un solo paso"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Ambas Acciones
                </button>
              </div>
            </div>
          )}

          {/* CONFIRMACIÓN MODAL INTERNA PARA ACCIÓN */}
          {confirmActionType && (
            <div className="bg-amber-100/90 border-b border-amber-300 p-4 md:px-6 space-y-3 animate-fade-in text-slate-800">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider text-amber-950 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-700" />
                  Confirmar {confirmActionType === 'DESACTIVAR_SOLICITUD' ? 'Desactivación de Solicitud' : confirmActionType === 'INACTIVAR_BUSCADOR' ? 'Inactivación de Buscador' : 'Desactivación de Solicitud e Inactivación de Buscador'}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmActionType(null)}
                  className="text-slate-500 hover:text-slate-700 text-xs font-bold"
                >
                  Cancelar
                </button>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                  Motivo / Observación de la acción:
                </label>
                <input
                  type="text"
                  value={actionMotivo}
                  onChange={(e) => setActionMotivo(e.target.value)}
                  placeholder="Escriba el motivo de la acción..."
                  className="w-full text-xs p-2 bg-white rounded border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 font-medium"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmActionType(null)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-amber-200/50 rounded transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isProcessingAction}
                  onClick={handleExecuteAction}
                  className="px-4 py-1.5 bg-[#9f2241] hover:bg-[#801c3b] text-white text-xs font-bold uppercase tracking-wider rounded transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessingAction ? 'Procesando...' : 'Confirmar y Guardar'}
                </button>
              </div>
            </div>
          )}

          {/* NOTIFICACIÓN DE ÉXITO */}
          {actionSuccessMsg && (
            <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 flex items-center justify-between text-xs text-emerald-800 font-semibold animate-fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{actionSuccessMsg}</span>
              </div>
              <button onClick={() => setActionSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-950 text-xs underline font-bold cursor-pointer">
                Entendido
              </button>
            </div>
          )}

          <div className="p-6 overflow-y-auto flex-1 bg-slate-50 relative">
            {loading ? (
              <div className="flex justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
              </div>
            ) : error ? (
              <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200 font-semibold text-center shadow-sm">
                {error}
              </div>
            ) : items.length > 0 ? (
              <div className="relative border-l-2 border-slate-200 ml-3 md:ml-6 space-y-8 pb-4">
                {items.map((item, idx) => (
                  <div key={idx} className="relative pl-6 md:pl-8">
                    {/* Timeline Dot */}
                    <div className="absolute w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center -left-[17px] top-0 shadow-sm z-10">
                      {getIconForTipo(item.tipo)}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-md border ${getBadgeColor(item.tipo)}`}>
                            {item.tipo}
                          </span>
                          {item.origenAtencion && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                              <PhoneCall className="w-3 h-3 text-blue-500" />
                              {item.origenAtencion}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-slate-500">
                            {item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA' ? 'Fecha de seguimiento / llamada: ' : item.tipo.toUpperCase() === 'CITA' ? 'Fecha de atención: ' : ''}{formatDate(item.fecha)}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {item.tipo.toUpperCase() === 'POSTULACION' && item.cveAtencion && (
                            <button
                              type="button"
                              onClick={() => setPrintEnvioId(item.cveAtencion!)}
                              className="bg-white hover:bg-[#235b4e] text-slate-700 hover:text-white border border-slate-300 hover:border-[#235b4e] font-bold text-[10px] uppercase px-2.5 py-1.5 rounded transition-all shadow-xs flex items-center gap-1.5 cursor-pointer group/print"
                              title="Reimprimir Talón de Postulación"
                            >
                              <Printer className="w-3.5 h-3.5 text-[#235b4e] group-hover/print:text-white transition-colors" />
                              <span>Reimprimir Talón</span>
                            </button>
                          )}
                          {(item.tipo.toUpperCase() === 'CITA' || item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA') && item.cveAtencion && !item.estatus?.toUpperCase().includes('ELIMINAD') && (
                            <button
                              type="button"
                              onClick={() => handleEliminarCita(item.cveAtencion!)}
                              className="bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-rose-200 hover:border-rose-300 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                              title="Eliminar cita (marcar como eliminada)"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              <span>Eliminar Cita</span>
                            </button>
                          )}
                          {item.estatus && (
                            <span className={`text-xs font-bold px-2 py-1 rounded border ${
                              item.estatus.toUpperCase().includes('ELIMINAD')
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}>
                              {item.estatus.toUpperCase().includes('ELIMINAD') ? 'CITA ELIMINADA (Solo visible para Administrador)' : `Estatus: ${item.estatus}`}
                            </span>
                          )}
                        </div>
                      </div>

                      <p 
                        className="text-slate-700 whitespace-pre-wrap mt-3 text-sm leading-relaxed text-justify"
                        style={{ textAlign: 'justify' }}
                      >
                        {item.descripcion}
                      </p>

                      {renderOfferDetails(item)}
                      
                      {(item.consejeroGenerador || item.consejeroCita) && item.tipo.toUpperCase() !== 'PERFILAMIENTO_PSIC' && (
                        <div className="mt-4 pt-3 border-t border-slate-50 flex justify-end">
                          <p className="text-xs text-slate-400 italic font-medium">Generado por: {item.consejeroGenerador || item.consejeroCita}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500 font-medium">No se encontraron registros en el expediente.</p>
                <p className="text-sm text-slate-400 mt-1">Este buscador no tiene citas, postulaciones ni colocaciones registradas.</p>
              </div>
            )}
          </div>
          
    </div>
  );

  return (
    <>
      <InstitutionalModal
        isOpen={true}
        onClose={onClose}
        title="Expediente del Candidato"
        subtitle={buscadorNombre ? `${buscadorNombre} • Folio: #${buscadorId}` : `Folio: #${buscadorId}`}
        icon={<FileText className="w-5 h-5 text-[#f5d085]" />}
        isInline={inline}
        maxWidth="5xl"
        closeOnBackdropClick={false}
        footer={
          <>
            <div className="hidden sm:flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
              <span className="text-[#bc955c]">SIVILAB</span>
              <span>•</span>
              <span>Bitácora Oficial del Candidato</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              <button 
                type="button"
                onClick={handleOpenProfile} 
                className="px-3.5 py-2 bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#1b443e] hover:to-[#285c54] text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                title="Ver y editar el perfil curricular del candidato"
              >
                <User size={14} className="text-[#f5d085]" />
                <span>Perfil</span>
              </button>

              <button 
                type="button"
                onClick={() => setShowSolicitudModal(true)} 
                className="px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                title="Ver y gestionar la solicitud activa de empleo del candidato"
              >
                <FileCheck size={14} />
                <span>Solicitud</span>
              </button>

              {buscadorEstatus === 'I' ? (
                <button 
                  type="button"
                  onClick={() => setShowAperturaModal(true)} 
                  className="px-3.5 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  title="Reactivar el servicio mediante apertura formal de expediente"
                >
                  <FolderOpen size={14} className="text-amber-300" />
                  <span>Apertura</span>
                </button>
              ) : (
                <button 
                  type="button"
                  onClick={() => setShowInhabilitarModal(true)} 
                  className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-lg font-bold shadow-xs transition-all text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  title="Inhabilitar candidato y suspender seguimiento"
                >
                  <UserX size={14} />
                  <span>Inhabilitar</span>
                </button>
              )}

              <button 
                type="button"
                onClick={() => setShowRegistrarLlamada(true)} 
                className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                title="Registrar llamada realizada como atención libre en el expediente"
              >
                <PhoneCall size={14} />
                <span>Registrar Llamada</span>
              </button>
              <button 
                type="button"
                onClick={handleDownloadPDF} 
                disabled={isExporting || items.length === 0}
                className="px-3.5 py-2 bg-gradient-to-r from-[#bc955c] to-[#a37d45] hover:from-[#ab8449] hover:to-[#916b34] text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-xs uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border border-[#bc955c]"
              >
                {isExporting ? (
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div>
                ) : (
                  <Download size={14} />
                )}
                <span>{isExporting ? 'Generando...' : 'Descargar PDF'}</span>
              </button>
              <button 
                type="button"
                onClick={onClose} 
                className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-lg font-bold shadow-2xs border border-slate-300 transition-colors text-xs uppercase tracking-wider cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </>
        }
      >
        {modalBody}
      </InstitutionalModal>

      {/* MODAL SOLICITUD DEL CANDIDATO */}
      {showSolicitudModal && (
        <BuscadorSolicitudModal
          isOpen={true}
          isInline={false}
          onClose={() => setShowSolicitudModal(false)}
          token={token || ''}
          seekerId={buscadorId}
          seekerName={buscadorNombre}
          onSolicitudUpdated={() => {
            fetchData();
          }}
        />
      )}

      {/* MODAL PERFIL COMPLETO DEL CANDIDATO */}
      {showProfileModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-2xl shadow-2xl border border-gob-border max-w-5xl w-full flex flex-col h-[94vh] overflow-hidden">
            {/* Header del Perfil */}
            <div className="bg-gradient-to-r from-[#13322e] via-[#1e4a43] to-[#285c54] text-white p-4 sm:p-5 flex justify-between items-center border-b border-[#bc955c] shrink-0">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2.5 text-white drop-shadow-sm">
                    <User className="w-5 h-5 text-[#f5d085]" />
                    Perfil del Candidato: {buscadorNombre}
                  </h3>
                  <span className="bg-[#bc955c] text-white text-xs font-black px-3 py-1 rounded-md shadow-sm uppercase tracking-wider flex items-center gap-1.5 border border-white/40">
                    <span className="opacity-90">ID Buscador:</span>
                    <span className="text-white font-mono text-sm underline decoration-white/60 font-black">#{buscadorId}</span>
                  </span>
                </div>
                <p className="text-xs text-emerald-100 font-medium uppercase mt-1 tracking-wide">
                  Edición integral de datos personales, estudios, entorno socioeconómico y perfilamiento
                </p>
              </div>
              <button 
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 text-2xl font-bold cursor-pointer transition-colors ml-4 leading-none"
                title="Cerrar modal"
              >
                &times;
              </button>
            </div>

            {/* Contenido del Perfil */}
            <div className="flex-1 overflow-hidden flex flex-col p-4 md:p-6 pt-2">
              {loadingProfile ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 p-12">
                  <RefreshCw className="w-8 h-8 text-[#bc955c] animate-spin" />
                  <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Cargando perfil curricular...</p>
                </div>
              ) : profileFormData ? (
                <BuscadorProfileForm 
                  formData={profileFormData} 
                  setFormData={setProfileFormData} 
                  token={token}
                  isBuscadorView={false} 
                />
              ) : (
                <div className="p-8 text-center text-slate-500">
                  No se pudo cargar la información del perfil del candidato.
                </div>
              )}
            </div>

            {/* Footer del Perfil */}
            <div className="flex justify-end gap-3 pt-3 border-t border-gob-border shrink-0 px-4 md:px-6 pb-3 bg-slate-50">
              <button 
                type="button"
                onClick={() => setShowProfileModal(false)}
                disabled={isSavingProfile}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors uppercase cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button 
                type="button"
                disabled={isSavingProfile || loadingProfile}
                onClick={handleSaveProfile}
                className="px-6 py-2 bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#0d2320] hover:to-[#173d37] text-white rounded-lg font-bold shadow-md hover:shadow-lg transition-all text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSavingProfile ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#f5d085]" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-[#f5d085]" />
                    <span>Guardar Cambios</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRegistrarLlamada && (
        <RegistrarLlamadaExpedienteModal
          token={token}
          solicitanteId={buscadorId}
          candidatoNombre={buscadorNombre}
          onClose={() => setShowRegistrarLlamada(false)}
          onLlamadaRegistrada={() => {
            fetchData();
          }}
        />
      )}

      {showInhabilitarModal && (
        <InhabilitarExpedienteModal
          token={token}
          buscadorId={buscadorId}
          buscadorNombre={buscadorNombre}
          onClose={() => setShowInhabilitarModal(false)}
          onSuccess={() => {
            setBuscadorEstatus('I');
            if (onBuscadorStatusChanged) onBuscadorStatusChanged();
            fetchData();
          }}
        />
      )}

      {showAperturaModal && (
        <AperturaExpedienteModal
          token={token}
          buscadorId={buscadorId}
          buscadorNombre={buscadorNombre}
          onClose={() => setShowAperturaModal(false)}
          onSuccess={() => {
            setBuscadorEstatus('A');
            if (onBuscadorStatusChanged) onBuscadorStatusChanged();
            fetchData();
          }}
        />
      )}

      {/* Hidden layout for PDF Export (Uses purely inline styles to prevent html2canvas oklch crash wiping out styling) */}
      <div id="pdf-content-wrapper" style={{ display: 'none', position: 'absolute', top: 0, left: 0, zIndex: -100 }}>
        <div style={{ padding: '40px', fontFamily: 'sans-serif', backgroundColor: '#ffffff', color: '#1f2937', width: '800px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '4px solid #235b4e', paddingBottom: '20px', marginBottom: '30px' }}>
            {/* Logo Izquierdo */}
            <div style={{ width: '150px' }}>
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_izq.png`} 
                alt="Logo Izquierdo" 
                style={{ width: '100%', height: 'auto', display: 'block' }}
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
            
            {/* Textos Centrales */}
            <div style={{ flex: '1', textAlign: 'center', padding: '0 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {pdfHeaders.secretaria && <h2 style={{ fontSize: '16px', fontWeight: 'bold', textTransform: 'uppercase', color: '#235b4e', margin: '0 0 5px 0', lineHeight: '1.2' }}>{pdfHeaders.secretaria}</h2>}
              {pdfHeaders.dependencia && <h3 style={{ fontSize: '13px', fontWeight: '600', textTransform: 'uppercase', color: '#4b5563', margin: '0 0 5px 0', lineHeight: '1.2' }}>{pdfHeaders.dependencia}</h3>}
              {pdfHeaders.direccion && <h4 style={{ fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', color: '#6b7280', margin: '0 0 15px 0', lineHeight: '1.2' }}>{pdfHeaders.direccion}</h4>}
              
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e5e7eb', width: '100%' }}>
                <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', margin: '0 0 8px 0' }}>Expediente del Buscador</h1>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#4b5563', margin: '0 0 8px 0' }}>{buscadorNombre}</p>
                <div style={{ fontSize: '11px', fontWeight: '500', color: '#6b7280' }}>
                  Fecha de emisión: {new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })} | ID Sistema: {buscadorId}
                </div>
              </div>
            </div>

            {/* Logo Derecho */}
            <div style={{ width: '150px' }}>
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_der.png`} 
                alt="Logo Derecho" 
                style={{ width: '100%', height: 'auto', display: 'block' }}
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
          </div>

          {/* Content */}
          <div style={{ position: 'relative' }}>
            {items.map((item, idx) => (
              <div key={idx} style={{ position: 'relative', paddingBottom: '0.5rem', pageBreakInside: 'avoid' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #f3f4f6', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '0.875rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '0.25rem 0.75rem', borderRadius: '0.375rem', color: '#235b4e', backgroundColor: 'rgba(97, 18, 50, 0.1)' }}>
                      {item.tipo}
                    </span>
                    <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#6b7280' }}>
                      {formatDate(item.fecha)}
                    </span>
                  </div>
                  {item.estatus && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '0.25rem 0.75rem', borderRadius: '9999px', textTransform: 'uppercase', letterSpacing: '0.05em', backgroundColor: '#f3f4f6', color: '#4b5563' }}>
                      {item.estatus}
                    </span>
                  )}
                </div>
                
                <div style={{ padding: '0 0.5rem' }}>
                  <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: '#374151', textAlign: 'justify' }}>{item.descripcion}</p>
                  {renderPdfOfferDetails(item)}
                  {(item.consejeroGenerador || item.consejeroReporte || item.consejeroCita) && item.tipo.toUpperCase() !== 'PERFILAMIENTO_PSIC' && (
                    <div style={{ marginTop: '0.5rem', paddingTop: '0.25rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                      <p style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic', margin: 0 }}>
                        Generado por: {item.consejeroGenerador || item.consejeroReporte || item.consejeroCita}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {items.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2.5rem 0', color: '#6b7280' }}>
                No hay registros en el expediente.
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div style={{ marginTop: '4rem', paddingTop: '1.5rem', borderTop: '1px solid #e5e7eb', textAlign: 'center', fontSize: '0.75rem', color: '#9ca3af' }}>
            Este documento es de uso exclusivo y fue generado por SIVILAB - Sistema de Bolsa de Trabajo y Consejería.
          </div>
        </div>
      </div>

      {printEnvioId && (
        <TalonControlModal 
          envioId={printEnvioId} 
          onClose={() => setPrintEnvioId(null)} 
        />
      )}
    </>
  );
}
