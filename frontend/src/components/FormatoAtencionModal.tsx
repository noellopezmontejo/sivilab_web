import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Printer, X, FileText, CheckCircle, User, Calendar, Clock, Building2 } from 'lucide-react';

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

  // Impresión aislada mediante iframe invisible para garantizar exactamente 1 página sin contenido de fondo
  const handlePrint = () => {
    const printElement = document.getElementById('formato-atencion-print-sheet');
    if (!printElement) {
      window.print();
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>Formato de Atención - CITA-${data.cveAtencion || data.folio || '001'}</title>
          <style>
            @page {
              size: letter portrait;
              margin: 0.5cm 0.7cm;
            }
            *, *::before, *::after {
              box-sizing: border-box !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background-color: #ffffff !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
              color: #0f172a !important;
              font-size: 11px !important;
              line-height: 1.35 !important;
            }
            .print-sheet-root {
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 auto !important;
              padding: 4px 6px !important;
              background: #ffffff !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              page-break-after: avoid !important;
              break-after: avoid !important;
            }
            /* Utilidades para fidelidad exacta */
            .flex { display: flex !important; }
            .flex-col { flex-direction: column !important; }
            .items-center { align-items: center !important; }
            .items-start { align-items: flex-start !important; }
            .items-end { align-items: flex-end !important; }
            .justify-between { justify-content: space-between !important; }
            .justify-center { justify-content: center !important; }
            .flex-1 { flex: 1 1 0% !important; }
            .shrink-0 { flex-shrink: 0 !important; }
            .grid { display: grid !important; }
            .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
            .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
            .gap-2 { gap: 0.5rem !important; }
            .gap-3 { gap: 0.75rem !important; }
            .gap-4 { gap: 1rem !important; }
            .gap-8 { gap: 2rem !important; }
            .text-center { text-align: center !important; }
            .text-justify { text-align: justify !important; }
            .uppercase { text-transform: uppercase !important; }
            .font-bold { font-weight: 700 !important; }
            .font-extrabold { font-weight: 800 !important; }
            .font-black { font-weight: 900 !important; }
            .font-semibold { font-weight: 600 !important; }
            .font-medium { font-weight: 500 !important; }
            .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important; }
            .font-serif { font-family: Georgia, Cambria, "Times New Roman", Times, serif !important; }
            .leading-tight { line-height: 1.25 !important; }
            .leading-relaxed { line-height: 1.5 !important; }
            .rounded-lg { border-radius: 0.5rem !important; }
            .rounded-full { border-radius: 9999px !important; }
            .rounded-r-lg { border-top-right-radius: 0.5rem !important; border-bottom-right-radius: 0.5rem !important; }
            .border { border: 1px solid #e2e8f0 !important; }
            .p-3 { padding: 0.65rem 0.75rem !important; }
            .p-4 { padding: 0.75rem 1rem !important; }
            .p-5 { padding: 0.75rem 1rem !important; }
            .px-3 { padding-left: 0.75rem !important; padding-right: 0.75rem !important; }
            .py-1 { padding-top: 0.2rem !important; padding-bottom: 0.2rem !important; }
            .px-4 { padding-left: 0.85rem !important; padding-right: 0.85rem !important; }
            .py-2 { padding-top: 0.4rem !important; padding-bottom: 0.4rem !important; }
            .mb-2 { margin-bottom: 0.35rem !important; }
            .mb-3 { margin-bottom: 0.5rem !important; }
            .mb-4 { margin-bottom: 0.65rem !important; }
            .mt-1 { margin-top: 0.2rem !important; }
            .mt-2 { margin-top: 0.35rem !important; }
            .mt-4 { margin-top: 0.65rem !important; }
            .mt-6 { margin-top: 0.85rem !important; }
            .pt-2 { padding-top: 0.35rem !important; }
            .pt-3 { padding-top: 0.5rem !important; }
            .whitespace-pre-wrap { white-space: pre-wrap !important; }
            img { max-height: 48px !important; width: auto !important; object-contain: contain !important; display: block !important; }
            svg { display: inline-block !important; vertical-align: middle !important; }
          </style>
        </head>
        <body>
          <div class="print-sheet-root">
            ${printElement.innerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    const doPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error("Error al imprimir desde iframe:", err);
        window.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) {
            document.body.removeChild(iframe);
          }
        }, 3000);
      }
    };

    const images = iframe.contentWindow?.document.images || [];
    let loadedImages = 0;
    const totalImages = images.length;

    if (totalImages === 0) {
      setTimeout(doPrint, 200);
    } else {
      let isDone = false;
      const onImgDone = () => {
        loadedImages++;
        if (loadedImages >= totalImages && !isDone) {
          isDone = true;
          setTimeout(doPrint, 150);
        }
      };
      for (let i = 0; i < totalImages; i++) {
        const img = images[i];
        if (img.complete) {
          onImgDone();
        } else {
          img.onload = onImgDone;
          img.onerror = onImgDone;
        }
      }
      setTimeout(() => {
        if (!isDone) {
          isDone = true;
          doPrint();
        }
      }, 1500);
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
              onClick={handlePrint}
              className="bg-[#611232] hover:bg-[#7e1741] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-md cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Formato</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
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
            className="bg-white text-slate-900 w-full max-w-[800px] shadow-2xl p-6 sm:p-8 rounded-lg border border-slate-200 flex flex-col justify-between font-sans"
            style={{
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
                  <h2 className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-700 mt-0.5 leading-tight">
                    {config.dependencia || 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS'}
                  </h2>
                  <h3 className="text-[9px] sm:text-[10px] font-semibold uppercase text-slate-600 mt-0.5 leading-tight">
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
                      <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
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
                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                  Constancia individual de la cita de atención ciudadana • Fecha: <span className="font-bold text-slate-700">{formatDateDisplay(data.fecha)}</span>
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
                <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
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
                  <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-white">
                    <User className="w-3.5 h-3.5 text-white" />
                    Datos de la Persona Atendida
                  </span>
                  {data.folio && (
                    <span 
                      className="text-[9px] font-mono font-bold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                    >
                      {data.folio}
                    </span>
                  )}
                </div>

                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs bg-white">
                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Nombre Completo</span>
                    <span className="font-bold text-slate-800 text-xs block mt-0.5">
                      {data.buscadorNombre || 'No especificado'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">CURP</span>
                    <span className="font-mono font-bold text-slate-700 block mt-0.5">
                      {data.curp || 'No registrada'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Teléfono de Contacto</span>
                    <span className="font-medium text-slate-700 block mt-0.5">
                      {data.telefono || 'Sin registrar'}
                    </span>
                  </div>

                  {data.email && (
                    <div className="sm:col-span-2">
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Correo Electrónico</span>
                      <span className="font-medium text-slate-700 block mt-0.5">
                        {data.email}
                      </span>
                    </div>
                  )}

                  {data.unidadOperativa && (
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Unidad de Atención</span>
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
                  <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-white">
                    <FileText className="w-3.5 h-3.5 text-slate-300" />
                    Observación de la Cita de Atención en Cuestión
                  </span>
                  <div className="flex items-center gap-3 text-[9px] font-mono text-slate-300">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDateDisplay(data.fecha)}
                    </span>
                    {data.hora && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {data.hora}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 bg-white space-y-3">
                  {/* Fila de Metadatos de la Cita */}
                  <div 
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2"
                    style={{ borderBottom: '1px solid #f1f5f9' }}
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="p-1.5 rounded-lg border text-slate-500"
                        style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold uppercase block">Fecha y Hora de la Cita</span>
                        <span className="font-semibold text-slate-800 text-[11px]">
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
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold uppercase block">Consejero(a) que Atendió</span>
                        <span 
                          className="font-bold text-[11px]"
                          style={{ color: '#611232' }}
                        >
                          {data.consejero || 'Personal de Consejería Laboral SNE'}
                        </span>
                        {data.consejeroCargo && (
                          <span className="text-[9px] text-slate-500 block">{data.consejeroCargo}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Observación / Notas Textuales de la Cita */}
                  <div>
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      Observación / Acuerdos y Seguimiento Registrado en Esta Cita:
                    </span>
                    <div 
                      className="p-3 rounded-lg border text-slate-800 text-[11px] leading-relaxed whitespace-pre-wrap"
                      style={{
                        backgroundColor: '#f8fafc',
                        borderColor: '#e2e8f0'
                      }}
                    >
                      {data.observacion && data.observacion.trim().length > 0 ? (
                        data.observacion.includes('<') ? (
                          <div 
                            className="quill-content [&_p]:mb-1 [&_p:last-child]:mb-0 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:pl-4 [&_ol]:list-decimal font-normal"
                            dangerouslySetInnerHTML={{ __html: data.observacion.replace(/&nbsp;/g, ' ') }} 
                          />
                        ) : (
                          data.observacion
                        )
                      ) : (
                        <span className="text-slate-400 italic">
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
                    <span className="text-[8px] text-slate-300 font-mono tracking-widest uppercase mb-1">
                      [ Sello / Firma Consejero ]
                    </span>
                  </div>
                  <div 
                    className="w-52 sm:w-60 pt-1.5"
                    style={{ borderTop: '2px solid #1e293b' }}
                  >
                    <p className="font-bold text-slate-900 uppercase text-[11px]">
                      {data.consejero || 'Consejero(a) de Empleo'}
                    </p>
                    <p className="text-[9px] text-slate-500 font-medium">
                      Consejería y Vinculación Laboral SNE
                    </p>
                  </div>
                </div>

                {/* Firma Buscador */}
                <div className="flex flex-col items-center">
                  <div className="h-10 flex items-end justify-center">
                    <span className="text-[8px] text-slate-300 font-mono tracking-widest uppercase mb-1">
                      [ Firma de Conformidad ]
                    </span>
                  </div>
                  <div 
                    className="w-52 sm:w-60 pt-1.5"
                    style={{ borderTop: '2px solid #1e293b' }}
                  >
                    <p className="font-bold text-slate-900 uppercase text-[11px]">
                      {data.buscadorNombre || 'Persona Buscadora de Empleo'}
                    </p>
                    <p className="text-[9px] text-slate-500 font-medium">
                      Firma del Solicitante / Buscador
                    </p>
                  </div>
                </div>

              </div>

              {/* Pie de página institucional */}
              <div 
                className="mt-4 pt-2 flex flex-col sm:flex-row items-center justify-between text-[8px] text-slate-400"
                style={{ borderTop: '1px solid #f1f5f9' }}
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
        <div className="bg-slate-800 px-6 py-3 border-t border-slate-700 flex justify-between items-center text-xs text-slate-400 no-print">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>Formato oficial listo para imprimir o guardar como PDF (1 sola página Carta).</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-[#611232] hover:bg-[#7e1741] text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir Formato (1 Hoja)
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
