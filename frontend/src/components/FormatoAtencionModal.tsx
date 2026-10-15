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
    parrafo: 'El Servicio Nacional de Empleo Chiapas, a través de sus oficinas y personal de consejería laboral, hace constar la atención y orientación personalizada brindada a la persona buscadora de empleo, documentando las acciones de vinculación, concertación y acuerdos alcanzados durante la sesión de atención ciudadana para facilitar su inserción en el mercado laboral formal.'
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
              parrafo: res.parrafo || 'El Servicio Nacional de Empleo Chiapas, a través de sus oficinas y personal de consejería laboral, hace constar la atención y orientación personalizada brindada a la persona buscadora de empleo, documentando las acciones de vinculación, concertación y acuerdos alcanzados durante la sesión de atención ciudadana para facilitar su inserción en el mercado laboral formal.'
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

  const handlePrint = () => {
    window.print();
  };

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

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      {/* Estilos para impresión idéntica al formato en pantalla */}
      <style>{`
        @media print {
          @page {
            size: letter portrait;
            margin: 0.8cm;
          }
          *, *::before, *::after {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          html, body {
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
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal Wrapper */}
      <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto text-left animate-fade-in no-print-wrapper">
        
        {/* Top Modal Controls (Oculto en Impresión) */}
        <div className="bg-slate-800/90 px-6 py-4 border-b border-slate-700 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#611232]/30 border border-[#611232]/50 flex items-center justify-center text-[#d48b9f]">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Formato Oficial de Atención de Cita</h2>
              <p className="text-[11px] text-slate-400">Constancia oficial de la cita individual en cuestión.</p>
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
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950/60 flex justify-center">
          
          {/* Printable White Sheet */}
          <div 
            id="formato-atencion-print-sheet" 
            className="bg-white text-slate-900 w-full max-w-[800px] shadow-2xl p-8 sm:p-12 rounded-lg border border-slate-200 flex flex-col justify-between min-h-[1050px] font-sans"
            style={{
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact'
            }}
          >
            <div>
              {/* 1. Encabezado Institucional (Logos y Dependencias) */}
              <div 
                className="flex items-center justify-between pb-4 gap-4"
                style={{ borderBottom: '4px solid #611232' }}
              >
                {/* Logo Izquierdo */}
                <div className="w-32 sm:w-40 shrink-0 flex items-center justify-start">
                  <img
                    src={`${api.assetsUrl}/uploads/logos/logo_izq.png`}
                    alt="Logo Gobierno de Chiapas"
                    className="max-h-16 w-auto object-contain block"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>

                {/* Textos Centrales de Dependencia */}
                <div className="flex-1 text-center px-2">
                  <h1 
                    className="text-xs sm:text-sm font-extrabold uppercase tracking-tight leading-tight"
                    style={{ color: '#611232' }}
                  >
                    {config.secretaria || 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO'}
                  </h1>
                  <h2 className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-700 mt-1 leading-tight">
                    {config.dependencia || 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS'}
                  </h2>
                  <h3 className="text-[9px] sm:text-[10px] font-semibold uppercase text-slate-600 mt-0.5 leading-tight">
                    {config.direccion || 'DIRECCIÓN DE VINCULACIÓN LABORAL'}
                  </h3>
                  {data.unidadOperativa && (
                    <h4 
                      className="text-[9px] sm:text-[10px] font-black uppercase mt-0.5 leading-tight"
                      style={{ color: '#611232' }}
                    >
                      {formatOficinaRegional(data.unidadOperativa)}
                    </h4>
                  )}
                </div>

                {/* Logo Derecho */}
                <div className="w-32 sm:w-40 shrink-0 flex items-center justify-end">
                  <img
                    src={`${api.assetsUrl}/uploads/logos/logo_der.png`}
                    alt="Logo SNE Chiapas"
                    className="max-h-16 w-auto object-contain block"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>

              {/* 2. Título Oficial del Documento */}
              <div className="text-center my-6">
                <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-2">
                  <div 
                    className="border px-3.5 py-1 rounded-full"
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
                      className="border px-3 py-1 rounded-full"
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
                  className="text-xl sm:text-2xl font-black uppercase tracking-wider font-serif"
                  style={{ color: '#611232' }}
                >
                  FORMATO DE ATENCIÓN
                </h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Constancia individual de la cita de atención ciudadana • Fecha: <span className="font-bold text-slate-700">{formatDateDisplay(data.fecha)}</span>
                </p>
              </div>

              {/* 3. Primer Párrafo Configurable desde el Módulo Administrador */}
              <div 
                className="p-4 rounded-r-lg mb-6 text-justify"
                style={{
                  backgroundColor: '#f8fafc',
                  borderLeft: '4px solid #611232'
                }}
              >
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  {config.parrafo}
                </p>
              </div>

              {/* 4. Datos del Candidato / Buscador de Empleo */}
              <div 
                className="mb-6 rounded-lg overflow-hidden border"
                style={{ borderColor: '#e2e8f0' }}
              >
                <div 
                  className="px-4 py-2 flex items-center justify-between"
                  style={{
                    backgroundColor: '#611232',
                    color: '#ffffff'
                  }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-white">
                    <User className="w-3.5 h-3.5 text-white" />
                    Datos de la Persona Atendida
                  </span>
                  {data.folio && (
                    <span 
                      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                    >
                      {data.folio}
                    </span>
                  )}
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs bg-white">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Nombre Completo</span>
                    <span className="font-bold text-slate-800 text-sm block mt-0.5">
                      {data.buscadorNombre || 'No especificado'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">CURP</span>
                    <span className="font-mono font-bold text-slate-700 block mt-0.5">
                      {data.curp || 'No registrada'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Teléfono de Contacto</span>
                    <span className="font-medium text-slate-700 block mt-0.5">
                      {data.telefono || 'Sin registrar'}
                    </span>
                  </div>

                  {data.email && (
                    <div className="sm:col-span-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Correo Electrónico</span>
                      <span className="font-medium text-slate-700 block mt-0.5">
                        {data.email}
                      </span>
                    </div>
                  )}

                  {data.unidadOperativa && (
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Unidad de Atención</span>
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
                className="mb-6 rounded-lg overflow-hidden border"
                style={{ borderColor: '#e2e8f0' }}
              >
                <div 
                  className="px-4 py-2 flex items-center justify-between"
                  style={{
                    backgroundColor: '#1e293b',
                    color: '#ffffff'
                  }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-white">
                    <FileText className="w-3.5 h-3.5 text-slate-300" />
                    Observación de la Cita de Atención en Cuestión
                  </span>
                  <div className="flex items-center gap-3 text-[10px] font-mono text-slate-300">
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

                <div className="p-5 bg-white space-y-4">
                  {/* Fila de Metadatos de la Cita */}
                  <div 
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3"
                    style={{ borderBottom: '1px solid #f1f5f9' }}
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="p-2 rounded-lg border text-slate-500"
                        style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}
                      >
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Fecha y Hora de la Cita</span>
                        <span className="font-semibold text-slate-800 text-xs">
                          {formatDateDisplay(data.fecha)} {data.hora ? ` a las ${data.hora}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div 
                        className="p-2 rounded-lg border"
                        style={{
                          backgroundColor: 'rgba(97, 18, 50, 0.08)',
                          borderColor: 'rgba(97, 18, 50, 0.2)',
                          color: '#611232'
                        }}
                      >
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Consejero(a) que Atendió</span>
                        <span 
                          className="font-bold text-xs"
                          style={{ color: '#611232' }}
                        >
                          {data.consejero || 'Personal de Consejería Laboral SNE'}
                        </span>
                        {data.consejeroCargo && (
                          <span className="text-[10px] text-slate-500 block">{data.consejeroCargo}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Observación / Notas Textuales de la Cita */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-2">
                      Observación / Acuerdos y Seguimiento Registrado en Esta Cita:
                    </span>
                    <div 
                      className="p-4 rounded-lg border text-slate-800 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap min-h-[90px]"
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

            {/* 6. Sección de Firmas y Validación Institucional */}
            <div 
              className="mt-8 pt-6"
              style={{ borderTop: '1px solid #e2e8f0' }}
            >
              <div className="grid grid-cols-2 gap-8 text-center text-xs">
                
                {/* Firma Consejero */}
                <div className="flex flex-col items-center">
                  <div className="h-14 flex items-end justify-center">
                    <span className="text-[9px] text-slate-300 font-mono tracking-widest uppercase mb-1">
                      [ Sello / Firma Consejero ]
                    </span>
                  </div>
                  <div 
                    className="w-56 sm:w-64 pt-2"
                    style={{ borderTop: '2px solid #1e293b' }}
                  >
                    <p className="font-bold text-slate-900 uppercase text-xs">
                      {data.consejero || 'Consejero(a) de Empleo'}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Consejería y Vinculación Laboral SNE
                    </p>
                  </div>
                </div>

                {/* Firma Buscador */}
                <div className="flex flex-col items-center">
                  <div className="h-14 flex items-end justify-center">
                    <span className="text-[9px] text-slate-300 font-mono tracking-widest uppercase mb-1">
                      [ Firma de Conformidad ]
                    </span>
                  </div>
                  <div 
                    className="w-56 sm:w-64 pt-2"
                    style={{ borderTop: '2px solid #1e293b' }}
                  >
                    <p className="font-bold text-slate-900 uppercase text-xs">
                      {data.buscadorNombre || 'Persona Buscadora de Empleo'}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Firma del Solicitante / Buscador
                    </p>
                  </div>
                </div>

              </div>

              {/* Pie de página institucional */}
              <div 
                className="mt-8 pt-3 flex flex-col sm:flex-row items-center justify-between text-[9px] text-slate-400"
                style={{ borderTop: '1px solid #f1f5f9' }}
              >
                <p>
                  SIVILAB - Sistema de Bolsa Digital de Empleo | Secretaría de Economía y del Trabajo Chiapas
                </p>
                <p className="font-mono mt-1 sm:mt-0">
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
            <span>Formato oficial listo para imprimir o guardar como PDF (Control + P).</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-[#611232] hover:bg-[#7e1741] text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir Formato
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
