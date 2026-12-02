import React, { useEffect, useState, useRef } from 'react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { X, Download, Printer } from 'lucide-react';
import { InstitutionalModal } from './common/InstitutionalModal';
// @ts-ignore
import html2pdf from 'html2pdf.js';

interface TalonControlModalProps {
  envioId: number | null;
  onClose: () => void;
}

export const TalonControlModal: React.FC<TalonControlModalProps> = ({ envioId, onClose }) => {
  const { token } = useAppContext();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [usaLogos, setUsaLogos] = useState(false);
  const [plecaPosicion, setPlecaPosicion] = useState('PIE');
  const contentRef = useRef<HTMLDivElement>(null);
  const cacheBuster = useRef(Date.now());

  useEffect(() => {
    if (!token || !envioId) return;
    
    setLoading(true);
    
    // Ejecutar ambas promesas en paralelo
    Promise.all([
      api.getTalonCanalizacion(token, envioId),
      api.getReportesConfig(token).catch(() => []) // Ignorar error si no hay config
    ])
    .then(([resData, configData]) => {
      setData(resData);
      const talonConfig = configData.find((c: any) => c.clave === 'TALON_CONTROL');
      if (talonConfig) {
        setUsaLogos(talonConfig.usaLogos);
        if (talonConfig.plecaPosicion) {
          setPlecaPosicion(talonConfig.plecaPosicion);
        }
      }
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setError('No se pudo cargar la información del talón.');
      setLoading(false);
    });
  }, [token, envioId]);

  if (!envioId) return null;

  const handleDownload = () => {
    if (!contentRef.current) return;
    const opt = {
      margin: [0, 10, 5, 10], // Top, Right, Bottom, Left
      filename: `Talon_Postulacion_${data?.folio || envioId}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(contentRef.current).save();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Estilos para impresión */}
      <style>{`
        @media print {
            @page {
              margin: 0;
              size: letter;
            }
            body * {
              visibility: hidden;
            }
            #pdf-content, #pdf-content * {
              visibility: visible;
            }
            #pdf-content {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              background-color: white;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              box-shadow: none !important;
              padding-top: 0 !important;
              padding-bottom: 0 !important;
            }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <InstitutionalModal
        onClose={onClose}
        title="Formato Oficial: Talón de Postulación"
        subtitle={
          data 
            ? `Candidato: ${data.candidatoNombre || 'Sin nombre'} • Folio: ${data.folio || '-'}` 
            : 'Formato institucional de vinculación laboral'
        }
        icon={<Printer className="w-5 h-5 text-[#f5d085]" />}
        tag="SISTEMA ESTATAL DE EMPLEO • CHIAPAS"
        maxWidth="4xl"
        headerExtra={
          data?.folio ? (
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-wider px-2.5 py-1 rounded-full bg-emerald-950/70 border border-[#bc955c]/40 text-[#f5d085]">
                FOLIO #{data.folio}
              </span>
            </div>
          ) : null
        }
        footer={
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <div className="text-xs text-slate-500 font-medium">
              {data?.folio ? `Folio registrado: ${data.folio}` : 'Documento oficial con validez para vinculación laboral'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                disabled={loading || !!error}
                className="px-4 py-2 text-xs font-bold text-[#13322e] bg-white border border-[#13322e]/20 hover:bg-[#f0f4f3] rounded-lg transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5 text-[#bc955c]" /> Imprimir
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={loading || !!error}
                className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#0d2320] hover:to-[#173d37] border border-[#bc955c]/30 rounded-lg transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-[#f5d085]" /> Descargar PDF
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        }
        bodyClassName="p-6 bg-slate-100/80 flex justify-center custom-scrollbar"
      >
          {loading ? (
            <div className="text-slate-500 flex items-center h-full">Cargando formato de impresión...</div>
          ) : error ? (
            <div className="text-red-600 font-bold flex items-center h-full">{error}</div>
          ) : (
            
            /* PDF Document Container */
            <div id="pdf-content" ref={contentRef} className="bg-white text-black font-sans text-[11px] leading-relaxed w-full max-w-[800px] shadow-lg px-8 pt-2 pb-4 box-border shrink-0 relative">
              
              {/* Pleca (Encabezado) */}
              {usaLogos && plecaPosicion === 'ENCABEZADO' && (
                <div className="w-full mb-2 flex justify-center">
                  <img 
                    src={`${api.assetsUrl}/uploads/logos/pleca.png?t=${cacheBuster.current}`} 
                    crossOrigin="anonymous"
                    alt="Pleca Superior" 
                    className="w-full max-h-24 object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              )}

              {/* Header (Logos Oficiales o Genéricos) */}
              {usaLogos ? (
                plecaPosicion === 'ENCABEZADO' ? null : (
                  <div className="flex justify-between items-center mb-2 pb-1 border-b-[6px] border-[#235b4e]">
                    <div className="flex w-full justify-between items-center px-2">
                      <img 
                        src={`${api.assetsUrl}/uploads/logos/logo_izq.png?t=${cacheBuster.current}`} 
                        crossOrigin="anonymous"
                        alt="Logo Federal" 
                        className="h-16 object-contain"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                      <div className="text-emerald-700 font-bold text-2xl flex items-center gap-1 mx-8 text-center flex-1 justify-center">
                        <span className="text-5xl">SNE</span>
                        <span className="text-[7px] uppercase leading-tight mt-1">Servicio Nacional<br/>de Empleo</span>
                      </div>
                      <img 
                        src={`${api.assetsUrl}/uploads/logos/logo_der.png?t=${cacheBuster.current}`} 
                        crossOrigin="anonymous"
                        alt="Logo Estatal" 
                        className="h-16 object-contain"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    </div>
                  </div>
                )
              ) : (
                <div className="flex justify-between items-center mb-4 pb-2 border-b-[6px] border-[#235b4e]">
                  <div className="flex space-x-6 items-center w-full justify-between px-2">
                    <div className="text-[#235b4e] font-serif">
                      <h1 className="text-3xl font-bold tracking-tighter">Trabajo</h1>
                      <p className="text-[8px] font-bold uppercase">Secretaría del Trabajo<br/>y Previsión Social</p>
                    </div>
                    <div className="text-emerald-700 font-bold text-2xl flex items-center gap-1 mx-8 text-center flex-1 justify-center">
                      <span className="text-5xl">SNE</span>
                      <span className="text-[7px] uppercase leading-tight mt-1">Servicio Nacional<br/>de Empleo</span>
                    </div>
                    <div className="text-[#235b4e] text-right font-serif flex items-center gap-2">
                      <div className="text-right">
                          <h2 className="text-[8px] font-bold uppercase leading-tight">Secretaría<br/>de Economía<br/>y del Trabajo</h2>
                          <p className="text-[6px] uppercase text-slate-500 mt-1">Gobierno de Chiapas<br/>2024 - 2030</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Títulos Oficiales */}
              <div className="text-center font-bold mb-2 space-y-1">
                <p className="uppercase text-[11px]">SECRETARIA DE ECONOMIA Y DEL TRABAJO</p>
                <p className="uppercase text-[11px]">SUBSECRETARIA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</p>
                <p className="uppercase text-[11px]">{data.unidadEnlace || "UNIDAD DE ENLACE TUXTLA GUTIERREZ"}</p>
              </div>

              {/* Fecha */}
              <div className="text-right mb-2 pr-12">
                <p className="uppercase">{data.lugarExpedicion || 'TUXTLA GUTIERREZ, CHIAPAS'} A {data.fechaStr}</p>
              </div>

              {/* Datos Empresa */}
              <div className="mb-3 uppercase ml-8">
                <p className="font-bold">{data.empresaNombre}</p>
                <p>RECURSOS HUMANOS</p>
                <p>{data.empresaDireccion}</p>
                {data.empresaTelefono && <p>TEL: {data.empresaTelefono}</p>}
                {data.empresaEmail && <p>{data.empresaEmail}</p>}
              </div>

              {/* Datos Candidato */}
              <div className="mb-2 flex items-center gap-2">
                <span>Tenemos el agrado de presentarle a:</span>
                <span className="font-bold border-b border-black flex-1 uppercase px-4 italic">{data.candidatoNombre}</span>
              </div>

              {/* Datos Puesto */}
              <div className="mb-2 flex items-center gap-2">
                <span>Quien tiene el perfil para ocupar el puesto de:</span>
                <span className="font-bold border-b border-black uppercase flex-1 px-4">{data.puesto}</span>
              </div>

              {/* Cuerpo del oficio */}
              <div className="mb-4 text-justify">
                En atención y apegándonos al perfil que tuvo a bien comunicarnos. Asimismo, y con el propósito de servirle de la mejor 
                manera posible, en caso de contratación, rechazo o nuevas demandas de empleo, le rogamos sea tan amable de informarnos 
                la decisión que tome respecto a esta candidatura, llenando el talón de control de candidatos que va al pie de la presente, 
                desprendiéndolo y remitiéndolo a esta oficina, ubicada en{' '}
                {data.unidadDireccion ? (
                  <span className="font-semibold">
                    {data.unidadDireccion}
                    {data.unidadTelefono ? ` (Tel: ${data.unidadTelefono})` : ''}.
                  </span>
                ) : (
                  <span>la ____________________________.</span>
                )}
              </div>

              {/* Despedida */}
              <div className="text-center font-bold tracking-[0.3em] mb-4">
                A T E N T A M E N T E
              </div>

              {/* Firma */}
              <div className="text-center mb-2 flex flex-col items-center">
                <div className="border-t border-black w-64 pt-2">
                  <p className="font-bold uppercase">{data.consejeroNombre}</p>
                  <p>Consejero de Empleo</p>
                </div>
              </div>

              {/* Separador de corte */}
              <div className="border-t border-dashed border-black my-3 relative"></div>

              {/* Talón de Control */}
              <div className="text-center font-bold mb-3">
                <p className="uppercase">CONTROL DE CANDIDATOS</p>
              </div>

              {/* Datos del Talón */}
              <div className="grid grid-cols-4 gap-4 mb-3 ml-8 mr-12">
                <div className="col-span-3 space-y-2">
                  <div className="flex">
                    <span className="w-56 font-bold text-[10px]">NOMBRE DE LA EMPRESA:</span>
                    <span className="uppercase">{data.empresaNombre}</span>
                  </div>
                  <div className="flex">
                    <span className="w-56 font-bold text-[10px]">NOMBRE DEL CANDIDATO(A):</span>
                    <span className="uppercase">{data.candidatoNombre}</span>
                  </div>
                  <div className="flex">
                    <span className="w-56 font-bold text-[10px]">PARA OCUPAR EL PUESTO DE:</span>
                    <span className="uppercase">{data.puesto}</span>
                  </div>
                </div>
                <div className="col-span-1 text-right flex flex-col justify-start">
                  <p className="text-[12px] mb-1">Folio</p>
                  <p className="text-[12px]">{data.folio}</p>
                </div>
              </div>

              {/* Formulario de Respuesta */}
              <div className="flex justify-between items-start mb-3 ml-8 mr-12">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[10px]">FECHA:</span>
                    <div className="w-48 border-b border-black inline-block"></div>
                  </div>
                  
                  <div className="flex flex-col items-center ml-12">
                    <p className="font-bold mb-2 tracking-widest text-[12px]">ACEPTADO</p>
                    <div className="flex gap-4">
                       <div className="border-2 border-black px-6 py-1 font-bold text-[12px]">( SI )</div>
                       <div className="border-2 border-black px-6 py-1 font-bold text-[12px]">( NO )</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 flex-1 ml-16 mt-6">
                   <div className="flex items-center justify-between">
                      <span className="font-bold tracking-widest text-[12px]">EN PROCESO DE SELECCIÓN</span>
                      <div className="border-2 border-black px-6 py-1 font-bold text-[12px]">(  )</div>
                   </div>
                   
                   <div className="flex items-end gap-2 pt-2">
                      <span className="text-[12px]">Fecha de respuesta:</span>
                      <div className="flex-1 border-b border-black h-4"></div>
                   </div>
                </div>
              </div>

              <div className="flex justify-end mb-4 mr-12">
                 <div className="w-64 text-center">
                   <div className="border-b border-black mb-2 h-10"></div>
                   <p className="font-bold text-[12px]">SELLO Y FIRMA</p>
                 </div>
              </div>

              {/* Footer Legal */}
              <div className="text-[9px] text-justify leading-tight mb-4">
                <p className="font-bold mb-1">¡Todos nuestros servicios son gratuitos!</p>
                <p>
                  "Este programa es de carácter público, no es patrocinado ni promovido por partido político alguno y sus recursos provienen de los 
                  impuestos que pagan los contribuyentes. Está prohibido el uso de este programa con fines políticos, electorales, de lucro y otros 
                  distintos a los establecidos. Quién haga uso indebido de los recursos de este programa deberá ser denunciado y sancionado de 
                  acuerdo con la ley aplicable y ante la autoridad competente"
                </p>
              </div>

              {/* Pleca (Pie de Página) */}
              {usaLogos && plecaPosicion === 'PIE' && (
                <div className="w-full mt-2 flex justify-center">
                  <img 
                    src={`${api.assetsUrl}/uploads/logos/pleca.png?t=${cacheBuster.current}`} 
                    crossOrigin="anonymous"
                    alt="Pleca Inferior" 
                    className="w-full max-h-24 object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              )}

            </div>
          )}
      </InstitutionalModal>
    </>
  );
}
