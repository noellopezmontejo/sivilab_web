import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  X,
  Copy,
  Check,
  Download,
  Printer,
  ExternalLink,
  Users,
  FileText,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Briefcase,
  AlertCircle,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles
} from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { InstitutionalLogos } from './InstitutionalLogos';

interface QrOfertaModalProps {
  isOpen: boolean;
  onClose: () => void;
  vacante?: any;
  empresa?: any;
  token?: string;
  isInline?: boolean;
}

export const QrOfertaModal: React.FC<QrOfertaModalProps> = ({
  isOpen,
  onClose,
  vacante,
  empresa,
  token,
  isInline = false
}) => {
  const isEmpresaMode = Boolean(empresa && !vacante);
  const [activeTab, setActiveTab] = useState<'qr' | 'postulaciones'>('qr');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [postulaciones, setPostulaciones] = useState<any[]>([]);
  const [loadingPostulaciones, setLoadingPostulaciones] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  // Determinar identificador público (GUID preferente si es GUID real, o numérico)
  const isGuid = vacante?.noVacante && vacante.noVacante.length >= 32 && !vacante.noVacante.startsWith('VAC-');
  const vacanteIdentificador = isGuid 
    ? vacante.noVacante 
    : (vacante?.cveVacante || vacante?.id || (vacante?.noVacante ? String(vacante.noVacante).replace(/^VAC-/i, '') : ''));
  const isEmpresaGuid = empresa?.noEmpresa && String(empresa.noEmpresa).length >= 32;
  const empresaIdentificador = isEmpresaGuid
    ? empresa.noEmpresa
    : (empresa?.cveEmpresa || empresa?.id || '');

  const vacanteFolio = isEmpresaMode
    ? (empresa?.cveEmpresa || empresa?.id || '—')
    : (vacante?.cveVacante || vacante?.id || (vacante?.noVacante ? String(vacante.noVacante).replace(/^VAC-/i, '') : '—'));
  const vacanteIdNumerico = vacante?.cveVacante || vacante?.id || (vacante?.noVacante ? String(vacante.noVacante).replace(/\D/g, '') : '');
  const vacantePuesto = isEmpresaMode
    ? 'Portal de Ofertas Certificadas'
    : (vacante?.puestoOfrecido || vacante?.puesto || 'Oferta de Empleo');
  const vacanteEmpresa = isEmpresaMode
    ? (empresa?.nombre || empresa?.razonSocial || 'Empresa Registrada en SNE')
    : (vacante?.empresa?.nombre || vacante?.empresaNombre || 'Empresa Registrada en SNE');
  const vacanteSalario = isEmpresaMode
    ? 'Múltiples vacantes certificadas vigentes'
    : (vacante?.salario ? `$${Number(vacante.salario).toLocaleString()} MXN / mes` : 'Salario a convenir');
  const vacanteMunicipio = isEmpresaMode
    ? (empresa?.municipio?.nombre || empresa?.municipioNombre || 'Chiapas')
    : (vacante?.municipio?.nombre || vacante?.municipioNombre || 'Chiapas');
  const vacantePlazas = vacante?.noPlazas || 1;

  // Token activo (prop o localStorage)
  const authToken = token || localStorage.getItem('token') || localStorage.getItem('sivilab_token') || '';

  // URL pública de la oferta o del portal genérico de empresa
  const basePath = (import.meta.env.BASE_URL || '/sivilab/').replace(/\/$/, '');
  const activeIdentificador = isEmpresaMode ? empresaIdentificador : vacanteIdentificador;
  const publicUrl = isEmpresaMode
    ? `${window.location.origin}${basePath}/empresa-qr/${empresaIdentificador}`
    : `${window.location.origin}${basePath}/oferta/${vacanteIdentificador}`;

  // Generar código QR en alta resolución cuando el modal se abre
  useEffect(() => {
    if (!isOpen || !activeIdentificador) return;

    QRCode.toDataURL(publicUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: '#235b4e', // Verde institucional SNE
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Error generando código QR:', err));

    // Consultar postulantes que han aplicado por QR (solo modo vacante individual)
    if (!isEmpresaMode && vacanteIdNumerico) {
      cargarPostulaciones();
    }
  }, [isOpen, vacanteIdentificador, publicUrl, vacanteIdNumerico]);

  const cargarPostulaciones = async () => {
    if (!vacanteIdNumerico) return;
    setLoadingPostulaciones(true);
    try {
      const data = await api.getPostulacionesPorVacante(authToken, vacanteIdNumerico);
      setPostulaciones(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Error al cargar postulaciones:', err);
      setPostulaciones([]);
    } finally {
      setLoadingPostulaciones(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('¡Enlace de postulación copiado al portapapeles!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR_Oferta_${vacanteFolio}_${vacantePuesto.replace(/\s+/g, '_')}.png`;
    link.click();
    toast.success('Código QR descargado correctamente');
  };

  const handlePrintPoster = () => {
    window.print();
  };

  const handleActualizarEstatus = async (idPostulacion: number, nuevoEstatus: string) => {
    setUpdatingId(idPostulacion);
    try {
      await api.actualizarEstatusPostulacion(authToken, idPostulacion, { estatus: nuevoEstatus });
      toast.success(`Estatus actualizado a: ${nuevoEstatus}`);
      await cargarPostulaciones();
    } catch (err: any) {
      toast.error('Error al actualizar estatus: ' + (err.message || ''));
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={isInline ? 'w-full text-left animate-fade-in' : 'fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-left animate-fade-in'}>
      <style>{`
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden;
          }
          #cartel-imprimible-sne, #cartel-imprimible-sne * {
            visibility: visible;
          }
          #cartel-imprimible-sne {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            margin: 0;
            padding: 28px;
            background: white !important;
            display: block !important;
            z-index: 99999;
          }
        }
      `}</style>

      <div className={`bg-white rounded-2xl border border-slate-200 relative overflow-hidden flex flex-col ${isInline ? 'w-full shadow-md' : 'shadow-2xl max-w-3xl w-full max-h-[92vh]'}`}>
        {/* Cabecera del Modal */}
        <div className="bg-gradient-to-r from-[#235b4e] via-[#1a473d] to-[#bc955c] px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
              <QrCode className="w-6 h-6 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-white/20 text-white font-mono">
                  Folio #{vacanteFolio}
                </span>
                <span className="text-[10px] font-bold text-amber-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Promoción Digital
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black tracking-tight leading-snug mt-0.5 line-clamp-1">
                {vacantePuesto}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de pestañas */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2 gap-2 text-xs font-bold uppercase tracking-wider shrink-0">
          <button
            onClick={() => setActiveTab('qr')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'qr'
                ? 'border-[#235b4e] text-[#235b4e]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Código QR y Cartel Oficial</span>
          </button>

          {!isEmpresaMode && (
            <button
              onClick={() => {
                setActiveTab('postulaciones');
                cargarPostulaciones();
              }}
              className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                activeTab === 'postulaciones'
                  ? 'border-[#235b4e] text-[#235b4e]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Candidatos Postulados por QR</span>
              <span className={`px-2 py-0.2 rounded-full text-[10px] font-black ${
                postulaciones.length > 0 ? 'bg-[#235b4e] text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {postulaciones.length}
              </span>
            </button>
          )}
        </div>

        {/* Contenido según pestaña */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'qr' ? (
            <div className="space-y-5">
              {/* Barra de Logos Institucionales en vista previa */}
              <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5">
                <InstitutionalLogos compact />
              </div>

              {/* Sección principal de código QR y datos */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Cuadro del Código QR */}
                <div className="md:col-span-5 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-emerald-50/50 to-amber-50/30 rounded-2xl border-2 border-dashed border-[#235b4e]/30">
                  {qrDataUrl ? (
                    <div className="bg-white p-3 rounded-xl shadow-md border border-slate-200">
                      <img
                        src={qrDataUrl}
                        alt="Código QR de la Vacante"
                        className="w-52 h-52 object-contain rounded-lg"
                      />
                    </div>
                  ) : (
                    <div className="w-52 h-52 flex items-center justify-center bg-slate-100 rounded-xl text-slate-400 font-medium text-xs">
                      Generando código QR...
                    </div>
                  )}

                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-3 flex items-center gap-1.5 text-center">
                    <QrCode className="w-3.5 h-3.5 text-[#235b4e]" />
                    Escanea con la cámara de tu celular
                  </p>
                </div>

                {/* Explicación y detalles de la oferta */}
                <div className="md:col-span-7 space-y-4">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-[#235b4e] text-[10px] font-black uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#235b4e]" />
                      Oferta Lista para Difusión
                    </div>
                    <h4 className="text-xl font-black text-slate-800 leading-tight">
                      {vacantePuesto}
                    </h4>
                    <p className="text-xs font-semibold text-slate-600">
                      {vacanteEmpresa}
                    </p>
                  </div>

                  {/* Ficha rápida */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Salario Ofrecido
                      </span>
                      <span className="text-sm font-black text-[#9f2241]">
                        {vacanteSalario}
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Plazas Disponibles
                      </span>
                      <span className="text-sm font-black text-slate-800">
                        {vacantePlazas} {vacantePlazas === 1 ? 'plaza' : 'plazas'}
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Ubicación
                      </span>
                      <span className="text-xs font-bold text-slate-700 truncate block">
                        {vacanteMunicipio}, Chiapas
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Folio Institucional
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-700">
                        #{vacanteFolio}
                      </span>
                    </div>
                  </div>

                  {/* Caja de Enlace Directo */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Enlace Web Abierto (Postulación en Línea)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={publicUrl}
                        className="flex-1 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-700 select-all focus:outline-none"
                      />
                      <button
                        onClick={handleCopyLink}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                          copied
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-900 text-white'
                        }`}
                        title="Copiar enlace"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copiado' : 'Copiar'}</span>
                      </button>
                      <a
                        href={publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#235b4e] border border-emerald-200 transition-colors"
                        title="Abrir formulario público en nueva pestaña"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Botonera de descarga y cartel */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="text-xs text-slate-500 font-medium">
                  Ideal para compartir en redes sociales, WhatsApp o colocar en carteleras de ferias de empleo.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadQr}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-2xs inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4 text-[#235b4e]" />
                    <span>Descargar QR (PNG)</span>
                  </button>

                  <button
                    onClick={handlePrintPoster}
                    className="px-4 py-2 bg-[#235b4e] hover:bg-[#1b473c] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm hover:shadow inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir Cartel Oficial</span>
                  </button>
                </div>
              </div>

              {/* Vista previa del Cartel Oficial Imprimible (Oculto en pantalla normal, visible al imprimir) */}
              <div id="cartel-imprimible-sne" className="hidden print:block p-8 bg-white border-4 border-[#235b4e] rounded-3xl text-center space-y-5">
                {/* Logos Institucionales Oficiales */}
                <InstitutionalLogos />

                <div className="flex items-center justify-between pt-1">
                  <div className="text-left">
                    <p className="text-xs text-[#235b4e] font-black uppercase tracking-wider">
                      Bolsa Digital de Trabajo Oficial · SIVILAB
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-300">
                      Folio: #{vacanteFolio}
                    </span>
                  </div>
                </div>

                <div className="py-4 space-y-3">
                  <span className="px-4 py-1.5 rounded-full bg-emerald-100 text-[#235b4e] text-xs font-black uppercase tracking-widest inline-block">
                    Vacante Disponible
                  </span>
                  <h2 className="text-4xl font-black text-slate-900 tracking-tight">
                    {vacantePuesto}
                  </h2>
                  <p className="text-lg font-bold text-slate-600">
                    {vacanteEmpresa}
                  </p>
                  <p className="text-3xl font-black text-[#9f2241] mt-2">
                    {vacanteSalario}
                  </p>
                  <p className="text-sm font-semibold text-slate-600">
                    Ubicación: <span className="font-bold text-slate-900">{vacanteMunicipio}, Chiapas</span> · Plazas: <span className="font-bold text-slate-900">{vacantePlazas}</span>
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border-2 border-dashed border-[#235b4e]/40 max-w-sm mx-auto">
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt="Código QR"
                      className="w-64 h-64 object-contain rounded-xl shadow-lg border border-slate-200 bg-white p-2"
                    />
                  )}
                  <h3 className="text-base font-black text-slate-900 mt-4 uppercase tracking-wider">
                    ¡Escanea el código QR y postúlate aquí!
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    Usa la cámara de tu teléfono para llenar tu solicitud de empleo en línea.
                  </p>
                  <p className="text-[11px] font-mono text-[#235b4e] mt-2 break-all font-bold">
                    {publicUrl}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <div className="text-xs text-slate-500 flex justify-between items-center">
                    <span>Trámite 100% gratuito · Servicio Nacional de Empleo Chiapas</span>
                    <span>Personal del SNE se pondrá en contacto contigo</span>
                  </div>
                  <img
                    src={`${api.assetsUrl}/uploads/logos/pleca.png`}
                    alt="Pleca Institucional SNE Chiapas"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    className="w-full h-auto max-h-12 object-contain mx-auto"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Pestaña: Postulaciones recibidas mediante QR */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                    Candidatos Postulados por QR / Web Abierta
                  </h4>
                  <p className="text-xs text-slate-500">
                    Prospectos capturados que esperan ser contactados por un consejero del SNE.
                  </p>
                </div>
                <button
                  onClick={cargarPostulaciones}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Actualizar Lista
                </button>
              </div>

              {loadingPostulaciones ? (
                <div className="py-12 text-center text-slate-500 text-xs font-medium">
                  Cargando postulaciones de la vacante...
                </div>
              ) : postulaciones.length === 0 ? (
                <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 p-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <h5 className="text-sm font-bold text-slate-700">Sin postulaciones registradas por QR aún</h5>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Comparte el código QR o el enlace público para que los candidatos comiencen a registrarse.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {postulaciones.map((p: any) => (
                    <div
                      key={p.IdPostulacion || p.idPostulacion}
                      className="p-4 bg-white rounded-xl border border-slate-200 hover:border-[#235b4e]/40 transition-all shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                              {p.FolioPostulacion || p.folioPostulacion}
                            </span>
                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              p.Estatus === 'Contactado' || p.estatus === 'Contactado'
                                ? 'bg-blue-100 text-blue-800'
                                : p.Estatus === 'Canalizado' || p.estatus === 'Canalizado'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}>
                              {p.Estatus || p.estatus}
                            </span>
                          </div>
                          <h5 className="text-sm font-black text-slate-800 mt-1">
                            {p.NombreCompleto || p.nombreCompleto || `${p.Nombre || p.nombre} ${p.Paterno || p.paterno} ${p.Materno || p.materno || ''}`}
                          </h5>
                          {p.Curp && (
                            <span className="text-[10px] font-mono text-slate-400">
                              CURP: {p.Curp}
                            </span>
                          )}
                        </div>

                        {/* Botones de contacto y CV */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {(p.Telefono || p.telefono) && (
                            <a
                              href={`tel:${p.Telefono || p.telefono}`}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                              title="Llamar al candidato"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{p.Telefono || p.telefono}</span>
                            </a>
                          )}

                          {(p.Telefono || p.telefono) && (
                            <a
                              href={`https://wa.me/52${String(p.Telefono || p.telefono).replace(/\D/g, '')}?text=${encodeURIComponent(`Hola ${p.Nombre || p.nombre || ''}, te contactamos del Servicio Nacional de Empleo Chiapas respecto a tu postulación para la vacante de ${vacantePuesto}.`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                              title="Contactar por WhatsApp"
                            >
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {(p.Email || p.email) && (
                            <a
                              href={`mailto:${p.Email || p.email}?subject=${encodeURIComponent(`Contacto SNE Chiapas - Vacante: ${vacantePuesto}`)}`}
                              className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                              title="Enviar correo electrónico"
                            >
                              <Mail className="w-3.5 h-3.5 text-slate-500" />
                              <span>Email</span>
                            </a>
                          )}

                          {(p.CvUrl || p.cvUrl) && (
                            <a
                              href={p.CvUrl || p.cvUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                              title="Ver Currículum Vitae"
                            >
                              <FileText className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Ver CV</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Detalles del candidato */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-2 border-t border-slate-100 text-slate-600">
                        <div>
                          <span className="text-slate-400 font-bold block text-[9px] uppercase">Municipio</span>
                          <span>{p.Municipio || p.municipio || 'No especificado'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-bold block text-[9px] uppercase">Escolaridad</span>
                          <span>{p.Escolaridad || p.escolaridad || 'No especificada'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-bold block text-[9px] uppercase">Fecha de Registro</span>
                          <span>{new Date(p.FechaRegistro || p.fechaRegistro).toLocaleString()}</span>
                        </div>
                      </div>

                      {(p.Experiencia || p.experiencia) && (
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 text-xs text-slate-700">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                            Experiencia / Perfil:
                          </span>
                          <p className="whitespace-pre-line text-[11px] leading-relaxed">
                            {p.Experiencia || p.experiencia}
                          </p>
                        </div>
                      )}

                      {/* Acciones de Consejero (Cambiar estatus) */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          Acción de Consejero SNE:
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={updatingId === (p.IdPostulacion || p.idPostulacion)}
                            onClick={() => handleActualizarEstatus(p.IdPostulacion || p.idPostulacion, 'Contactado')}
                            className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer"
                          >
                            Marcar Contactado
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === (p.IdPostulacion || p.idPostulacion)}
                            onClick={() => handleActualizarEstatus(p.IdPostulacion || p.idPostulacion, 'Canalizado')}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer"
                          >
                            Canalizar
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === (p.IdPostulacion || p.idPostulacion)}
                            onClick={() => handleActualizarEstatus(p.IdPostulacion || p.idPostulacion, 'Descartado')}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer"
                          >
                            Descartar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pie del modal */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
