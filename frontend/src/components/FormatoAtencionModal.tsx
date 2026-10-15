import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { Printer, Download, X, FileText, CheckCircle, User, Calendar, Clock, Building2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
// @ts-ignore
import html2pdf from 'html2pdf.js';

export interface FormatoAtencionData {
  cveAtencion?: number | string;
  fecha?: string;
  hora?: string;
  observacion?: string;
  consejero?: string;
  consejeroCargo?: string;
  // Buscador / Candidato
  buscadorId?: number;
  buscadorNombre?: string;
  curp?: string;
  folio?: string;
  telefono?: string;
  email?: string;
  unidadOperativa?: string;
  tipoCita?: string;
  programa?: string;
  estatusCita?: string;
}

interface FormatoAtencionModalProps {
  token: string;
  isOpen: boolean;
  onClose: () => void;
  data: FormatoAtencionData | null;
}

export const formatOficinaRegional = (oficina?: string): string => {
  if (!oficina) return '';
  const trimmed = oficina.trim();
  if (/^oficina\s+regional/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^unidad\s+regional/i.test(trimmed)) {
    return trimmed.replace(/^unidad\s+regional/i, 'OFICINA REGIONAL').toUpperCase();
  }
  if (/^unidad\s+central/i.test(trimmed)) {
    return 'OFICINA CENTRAL ' + trimmed.replace(/^unidad\s+central/i, '').trim().toUpperCase();
  }
  if (/^oficina/i.test(trimmed)) {
    return ('OFICINA REGIONAL ' + trimmed.replace(/^oficina/i, '')).replace(/\s+/g, ' ').trim().toUpperCase();
  }
  return `OFICINA REGIONAL ${trimmed}`.toUpperCase();
};

export const FormatoAtencionModal: React.FC<FormatoAtencionModalProps> = ({
  token,
  isOpen,
  onClose,
  data
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [config, setConfig] = useState<{
    secretaria: string;
    dependencia: string;
    direccion: string;
    parrafo: string;
  }>({
    secretaria: 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO',
    dependencia: 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS',
    direccion: 'DIRECCIÓN DE VINCULACIÓN LABORAL',
    parrafo: 'El Servicio Nacional de Empleo Chiapas, a través de la Dirección de Vinculación Laboral y sus Unidades Regionales, hace constar que la persona buscadora de empleo señalada en el presente documento acudió a las instalaciones correspondientes para recibir atención, orientación ocupacional y seguimiento integral en su vinculación e inserción al mercado laboral formal, de conformidad con los lineamientos institucionales y normatividad vigente.'
  });
  const [loadingConfig, setLoadingConfig] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoadingConfig(true);
      api.getFormatoAtencionConfig(token)
        .then(res => {
          if (res) {
            setConfig({
              secretaria: res.secretaria || 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO',
              dependencia: res.dependencia || 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS',
              direccion: res.direccion || 'DIRECCIÓN DE VINCULACIÓN LABORAL',
              parrafo: res.parrafo || 'El Servicio Nacional de Empleo Chiapas, a través de la Dirección de Vinculación Laboral y sus Unidades Regionales, hace constar que la persona buscadora de empleo señalada en el presente documento acudió a las instalaciones correspondientes para recibir atención, orientación ocupacional y seguimiento integral en su vinculación e inserción al mercado laboral formal, de conformidad con los lineamientos institucionales y normatividad vigente.'
            });
          }
        })
        .catch(err => {
          console.error("Error al cargar configuración de formato de atención:", err);
        })
        .finally(() => setLoadingConfig(false));
    }
  }, [isOpen, token]);

  if (!isOpen || !data) return null;

  const formatDateDisplay = (dateStr?: string) => {
    if (!dateStr) return new Date().toLocaleDateString('es-MX', { dateStyle: 'long' });
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('es-MX', { dateStyle: 'long' });
    } catch {
      return dateStr;
    }
  };

  const getPdfOptions = () => ({
    margin: [6, 8, 6, 8], // mm (Top, Right, Bottom, Left)
    filename: `Formato_Atencion_CITA_${data?.cveAtencion || data?.folio || '001'}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true, 
      logging: false,
      scrollY: 0,
      onclone: (clonedDoc: Document) => {
        // 1. Inyectar regla global que neutraliza los border-color y outline oklch de Tailwind v4
        const style = clonedDoc.createElement('style');
        style.innerHTML = `
          *, *::before, *::after {
            border-color: #e2e8f0 !important;
            outline-color: transparent !important;
          }
        `;
        clonedDoc.head.appendChild(style);

        // 2. Convertir cualquier valor oklch residual que el navegador haya calculado
        const canvas = clonedDoc.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const toRgb = (val: string): string => {
          if (!val || !val.includes('oklch')) return val;
          if (ctx) {
            try {
              ctx.fillStyle = val;
              return ctx.fillStyle;
            } catch {
              return '#1e293b';
            }
          }
          return '#1e293b';
        };

        const colorProps = [
          'color',
          'backgroundColor',
          'borderTopColor',
          'borderRightColor',
          'borderBottomColor',
          'borderLeftColor',
          'outlineColor'
        ] as const;

        const allNodes = clonedDoc.querySelectorAll<HTMLElement>('*');
        allNodes.forEach((node) => {
          const comp = window.getComputedStyle(node);
          colorProps.forEach((prop) => {
            const v = comp[prop];
            if (v && typeof v === 'string' && v.includes('oklch')) {
              node.style[prop] = toRgb(v);
            }
          });
        });
      }
    },
    jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  });

  // Exportar / Descargar PDF directamente con html2pdf.js
  const handleDownloadPDF = async () => {
    const element = contentRef.current || document.getElementById('formato-atencion-print-sheet');
    if (!element) return;

    setIsExporting(true);
    toast.info('Generando documento PDF oficial...');

    try {
      const opt = getPdfOptions();
      await html2pdf().set(opt).from(element).save();
      toast.success('Formato de atención descargado en PDF (1 página).');
    } catch (err) {
      console.error('Error al generar PDF con html2pdf:', err);
      toast.error('Ocurrió un error al generar el archivo PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  // Impresión mediante la librería html2pdf.js: genera el binario exacto de 1 sola hoja y lo manda a imprimir
  const handlePrint = async () => {
    const element = contentRef.current || document.getElementById('formato-atencion-print-sheet');
    if (!element) {
      window.print();
      return;
    }

    setIsExporting(true);
    toast.info('Preparando impresión del PDF...');

    try {
      const opt = getPdfOptions();
      const worker = html2pdf().set(opt).from(element);
      const pdf = await worker.toPdf().get('pdf');
      const blobUrl = pdf.output('bloburl');

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.visibility = 'hidden';
      iframe.src = blobUrl;
      document.body.appendChild(iframe);

      iframe.onload = () => {
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch (e) {
            window.open(blobUrl, '_blank');
          }
          setTimeout(() => {
            if (iframe.parentNode) {
              document.body.removeChild(iframe);
            }
          }, 6000);
        }, 300);
      };
    } catch (err) {
      console.error("Error al preparar impresión con html2pdf:", err);
      toast.error('Error al generar vista previa. Descargando PDF...');
      handleDownloadPDF();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      {/* Estilos de respaldo por si el usuario presiona Ctrl + P directamente en la ventana */}
      <style>{`
        @media print {
          @page {
            size: letter portrait;
            margin: 0.5cm 0.7cm;
          }
          *, *::before, *::after {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          html, body {
            height: 100% !important;
            max-height: 100% !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          body * {
            visibility: hidden !important;
          }
          #formato-atencion-print-sheet, #formato-atencion-print-sheet * {
            visibility: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #formato-atencion-print-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: auto !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal Wrapper */}
      <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto text-left animate-fade-in no-print-wrapper">
        
        {/* Top Modal Controls (Oculto en Impresión) */}
        <div className="bg-slate-800/90 px-6 py-3.5 border-b border-slate-700 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#611232]/30 border border-[#611232]/50 flex items-center justify-center text-[#d48b9f]">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Formato Oficial de Atención de Cita</h2>
              <p className="text-[11px] text-slate-400">Constancia individual de la cita de atención (1 sola página oficial).</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="bg-[#611232] hover:bg-[#7e1741] text-white px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
              title="Descargar archivo PDF oficial (1 página)"
            >
              {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Descargar PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isExporting}
              className="bg-slate-700 hover:bg-slate-600 text-white px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
              title="Imprimir formato oficial (1 página)"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer ml-1"
              title="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Preview Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/60 flex justify-center">
          
          {/* Printable White Sheet (Compacto para encajar en 1 sola hoja Carta) */}
          <div 
            id="formato-atencion-print-sheet" 
            ref={contentRef}
            className="w-full max-w-[800px] shadow-2xl p-6 sm:p-8 rounded-lg border flex flex-col justify-between font-sans"
            style={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              borderColor: '#e2e8f0',
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact'
            }}
          >
            <div>
              {/* 1. Encabezado Institucional (Logos y Dependencias) */}
              <div 
                className="flex items-center justify-between pb-3 gap-3"
                style={{ borderBottom: '3px solid #611232' }}
              >
                {/* Logo Izquierdo */}
                <div className="w-28 sm:w-36 shrink-0 flex items-center justify-start">
                  <img
                    src={`${api.assetsUrl}/uploads/logos/logo_izq.png`}
                    crossOrigin="anonymous"
                    alt="Logo Gobierno de Chiapas"
                    className="max-h-12 w-auto object-contain block"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>

                {/* Textos Centrales de Dependencia */}
                <div className="flex-1 text-center px-1">
                  <h1 
                    className="text-xs sm:text-[13px] font-extrabold uppercase tracking-tight leading-tight"
                    style={{ color: '#611232' }}
                  >
                    {config.secretaria || 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO'}
                  </h1>
                  <h2 
                    className="text-[10px] sm:text-[11px] font-bold uppercase mt-0.5 leading-tight"
                    style={{ color: '#334155' }}
                  >
                    {config.dependencia || 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS'}
                  </h2>
                  <h3 
                    className="text-[9px] sm:text-[10px] font-semibold uppercase mt-0.5 leading-tight"
                    style={{ color: '#475569' }}
                  >
                    {config.direccion || 'DIRECCIÓN DE VINCULACIÓN LABORAL'}
                  </h3>
                  {data.unidadOperativa && (
                    <h4 
                      className="text-[9px] sm:text-[10px] font-black uppercase mt-0.5 leading-tight tracking-wider"
                      style={{ color: '#611232' }}
                    >
                      {formatOficinaRegional(data.unidadOperativa)}
                    </h4>
                  )}
                </div>

                {/* Logo Derecho */}
                <div className="w-28 sm:w-36 shrink-0 flex items-center justify-end">
                  <img
                    src={`${api.assetsUrl}/uploads/logos/logo_der.png`}
                    crossOrigin="anonymous"
                    alt="Logo SNE Chiapas"
                    className="max-h-12 w-auto object-contain block"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>

              {/* 2. Título Oficial del Documento */}
              <div className="text-center my-3">
                <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-1.5">
                  <div 
                    className="border px-3 py-0.5 rounded-full"
                    style={{
                      backgroundColor: 'rgba(97, 18, 50, 0.08)',
                      borderColor: 'rgba(97, 18, 50, 0.3)'
                    }}
                  >
                    <span 
                      className="text-[10px] font-mono font-bold uppercase tracking-widest"
                      style={{ color: '#611232' }}
                    >
                      NO. DE CITA: CITA-{data.cveAtencion || data.folio || '001'}
                    </span>
                  </div>
                  {(data.tipoCita || data.programa) && (
                    <div 
                      className="border px-3 py-0.5 rounded-full"
                      style={{
                        backgroundColor: '#f1f5f9',
                        borderColor: '#cbd5e1'
                      }}
                    >
                      <span 
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: '#334155' }}
                      >
                        {data.tipoCita || data.programa}
                      </span>
                    </div>
                  )}
                </div>
                <h2 
                  className="text-lg sm:text-xl font-black uppercase tracking-wider font-serif"
                  style={{ color: '#611232' }}
                >
                  FORMATO DE ATENCIÓN
                </h2>
                <p 
                  className="text-[11px] mt-0.5 font-medium"
                  style={{ color: '#64748b' }}
                >
                  Constancia individual de la cita de atención ciudadana • Fecha: <span className="font-bold" style={{ color: '#334155' }}>{formatDateDisplay(data.fecha)}</span>
                </p>
              </div>

              {/* 3. Primer Párrafo Configurable desde el Módulo Administrador */}
              <div 
                className="p-3 rounded-r-lg mb-3 text-justify"
                style={{
                  backgroundColor: '#f8fafc',
                  borderLeft: '4px solid #611232'
                }}
              >
                <p 
                  className="text-[11px] sm:text-xs leading-relaxed"
                  style={{ color: '#334155' }}
                >
                  {config.parrafo}
                </p>
              </div>

              {/* 4. Datos del Candidato / Buscador de Empleo */}
              <div 
                className="mb-3 rounded-lg overflow-hidden border"
                style={{ borderColor: '#e2e8f0' }}
              >
                <div 
                  className="px-3.5 py-1.5 flex items-center justify-between"
                  style={{
                    backgroundColor: '#611232',
                    color: '#ffffff'
                  }}
                >
                  <span 
                    className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                    style={{ color: '#ffffff' }}
                  >
                    <User className="w-3.5 h-3.5" style={{ color: '#ffffff' }} />
                    Datos de la Persona Atendida
                  </span>
                  {data.folio && (
                    <span 
                      className="text-[9px] font-mono font-bold px-2 py-0.5 rounded"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff' }}
                    >
                      {data.folio}
                    </span>
                  )}
                </div>

                <div 
                  className="p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  <div>
                    <span 
                      className="text-[9px] font-bold uppercase block"
                      style={{ color: '#94a3b8' }}
                    >
                      Nombre Completo
                    </span>
                    <span 
                      className="font-bold text-xs block mt-0.5"
                      style={{ color: '#1e293b' }}
                    >
                      {data.buscadorNombre || 'No especificado'}
                    </span>
                  </div>

                  <div>
                    <span 
                      className="text-[9px] font-bold uppercase block"
                      style={{ color: '#94a3b8' }}
                    >
                      CURP
                    </span>
                    <span 
                      className="font-mono font-bold block mt-0.5"
                      style={{ color: '#334155' }}
                    >
                      {data.curp || 'No registrada'}
                    </span>
                  </div>

                  <div>
                    <span 
                      className="text-[9px] font-bold uppercase block"
                      style={{ color: '#94a3b8' }}
                    >
                      Teléfono de Contacto
                    </span>
                    <span 
                      className="font-medium block mt-0.5"
                      style={{ color: '#334155' }}
                    >
                      {data.telefono || 'Sin registrar'}
                    </span>
                  </div>

                  {data.email && (
                    <div className="sm:col-span-2">
                      <span 
                        className="text-[9px] font-bold uppercase block"
                        style={{ color: '#94a3b8' }}
                      >
                        Correo Electrónico
                      </span>
                      <span 
                        className="font-medium block mt-0.5"
                        style={{ color: '#334155' }}
                      >
                        {data.email}
                      </span>
                    </div>
                  )}

                  {data.unidadOperativa && (
                    <div>
                      <span 
                        className="text-[9px] font-bold uppercase block"
                        style={{ color: '#94a3b8' }}
                      >
                        Unidad de Atención
                      </span>
                      <span 
                        className="font-semibold block mt-0.5"
                        style={{ color: '#611232' }}
                      >
                        {formatOficinaRegional(data.unidadOperativa)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Sección de la Observación de la Cita de Atención en Cuestión */}
              <div 
                className="mb-3 rounded-lg overflow-hidden border"
                style={{ borderColor: '#e2e8f0' }}
              >
                <div 
                  className="px-3.5 py-1.5 flex items-center justify-between"
                  style={{
                    backgroundColor: '#1e293b',
                    color: '#ffffff'
                  }}
                >
                  <span 
                    className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                    style={{ color: '#ffffff' }}
                  >
                    <FileText className="w-3.5 h-3.5" style={{ color: '#cbd5e1' }} />
                    Observación de la Cita de Atención en Cuestión
                  </span>
                  <div 
                    className="flex items-center gap-3 text-[9px] font-mono"
                    style={{ color: '#cbd5e1' }}
                  >
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" style={{ color: '#cbd5e1' }} />
                      {formatDateDisplay(data.fecha)}
                    </span>
                    {data.hora && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" style={{ color: '#cbd5e1' }} />
                        {data.hora}
                      </span>
                    )}
                  </div>
                </div>

                <div 
                  className="p-3.5 space-y-3"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  {/* Fila de Metadatos de la Cita */}
                  <div 
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2"
                    style={{ borderBottom: '1px solid #f1f5f9' }}
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="p-1.5 rounded-lg border"
                        style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0', color: '#64748b' }}
                      >
                        <Clock className="w-3.5 h-3.5" style={{ color: '#64748b' }} />
                      </div>
                      <div>
                        <span 
                          className="text-[9px] font-bold uppercase block"
                          style={{ color: '#94a3b8' }}
                        >
                          Fecha y Hora de la Cita
                        </span>
                        <span 
                          className="font-semibold text-[11px]"
                          style={{ color: '#1e293b' }}
                        >
                          {formatDateDisplay(data.fecha)} {data.hora ? ` a las ${data.hora}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div 
                        className="p-1.5 rounded-lg border"
                        style={{
                          backgroundColor: 'rgba(97, 18, 50, 0.08)',
                          borderColor: 'rgba(97, 18, 50, 0.2)',
                          color: '#611232'
                        }}
                      >
                        <User className="w-3.5 h-3.5" style={{ color: '#611232' }} />
                      </div>
                      <div>
                        <span 
                          className="text-[9px] font-bold uppercase block"
                          style={{ color: '#94a3b8' }}
                        >
                          Consejero(a) que Atendió
                        </span>
                        <span 
                          className="font-bold text-[11px]"
                          style={{ color: '#611232' }}
                        >
                          {data.consejero || 'Personal de Consejería Laboral SNE'}
                        </span>
                        {data.consejeroCargo && (
                          <span 
                            className="text-[9px] block"
                            style={{ color: '#64748b' }}
                          >
                            {data.consejeroCargo}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Observación / Notas Textuales de la Cita */}
                  <div>
                    <span 
                      className="text-[9px] font-bold uppercase tracking-wider block mb-1"
                      style={{ color: '#64748b' }}
                    >
                      Observación / Acuerdos y Seguimiento Registrado en Esta Cita:
                    </span>
                    <div 
                      className="p-3 rounded-lg border text-[11px] leading-relaxed whitespace-pre-wrap"
                      style={{
                        backgroundColor: '#f8fafc',
                        borderColor: '#e2e8f0',
                        color: '#1e293b'
                      }}
                    >
                      {data.observacion && data.observacion.trim().length > 0 ? (
                        data.observacion.includes('<') ? (
                          <div 
                            className="quill-content [&_p]:mb-1 [&_p:last-child]:mb-0 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:pl-4 [&_ol]:list-decimal font-normal"
                            style={{ color: '#1e293b' }}
                            dangerouslySetInnerHTML={{ __html: data.observacion.replace(/&nbsp;/g, ' ') }} 
                          />
                        ) : (
                          data.observacion
                        )
                      ) : (
                        <span 
                          className="italic"
                          style={{ color: '#94a3b8' }}
                        >
                          Se brindó atención personalizada y orientación laboral al buscador de empleo conforme a los protocolos institucionales del Servicio Nacional de Empleo.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 6. Sección de Firmas y Validación Institucional (Garantizado dentro de la página) */}
            <div 
              className="mt-4 pt-3"
              style={{ borderTop: '1px solid #e2e8f0' }}
            >
              <div className="grid grid-cols-2 gap-8 text-center text-xs">
                
                {/* Firma Consejero */}
                <div className="flex flex-col items-center">
                  <div className="h-10 flex items-end justify-center">
                    <span 
                      className="text-[8px] font-mono tracking-widest uppercase mb-1"
                      style={{ color: '#cbd5e1' }}
                    >
                      [ Sello / Firma Consejero ]
                    </span>
                  </div>
                  <div 
                    className="w-52 sm:w-60 pt-1.5"
                    style={{ borderTop: '2px solid #1e293b' }}
                  >
                    <p 
                      className="font-bold uppercase text-[11px]"
                      style={{ color: '#0f172a' }}
                    >
                      {data.consejero || 'Consejero(a) de Empleo'}
                    </p>
                    <p 
                      className="text-[9px] font-medium"
                      style={{ color: '#64748b' }}
                    >
                      Consejería y Vinculación Laboral SNE
                    </p>
                  </div>
                </div>

                {/* Firma Buscador */}
                <div className="flex flex-col items-center">
                  <div className="h-10 flex items-end justify-center">
                    <span 
                      className="text-[8px] font-mono tracking-widest uppercase mb-1"
                      style={{ color: '#cbd5e1' }}
                    >
                      [ Firma de Conformidad ]
                    </span>
                  </div>
                  <div 
                    className="w-52 sm:w-60 pt-1.5"
                    style={{ borderTop: '2px solid #1e293b' }}
                  >
                    <p 
                      className="font-bold uppercase text-[11px]"
                      style={{ color: '#0f172a' }}
                    >
                      {data.buscadorNombre || 'Persona Buscadora de Empleo'}
                    </p>
                    <p 
                      className="text-[9px] font-medium"
                      style={{ color: '#64748b' }}
                    >
                      Firma del Solicitante / Buscador
                    </p>
                  </div>
                </div>

              </div>

              {/* Pie de página institucional */}
              <div 
                className="mt-4 pt-2 flex flex-col sm:flex-row items-center justify-between text-[8px]"
                style={{ borderTop: '1px solid #f1f5f9', color: '#94a3b8' }}
              >
                <p>
                  SIVILAB - Sistema de Bolsa Digital de Empleo | Secretaría de Economía y del Trabajo Chiapas
                </p>
                <p className="font-mono mt-0.5 sm:mt-0">
                  Emitido el {new Date().toLocaleDateString('es-MX')} a las {new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} hrs
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Bottom Bar */}
        <div className="bg-slate-800 px-6 py-3 border-t border-slate-700 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-400 no-print">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Documento generado con librería PDF oficial (garantizado 1 sola página Carta).</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="bg-[#611232] hover:bg-[#7e1741] text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Descargar PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isExporting}
              className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border border-slate-600 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
