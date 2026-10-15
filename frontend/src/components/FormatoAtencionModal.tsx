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
      {/* Styles for direct clean printing on Letter paper */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #formato-atencion-print-sheet, #formato-atencion-print-sheet * {
            visibility: visible;
          }
          #formato-atencion-print-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 1.2cm !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            color: black !important;
            font-size: 11pt !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: letter portrait;
            margin: 1cm;
          }
        }
      `}</style>

      {/* Modal Wrapper */}
      <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto text-left animate-fade-in no-print-wrapper">
        
        {/* Top Modal Controls (Hidden in Print) */}
        <div className="bg-slate-800/90 px-6 py-4 border-b border-slate-700 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#611232]/30 border border-[#611232]/50 flex items-center justify-center text-[#d48b9f]">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Formato de Atención de Cita</h2>
              <p className="text-[11px] text-slate-400">Comprobante y constancia oficial de la cita de atención ciudadana.</p>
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
          >
            <div>
              {/* 1. Institutional Header (Logos & Dependency Texts) */}
              <div className="flex items-center justify-between pb-4 border-b-[4px] border-[#611232] gap-4">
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
                  <h1 className="text-xs sm:text-sm font-extrabold uppercase text-[#611232] tracking-tight leading-tight">
                    {config.secretaria || 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO'}
                  </h1>
                  <h2 className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-700 mt-1 leading-tight">
                    {config.dependencia || 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS'}
                  </h2>
                  <h3 className="text-[9px] sm:text-[10px] font-semibold uppercase text-slate-500 mt-0.5 leading-tight">
                    {config.direccion || 'DIRECCIÓN DE VINCULACIÓN LABORAL'}
                  </h3>
                  {data.unidadOperativa && (
                    <p className="text-[9px] font-medium uppercase text-slate-500 mt-0.5">
                      {data.unidadOperativa}
                    </p>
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

              {/* 2. Document Title */}
              <div className="text-center my-6">
                <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-2">
                  <div className="bg-[#611232]/10 border border-[#611232]/20 px-3.5 py-1 rounded-full">
                    <span className="text-[10px] font-mono font-bold text-[#611232] uppercase tracking-widest">
                      NO. DE CITA / ATENCIÓN: {data.cveAtencion || data.folio || '001'}
                    </span>
                  </div>
                  {(data.tipoCita || data.programa) && (
                    <div className="bg-slate-100 border border-slate-300 px-3 py-1 rounded-full">
                      <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                        {data.tipoCita || data.programa}
                      </span>
                    </div>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-[#611232] font-serif">
                  FORMATO DE ATENCIÓN
                </h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Constancia oficial de atención al buscador de empleo • Fecha: <span className="font-bold text-slate-700">{formatDateDisplay(data.fecha)}</span>
                </p>
              </div>

              {/* 3. Primer Párrafo Configurable desde el Módulo Administrador */}
              <div className="bg-slate-50/80 border-l-4 border-[#611232] p-4 rounded-r-lg mb-6">
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed text-justify">
                  {config.parrafo}
                </p>
              </div>

              {/* 4. Datos del Candidato / Buscador de Empleo */}
              <div className="mb-6 border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-[#611232] text-white px-4 py-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-white/80" />
                    Datos de la Persona Atendida
                  </span>
                  {data.folio && (
                    <span className="text-[10px] font-mono text-white/90 bg-white/10 px-2 py-0.5 rounded">
                      Exp: {data.folio}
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
                      <span className="font-semibold text-[#611232] block mt-0.5">
                        {data.unidadOperativa}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Sección de la Observación de la Atención */}
              <div className="mb-6 border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-800 text-white px-4 py-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-300" />
                    Detalle de la Observación de la Atención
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
                  {/* Metadata Row: Fecha/Hora y Consejero */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-500">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Fecha y Hora de Atención</span>
                        <span className="font-semibold text-slate-800 text-xs">
                          {formatDateDisplay(data.fecha)} {data.hora ? ` a las ${data.hora}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-[#611232]/10 border border-[#611232]/20 text-[#611232]">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Consejero(a) que Atendió</span>
                        <span className="font-bold text-[#611232] text-xs">
                          {data.consejero || 'Personal de Consejería Laboral SNE'}
                        </span>
                        {data.consejeroCargo && (
                          <span className="text-[10px] text-slate-500 block">{data.consejeroCargo}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Observación / Notas Text */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-2">
                      Observación / Acuerdos y Seguimiento Registrado:
                    </span>
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-slate-800 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap min-h-[90px]">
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
            <div className="mt-8 pt-6 border-t border-slate-200">
              <div className="grid grid-cols-2 gap-8 text-center text-xs">
                
                {/* Firma Consejero */}
                <div className="flex flex-col items-center">
                  <div className="h-14 flex items-end justify-center">
                    <span className="text-[9px] text-slate-300 font-mono tracking-widest uppercase mb-1">
                      [ Sello / Firma Digital Consejero ]
                    </span>
                  </div>
                  <div className="w-56 sm:w-64 border-t-2 border-slate-800 pt-2">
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
                  <div className="w-56 sm:w-64 border-t-2 border-slate-800 pt-2">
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
              <div className="mt-8 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-[9px] text-slate-400">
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
