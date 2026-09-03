import React, { useState, useEffect } from 'react';
import { X, Calendar, Briefcase, FileText, CheckCircle, Download, Building2, MapPin, DollarSign, Clock } from 'lucide-react';
import { api } from '../services/api';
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
  consejeroObservacion: string | null;
}

interface ExpedienteBuscadorModalProps {
  token: string;
  buscadorId: number;
  buscadorNombre: string;
  onClose: () => void;
}

export default function ExpedienteBuscadorModal({ token, buscadorId, buscadorNombre, onClose }: ExpedienteBuscadorModalProps) {
  const [items, setItems] = useState<ExpedienteItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [pdfHeaders, setPdfHeaders] = useState({ secretaria: '', dependencia: '', direccion: '' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [data, headers] = await Promise.all([
          api.getExpedienteBuscador(token, buscadorId),
          api.getPdfHeadersConfig(token).catch(() => null)
        ]);
        
        setItems(data || []);
        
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
    fetchData();
  }, [token, buscadorId]);

  const getIconForTipo = (tipo: string) => {
    switch (tipo?.toUpperCase()) {
      case 'CITA':
        return <Calendar className="w-5 h-5 text-indigo-500" />;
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
        filename:     `Expediente_${buscadorNombre.replace(/\s+/g, '_')}.pdf`,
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

  // Normal UI Render
  const renderOfferDetails = (item: ExpedienteItemData) => {
    if (item.tipo.toUpperCase() === 'CITA') {
      return (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          {item.consejeroCita && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Atendió (Cita)</span>
              <span className="text-sm font-medium text-slate-800 mt-1">{item.consejeroCita}</span>
            </div>
          )}
          {item.consejeroObservacion && (
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Observación por</span>
              <span className="text-sm font-medium text-slate-800 mt-1">{item.consejeroObservacion}</span>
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
    if (item.tipo.toUpperCase() === 'CITA') {
      return (
        <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4" style={{ borderColor: '#e2e8f0' }}>
          {item.consejeroCita && (
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Atendió (Cita)</span>
              <span className="text-sm font-medium mt-1" style={{ color: '#1e293b' }}>{item.consejeroCita}</span>
            </div>
          )}
          {item.consejeroObservacion && (
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Observación por</span>
              <span className="text-sm font-medium mt-1" style={{ color: '#1e293b' }}>{item.consejeroObservacion}</span>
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
        <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4" style={{ borderColor: '#e2e8f0' }}>
          <div className="flex flex-col col-span-2">
            <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Evaluación</span>
            <span className="text-sm font-medium mt-1" style={{ color: '#1e293b' }}>
              {item.puestoOfrecido}
            </span>
          </div>
          {item.consejeroCita && (
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Aplicada por</span>
              <span className="text-sm font-medium mt-1" style={{ color: '#1e293b' }}>{item.consejeroCita}</span>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4" style={{ borderColor: '#e2e8f0' }}>
        {item.puestoOfrecido && (
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Puesto</span>
            <span className="text-sm font-medium flex items-center gap-1 mt-1" style={{ color: '#1e293b' }}>
              <Briefcase className="w-4 h-4" style={{ color: '#94a3b8' }} />
              {item.puestoOfrecido}
            </span>
          </div>
        )}
        {item.sueldo !== null && item.sueldo !== undefined && (
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Sueldo Ofrecido</span>
            <span className="text-sm font-medium flex items-center gap-1 mt-1" style={{ color: '#1e293b' }}>
              <DollarSign className="w-4 h-4" style={{ color: '#94a3b8' }} />
              {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(item.sueldo)}
            </span>
          </div>
        )}
        {item.empresaNombre && (
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>Empresa</span>
            <span className="text-sm font-medium flex items-center gap-1 mt-1" style={{ color: '#1e293b' }}>
              <Building2 className="w-4 h-4" style={{ color: '#94a3b8' }} />
              {item.empresaNombre}
            </span>
          </div>
        )}
        {item.empresaRFC && (
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>RFC Empresa</span>
            <span className="text-sm font-medium flex items-center gap-1 mt-1" style={{ color: '#1e293b' }}>
              <FileText className="w-4 h-4" style={{ color: '#94a3b8' }} />
              {item.empresaRFC}
            </span>
          </div>
        )}
        {relevantDateLabel && (
          <div className="flex flex-col col-span-2">
            <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#64748b' }}>{relevantDateLabel}</span>
            <span className="text-sm font-medium flex items-center gap-1 mt-1" style={{ color: '#1e293b' }}>
              <Clock className="w-4 h-4" style={{ color: '#94a3b8' }} />
              {relevantDateValue}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
          <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
            <div>
              <h2 className="text-xl font-bold text-[#611232]">Expediente del Buscador</h2>
              <p className="text-slate-500 text-sm mt-1 font-medium">{buscadorNombre}</p>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-200">
              <X size={24} />
            </button>
          </div>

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
                        <div className="flex items-center gap-3">
                          <span className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-md border ${getBadgeColor(item.tipo)}`}>
                            {item.tipo}
                          </span>
                          <span className="text-sm font-semibold text-slate-500">
                            {formatDate(item.fecha)}
                          </span>
                        </div>
                        
                        {item.estatus && (
                          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                            Estatus: {item.estatus}
                          </span>
                        )}
                      </div>

                      <p className="text-slate-700 whitespace-pre-wrap mt-3 text-sm leading-relaxed">
                        {item.descripcion}
                      </p>

                      {renderOfferDetails(item)}
                      
                      {item.consejeroCita && item.tipo.toUpperCase() !== 'PERFILAMIENTO_PSIC' && (
                        <div className="mt-4 pt-3 border-t border-slate-50 flex justify-end">
                          <p className="text-xs text-slate-400 italic font-medium">Generado por: {item.consejeroCita}</p>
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
          
          <div className="p-4 border-t border-slate-100 bg-white flex justify-end gap-3">
            <button 
              onClick={handleDownloadPDF} 
              disabled={isExporting || items.length === 0}
              className="px-5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium shadow-sm transition-colors text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-700"></div>
              ) : (
                <Download size={18} />
              )}
              {isExporting ? 'Generando PDF...' : 'Exportar a PDF'}
            </button>
            <button onClick={onClose} className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium shadow-sm transition-colors text-sm">
              Cerrar
            </button>
          </div>
        </div>
      </div>

      {/* Hidden layout for PDF Export (Uses purely inline colors to prevent html2canvas oklch crash) */}
      <div id="pdf-content-wrapper" className="hidden">
        <div className="p-10 font-sans" style={{ backgroundColor: '#ffffff', color: '#1f2937' }}>
          {/* Header */}
          <div className="border-b-4 pb-6 mb-8 flex justify-between items-center gap-4" style={{ borderColor: '#611232' }}>
            {/* Logo Izquierdo */}
            <div className="w-32 h-20 flex items-center justify-start">
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_izq.png`} 
                alt="Logo Izquierdo" 
                className="max-w-full max-h-full object-contain"
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
            
            {/* Textos Centrales */}
            <div className="flex-1 text-center flex flex-col items-center justify-center space-y-1">
              {pdfHeaders.secretaria && <h2 className="text-lg font-bold uppercase tracking-wide" style={{ color: '#611232' }}>{pdfHeaders.secretaria}</h2>}
              {pdfHeaders.dependencia && <h3 className="text-sm font-semibold uppercase" style={{ color: '#4b5563' }}>{pdfHeaders.dependencia}</h3>}
              {pdfHeaders.direccion && <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#6b7280' }}>{pdfHeaders.direccion}</h4>}
              
              <div className="mt-4 pt-2 border-t" style={{ borderColor: '#e5e7eb' }}>
                <h1 className="text-xl font-bold tracking-tight" style={{ color: '#111827' }}>Expediente del Buscador</h1>
                <p className="text-sm font-medium mt-1" style={{ color: '#4b5563' }}>{buscadorNombre}</p>
                <div className="mt-1 text-xs font-medium" style={{ color: '#6b7280' }}>
                  Fecha de emisión: {new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })} | ID Sistema: {buscadorId}
                </div>
              </div>
            </div>

            {/* Logo Derecho */}
            <div className="w-32 h-20 flex items-center justify-end">
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_der.png`} 
                alt="Logo Derecho" 
                className="max-w-full max-h-full object-contain"
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
          </div>

          {/* Content */}
          <div className="space-y-8 relative">
            {items.map((item, idx) => (
              <div key={idx} className="relative pb-2" style={{ pageBreakInside: 'avoid' }}>
                <div className="flex items-center justify-between border-b-2 pb-2 mb-3" style={{ borderColor: '#f3f4f6' }}>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm tracking-widest uppercase px-3 py-1 rounded-md" style={{ color: '#611232', backgroundColor: 'rgba(97, 18, 50, 0.1)' }}>
                      {item.tipo}
                    </span>
                    <span className="text-sm font-semibold" style={{ color: '#6b7280' }}>
                      {formatDate(item.fecha)}
                    </span>
                  </div>
                  {item.estatus && (
                    <span className="text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider" style={{ backgroundColor: '#f3f4f6', color: '#4b5563' }}>
                      {item.estatus}
                    </span>
                  )}
                </div>
                
                <div className="px-2">
                  <p className="text-sm mb-2" style={{ color: '#374151' }}>{item.descripcion}</p>
                  {renderPdfOfferDetails(item)}
                </div>
              </div>
            ))}

            {items.length === 0 && (
              <div className="text-center py-10" style={{ color: '#6b7280' }}>
                No hay registros en el expediente.
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div className="mt-16 pt-6 border-t text-center text-xs" style={{ borderColor: '#e5e7eb', color: '#9ca3af' }}>
            Este documento es de uso exclusivo y fue generado por SIVILAB - Sistema de Bolsa de Trabajo y Consejería.
          </div>
        </div>
      </div>
    </>
  );
}
