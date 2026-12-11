import React, { useState, useEffect } from 'react';
import { Calendar, Briefcase, FileText, CheckCircle, Download, Building2, MapPin, DollarSign, Clock, X, MessageSquarePlus, Printer, PhoneCall, UserX, FolderOpen, AlertTriangle, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { toast } from 'sonner';
import { api } from '../services/api';
// @ts-ignore
import html2pdf from 'html2pdf.js';
import { TalonControlModal } from './TalonControlModal';
import RegistrarLlamadaExpedienteModal from './RegistrarLlamadaExpedienteModal';
import InhabilitarExpedienteModal from './InhabilitarExpedienteModal';
import AperturaExpedienteModal from './AperturaExpedienteModal';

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
  consejeroObservacion: string | null;
  consejeroGenerador?: string | null;
  cveAtencion?: number;
  cveVacante?: number;
  fechaObservacion?: string | null;
  horaObservacion?: string | null;
  origenAtencion?: string | null;
}

interface SeguimientoCandidatoProps {
  token: string;
  buscadorId: number;
  buscadorNombre: string;
  onOpenSeguimiento?: (candidato: any) => void;
}

export function SeguimientoCandidato({ token, buscadorId, buscadorNombre, onOpenSeguimiento }: SeguimientoCandidatoProps) {
  const stripHtml = (html: string) => {
    if (!html) return "";
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html.replace(/&nbsp;/g, ' ');
    return tmp.textContent || tmp.innerText || "";
  };
  const [items, setItems] = useState<ExpedienteItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [pdfHeaders, setPdfHeaders] = useState({ secretaria: '', dependencia: '', direccion: '' });
  const [showRegistrarLlamada, setShowRegistrarLlamada] = useState(false);
  const [showInhabilitarModal, setShowInhabilitarModal] = useState(false);
  const [showAperturaModal, setShowAperturaModal] = useState(false);
  const [candidatoPerfil, setCandidatoPerfil] = useState<any>(null);

  const [showLibreModal, setShowLibreModal] = useState(false);
  const [libreText, setLibreText] = useState('');
  const [isSavingLibre, setIsSavingLibre] = useState(false);
  const [printEnvioId, setPrintEnvioId] = useState<number | null>(null);

  const quillModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['clean']
    ]
  };

  const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [data, headers, perfil] = await Promise.all([
          api.getExpedienteBuscador(token, buscadorId),
          api.getPdfHeadersConfig(token).catch(() => null),
          api.getBuscadorProfileById(token, buscadorId).catch(() => null)
        ]);
        
        setItems(data || []);
        if (perfil) {
          setCandidatoPerfil(perfil);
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
        setError(err.message || 'Error al cargar el seguimiento del candidato.');
      } finally {
        setLoading(false);
      }
    };
  useEffect(() => {
    if (buscadorId > 0) {
      fetchData();
    }
  }, [token, buscadorId]);

  const handleSaveLibre = async () => {
    const lastCita = items.find(i => i.cveAtencion && (i.tipo.toUpperCase() === 'CITA' || i.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA'));
    if (!lastCita || !lastCita.cveAtencion) {
      toast.error('No se encontró una atención o cita reciente para anclar el seguimiento.');
      return;
    }
    if (!libreText || libreText === '<p><br></p>') {
      toast.warning('Por favor, escribe una observación.');
      return;
    }

    setIsSavingLibre(true);
    try {
      const cleanText = libreText.replace(/<[^>]*>/g, '').trim();
      const payloadText = `[SEGUIMIENTO DE CITA - SEGUIMIENTO LIBRE]: ${cleanText || libreText}`;
      await api.addObservacionCita(token, lastCita.cveAtencion, { observacion: payloadText });
      toast.success('Seguimiento guardado exitosamente anclado a la última cita.');
      setShowLibreModal(false);
      setLibreText('');
      await fetchData();
    } catch (err) {
      console.error(err);
      toast.error('Error al guardar el seguimiento.');
    } finally {
      setIsSavingLibre(false);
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
        await fetchData();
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
    return new Date(dateString).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });
  };

  const handleDownloadPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('pdf-content-wrapper');
      
      const opt = {
        margin:       15,
        filename:     `Seguimiento_${buscadorNombre.replace(/ /g, '_')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
        jsPDF:        { unit: 'mm', format: 'letter', orientation: 'portrait' }
      };

      if (element) {
        element.style.display = 'block';
        await html2pdf().set(opt).from(element).save();
        element.style.display = 'none';
      }
    } catch (e) {
      console.error("Error generating PDF:", e);
    } finally {
      setIsExporting(false);
    }
  };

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
          {item.consejeroCita && (
            <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Atendió ({labelTipo})</span>
              <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>{item.consejeroCita}</span>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', width: 'calc(33.33% - 0.75rem)' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600', color: '#64748b' }}>Observación por</span>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#1e293b' }}>
              {item.consejeroObservacion || item.consejeroCita || 'Personal SIVILAB'}
            </span>
          </div>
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

  const postulaciones = items.filter(item => {
    const tipo = (item.tipo || '').toUpperCase();
    return tipo === 'POSTULACION' || tipo === 'COLOCACION';
  });
  const lastCita = items.find(item => item.tipo.toUpperCase() === 'CITA');

  return (
    <div className="flex flex-col gap-6">
      {/* 1. SECCION DE OFERTAS VINCULADAS/POSTULADAS */}
      {!loading && !error && (
        <div className="bg-slate-50/50 p-1 md:p-6 rounded-2xl border border-slate-100 shadow-sm animate-fade-in">
          <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#235b4e] uppercase tracking-wider flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#bc955c]" />
                Ofertas Vinculadas / Postuladas
              </h3>
              <p className="text-sm text-slate-500 font-medium mt-1">
                Ofertas de empleo a las que el candidato ha sido vinculado o postulado
              </p>
            </div>
            {lastCita && (
              <button 
                onClick={() => setShowLibreModal(true)}
                className="bg-[#235b4e] text-white px-4 py-2 rounded-md font-bold text-xs uppercase tracking-wider hover:bg-[#821843] transition-colors flex items-center gap-2 shadow-sm"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Seguimiento Libre
              </button>
            )}
          </div>
          
          {/* Modal Inline Seguimiento Libre */}
          {showLibreModal && (
            <div className="mb-8 p-5 bg-white border-2 border-[#bc955c] rounded-xl shadow-md animate-fade-in relative">
              <button onClick={() => setShowLibreModal(false)} className="absolute top-3 right-3 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
              <h4 className="text-sm font-bold text-[#235b4e] uppercase tracking-wider mb-3">Registrar Seguimiento a Última Cita</h4>
              <div className="mb-4">
                <ReactQuill 
                  theme="snow"
                  value={libreText}
                  onChange={setLibreText}
                  modules={quillModules}
                  placeholder="Escribe el seguimiento o reporte del candidato aquí..."
                  className="bg-white [&_.ql-editor]:min-h-[120px] [&_.ql-editor]:text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button 
                  onClick={handleSaveLibre}
                  disabled={isSavingLibre}
                  className="bg-[#bc955c] hover:bg-[#a07c4c] text-white px-5 py-2 rounded font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingLibre ? 'Guardando...' : 'Guardar Seguimiento'}
                </button>
              </div>
            </div>
          )}
          
          {postulaciones.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {postulaciones.map((post, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-all hover:border-[#bc955c] relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-[#235b4e] to-[#bc955c]"></div>
                  
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <h4 className="font-extrabold text-[#13322e] text-sm uppercase mb-1 group-hover:text-[#235b4e] transition-colors">{post.puestoOfrecido || 'Puesto no especificado'}</h4>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-3 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="uppercase">{post.empresaNombre || 'Empresa Confidencial'}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${post.estatus === 'Rechazado' ? 'bg-red-50 text-red-700 border-red-200' : post.estatus === 'Colocado' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : post.estatus === 'Cancelado' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                        {post.estatus || 'En Proceso'}
                      </span>
                      
                      <div className="flex items-center gap-1.5 mt-1">
                        {post.cveAtencion && (
                          <button 
                            type="button"
                            onClick={() => setPrintEnvioId(post.cveAtencion!)}
                            className="bg-white hover:bg-[#235b4e] text-slate-700 hover:text-white border border-slate-300 hover:border-[#235b4e] font-bold text-[9px] uppercase px-2.5 py-1.5 rounded transition-all shadow-xs flex items-center gap-1 cursor-pointer group/print"
                            title="Imprimir Talón de Postulación"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#235b4e] group-hover/print:text-white transition-colors" />
                            <span>Imprimir Talón</span>
                          </button>
                        )}

                        {onOpenSeguimiento && post.cveVacante && (
                          <button 
                            onClick={() => onOpenSeguimiento({
                              buscador: { id: buscadorId, nombre: buscadorNombre },
                              vacante: { id: post.cveVacante },
                              cveEnvio: post.cveAtencion,
                              colocado: post.estatus === 'Colocado' ? 'S' : 'N',
                              status: post.estatus === 'Colocado' ? 4 : post.estatus === 'Rechazado' ? 3 : post.estatus === 'Cancelado' ? 5 : 2,
                              fechaRechazo: post.fechaRechazo
                            })}
                            className="bg-white border border-[#bc955c] hover:bg-[#bc955c] hover:text-white text-[#bc955c] font-bold text-[9px] uppercase px-3 py-1.5 rounded transition-colors shadow-xs cursor-pointer"
                          >
                            Seguimiento
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-2 pt-3 border-t border-slate-100">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-0.5">Fecha de Vinculación</span>
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {post.fechaEnvio ? formatDate(post.fechaEnvio).split(',')[0] : 'Desconocida'}
                      </span>
                    </div>
                    {post.sueldo !== null && post.sueldo !== undefined && (
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-0.5">Sueldo Ofrecido</span>
                        <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                          <DollarSign className="w-3 h-3" />
                          {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(post.sueldo)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center bg-white border border-slate-200 border-dashed rounded-xl p-8 shadow-sm">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium text-sm">Este candidato no tiene ofertas vinculadas o postuladas registradas aún.</p>
            </div>
          )}
        </div>
      )}

      {/* 2. HISTORIAL DE SEGUIMIENTO (LÍNEA DE TIEMPO) */}
      <div className="bg-slate-50/50 p-1 md:p-6 rounded-2xl border border-slate-100 shadow-sm">
      <div className="flex justify-between items-center mb-8 border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-lg font-bold text-[#13322e] uppercase tracking-wider">Historial de Seguimiento</h3>
          <p className="text-sm text-slate-500 font-medium mt-1">Bitácora de atenciones y progreso de {buscadorNombre}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Botón Inhabilitar o Apertura de Expediente */}
          {(candidatoPerfil?.estatus === 'I' || candidatoPerfil?.statusAlta === 'I') ? (
            <button 
              type="button"
              onClick={() => setShowAperturaModal(true)} 
              className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              title="Reactivar el expediente de este candidato"
            >
              <FolderOpen size={13} />
              <span>Apertura de Expediente</span>
            </button>
          ) : (
            <button 
              type="button"
              onClick={() => setShowInhabilitarModal(true)} 
              className="px-3.5 py-2 bg-white border border-amber-300 hover:bg-amber-50 text-amber-800 rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              title="Inhabilitar candidato y concluir seguimiento por desinterés momentáneo"
            >
              <UserX size={13} />
              <span>Inhabilitar</span>
            </button>
          )}

          <button 
            type="button"
            onClick={() => setShowRegistrarLlamada(true)} 
            className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg font-bold shadow-xs hover:shadow-sm transition-all text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            title="Registrar llamada realizada como atención libre en el expediente"
          >
            <PhoneCall size={13} />
            <span>Registrar Llamada</span>
          </button>
          <button 
            onClick={handleDownloadPDF} 
            disabled={isExporting || items.length === 0}
            className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-bold uppercase tracking-wider shadow-sm transition-colors text-[10px] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isExporting ? (
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-slate-700"></div>
            ) : (
              <Download size={14} />
            )}
            {isExporting ? 'Generando PDF...' : 'Exportar PDF'}
          </button>
        </div>
      </div>

      {/* Banner de Expediente Inhabilitado */}
      {(candidatoPerfil?.estatus === 'I' || candidatoPerfil?.statusAlta === 'I') && (
        <div className="mb-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                Expediente Inhabilitado • Seguimiento Concluido
              </h4>
              <p className="text-[11px] text-amber-700 mt-0.5">
                El candidato indicó no tener interés en seguir recibiendo el servicio por el momento. No llamar ni continuar seguimiento activo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAperturaModal(true)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow hover:shadow-md transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
          >
            <FolderOpen size={14} />
            Apertura de Expediente
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200 font-semibold text-center shadow-sm my-6">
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
                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${getBadgeColor(item.tipo)}`}>
                      {item.tipo}
                    </span>
                    {item.origenAtencion && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                        <PhoneCall className="w-3 h-3 text-blue-500" />
                        {item.origenAtencion}
                      </span>
                    )}
                    <span className="text-sm font-semibold text-slate-500">
                      {item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA' ? 'Fecha de seguimiento / llamada: ' : item.tipo.toUpperCase() === 'CITA' ? 'Fecha de atención: ' : ''}{formatDate(item.fecha)}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {(item.tipo.toUpperCase() === 'CITA' || item.tipo.toUpperCase() === 'SEGUIMIENTO DE CITA') && item.cveAtencion && !item.estatus?.toUpperCase().includes('ELIMINAD') && (
                      <button
                        type="button"
                        onClick={() => handleEliminarCita(item.cveAtencion!)}
                        className="bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-rose-200 hover:border-rose-300 font-bold text-[9px] uppercase px-2 py-1 rounded transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                        title="Eliminar cita (marcar como eliminada)"
                      >
                        <Trash2 className="w-3 h-3 text-rose-500" />
                        <span>Eliminar Cita</span>
                      </button>
                    )}
                    {item.estatus && (
                      <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded border ${
                        item.estatus.toUpperCase().includes('ELIMINAD')
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {item.estatus.toUpperCase().includes('ELIMINAD') ? 'CITA ELIMINADA (Solo visible para Administrador)' : `Estatus: ${item.estatus}`}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-slate-700 whitespace-pre-wrap mt-3 text-sm leading-relaxed break-words overflow-wrap-anywhere prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: item.descripcion ? item.descripcion.replace(/&nbsp;/g, " ") : "" }}></p>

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
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white rounded-xl border border-slate-100">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <p className="text-slate-600 font-bold text-base">No hay registros de seguimiento.</p>
          <p className="text-sm text-slate-400 mt-1 max-w-md">Este candidato aún no tiene citas, postulaciones ni colocaciones registradas en su historial.</p>
        </div>
      )}

      {/* Hidden layout for PDF Export */}
      <div id="pdf-content-wrapper" style={{ display: 'none' }}>
        <div style={{ padding: '2.5rem', fontFamily: 'sans-serif', backgroundColor: '#ffffff', color: '#1f2937' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '4px solid #235b4e', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
            <div style={{ width: '120px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_izq.png`} 
                alt="Logo Izquierdo" 
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
            
            <div style={{ flex: '1', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              {pdfHeaders.secretaria && <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.025em', color: '#235b4e', margin: '0' }}>{pdfHeaders.secretaria}</h2>}
              {pdfHeaders.dependencia && <h3 style={{ fontSize: '0.875rem', fontWeight: '600', textTransform: 'uppercase', color: '#4b5563', margin: '0' }}>{pdfHeaders.dependencia}</h3>}
              {pdfHeaders.direccion && <h4 style={{ fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b7280', margin: '0' }}>{pdfHeaders.direccion}</h4>}
              
              <div style={{ marginTop: '1rem', paddingTop: '0.5rem', borderTop: '1px solid #e5e7eb', width: '100%' }}>
                <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', letterSpacing: '-0.015em', color: '#111827', margin: '0' }}>Seguimiento del Candidato</h1>
                <p style={{ fontSize: '0.875rem', fontWeight: '500', marginTop: '0.25rem', color: '#4b5563', margin: '0' }}>{buscadorNombre}</p>
                <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', fontWeight: '500', color: '#6b7280' }}>
                  Fecha de emisión: {new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })} | ID Sistema: {buscadorId}
                </div>
              </div>
            </div>

            <div style={{ width: '120px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_der.png`} 
                alt="Logo Derecho" 
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
          </div>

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
                  <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: '#374151' }} dangerouslySetInnerHTML={{ __html: item.descripcion ? item.descripcion.replace(/&nbsp;/g, " ") : "" }}></p>
                  {renderPdfOfferDetails(item)}
                </div>
              </div>
            ))}

            {items.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2.5rem 0', color: '#6b7280' }}>
                No hay registros de seguimiento.
              </div>
            )}
          </div>
          
          <div style={{ marginTop: '4rem', paddingTop: '1.5rem', borderTop: '1px solid #e5e7eb', textAlign: 'center', fontSize: '0.75rem', color: '#9ca3af' }}>
            Este documento es de uso exclusivo y fue generado por SIVILAB - Sistema de Bolsa de Trabajo y Consejería.
          </div>
        </div>
      </div>
    </div>

    {printEnvioId && (
      <TalonControlModal 
        envioId={printEnvioId} 
        onClose={() => setPrintEnvioId(null)} 
      />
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
          solicitanteId={buscadorId}
          buscadorId={buscadorId}
          candidatoNombre={buscadorNombre}
          buscadorNombre={buscadorNombre}
          candidatoCurp={candidatoPerfil?.curp}
          candidatoTelefono={candidatoPerfil?.telefono}
          candidatoEmail={candidatoPerfil?.email}
          onClose={() => setShowInhabilitarModal(false)}
          onInhabilitado={async () => {
            await fetchData();
            toast.success('Expediente inhabilitado y seguimiento concluido.');
          }}
        />
      )}

      {showAperturaModal && (
        <AperturaExpedienteModal
          token={token}
          solicitanteId={buscadorId}
          buscadorId={buscadorId}
          candidatoNombre={buscadorNombre}
          buscadorNombre={buscadorNombre}
          candidatoCurp={candidatoPerfil?.curp}
          candidatoTelefono={candidatoPerfil?.telefono}
          candidatoEmail={candidatoPerfil?.email}
          onClose={() => setShowAperturaModal(false)}
          onExpedienteAbierto={async () => {
            await fetchData();
            toast.success('Expediente reactivado con apertura formal.');
          }}
        />
      )}
    </div>
  );
}


