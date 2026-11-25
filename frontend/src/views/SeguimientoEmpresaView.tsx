import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Building2,
  Search,
  CheckCircle2,
  Clock,
  Briefcase,
  Users,
  MapPin,
  DollarSign,
  Calendar,
  ExternalLink,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  FileCheck2
} from 'lucide-react';
import { api } from '../services/api';

export default function SeguimientoEmpresaView() {
  const { folio: folioParam } = useParams<{ folio?: string }>();
  const navigate = useNavigate();

  const [folioInput, setFolioInput] = useState(folioParam || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any | null>(null);

  const buscarFolio = async (folioToFetch: string) => {
    const clean = folioToFetch.trim().toUpperCase();
    if (!clean) {
      setError('Ingresa un folio válido (ejemplo: EMP-20261125-7325).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.consultarSeguimientoEmpresa(clean);
      setData(res);
    } catch (err: any) {
      setData(null);
      setError(err?.message?.includes('404') || err?.message?.includes('No se encontró')
        ? `No encontramos ninguna solicitud con el folio "${clean}". Verifica que esté escrito correctamente.`
        : 'Ocurrió un error al consultar el estatus. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (folioParam) {
      setFolioInput(folioParam);
      buscarFolio(folioParam);
    }
  }, [folioParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = folioInput.trim().toUpperCase();
    if (!clean) return;
    if (clean !== (folioParam || '').toUpperCase()) {
      navigate(`/seguimiento-empresa/${encodeURIComponent(clean)}`);
    } else {
      buscarFolio(clean);
    }
  };

  const estatusSolicitud = data?.EstatusSolicitud || data?.estatusSolicitud || 'Nueva';
  const cveVacante = data?.CveVacante || data?.cveVacante;
  const empresaRegistrada = Boolean(data?.EmpresaRegistrada || data?.empresaRegistrada || data?.CveEmpresa || data?.cveEmpresa);
  const vacanteEstatusTexto = data?.VacanteEstatusTexto || data?.vacanteEstatusTexto || 'Pendiente de Publicación';
  const vacanteEstatusCodigo = data?.VacanteEstatusCodigo ?? data?.vacanteEstatusCodigo;
  const totalPostulacionesQR = data?.TotalPostulacionesQR ?? data?.totalPostulacionesQR ?? 0;

  const stepIndex =
    estatusSolicitud === 'Atendida' || cveVacante
      ? 3
      : estatusSolicitud === 'EnAtencion'
        ? 2
        : 1;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-left">
      {/* Cabecera Institucional */}
      <header className="bg-gradient-to-r from-[#235b4e] via-[#1b473c] to-[#bc955c] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <Link
              to="/vacantes"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Bolsa de Trabajo</span>
            </Link>

            <Link
              to="/publicar-oferta"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#bc955c] hover:bg-[#a68149] text-white px-3.5 py-1.5 rounded-lg transition-colors shadow-xs"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Publicar Nueva Vacante</span>
            </Link>
          </div>

          <span className="text-[10px] font-black uppercase tracking-widest text-amber-200 block">
            Servicio Nacional de Empleo · Chiapas
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
            Seguimiento de Solicitud Empresarial
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1">
            Consulta en tiempo real el avance de tu registro de empresa, tu vacante publicada y los candidatos postulados.
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Buscador por Folio */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={folioInput}
              onChange={(e) => setFolioInput(e.target.value.toUpperCase())}
              placeholder="Ingresa tu folio de solicitud (ej. EMP-20261125-7325)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer disabled:opacity-60 shrink-0"
          >
            {loading ? 'Consultando...' : 'Consultar Estatus'}
          </button>
        </form>

        {/* Mensaje de error */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-800">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold">No fue posible mostrar la solicitud</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Resultados */}
        {data && (
          <div className="space-y-6 animate-fade-in">
            {/* 1. Línea de tiempo del Estatus de la Solicitud */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Folio de Seguimiento
                  </span>
                  <span className="text-lg font-mono font-black text-[#235b4e]">
                    {data.FolioSolicitud || data.folioSolicitud}
                  </span>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                  estatusSolicitud === 'Atendida'
                    ? 'bg-emerald-100 text-emerald-800'
                    : estatusSolicitud === 'EnAtencion'
                      ? 'bg-blue-100 text-blue-800'
                      : estatusSolicitud === 'Descartada'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                }`}>
                  {estatusSolicitud === 'EnAtencion' ? 'En Atención por Consejero' : estatusSolicitud}
                </span>
              </div>

              {/* Stepper visual */}
              {estatusSolicitud !== 'Descartada' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className={`p-3.5 rounded-xl border ${stepIndex >= 1 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-2 font-bold text-xs text-[#235b4e]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>1. Solicitud Recibida</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Registrada el {new Date(data.FechaRegistro || data.fechaRegistro).toLocaleDateString('es-MX')}.
                    </p>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${stepIndex >= 2 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 opacity-70'}`}>
                    <div className="flex items-center gap-2 font-bold text-xs text-slate-800">
                      {stepIndex >= 2 ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Clock className="w-4 h-4 text-slate-400" />}
                      <span>2. En Atención SNE</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {data.AtendidoPor || data.atendidoPor
                        ? `Atendida por: ${data.AtendidoPor || data.atendidoPor}`
                        : 'Un consejero validará tus datos en breve.'}
                    </p>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${stepIndex >= 3 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 opacity-70'}`}>
                    <div className="flex items-center gap-2 font-bold text-xs text-slate-800">
                      {stepIndex >= 3 ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Clock className="w-4 h-4 text-slate-400" />}
                      <span>3. Validada y Publicada</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {cveVacante
                        ? `Vacante publicada con Folio #${cveVacante}.`
                        : 'Pendiente de publicación en Bolsa SNE.'}
                    </p>
                  </div>
                </div>
              )}

              {(data.ObservacionesConsejero || data.observacionesConsejero) && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900">
                  <span className="font-bold block mb-0.5">Nota del Consejero SNE:</span>
                  {data.ObservacionesConsejero || data.observacionesConsejero}
                </div>
              )}
            </div>

            {/* 2. Tarjetas de Estatus: Empresa y Vacante */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Estatus de la Empresa */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#bc955c]" />
                    Estatus de la Empresa
                  </span>
                  <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    empresaRegistrada ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {empresaRegistrada ? 'Validada en SIVILAB' : 'En Validación'}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-black text-slate-800">
                    {data.EmpresaOficialNombre || data.empresaOficialNombre || data.NombreEmpresa || data.nombreEmpresa}
                  </h3>
                  {(data.Giro || data.giro) && (
                    <p className="text-xs text-slate-500 mt-0.5">{data.Giro || data.giro}</p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                  <p><strong className="text-slate-700">Contacto:</strong> {data.ContactoNombre || data.contactoNombre || 'No especificado'}</p>
                  <p><strong className="text-slate-700">Municipio:</strong> {data.Municipio || data.municipio || 'Chiapas'}</p>
                  {(data.CveEmpresa || data.cveEmpresa) && (
                    <p className="font-mono text-[11px] text-[#235b4e] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 inline mr-1" />
                      Clave Empresa SNE: #{data.CveEmpresa || data.cveEmpresa}
                    </p>
                  )}
                </div>
              </div>

              {/* Estatus de la Vacante */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-[#235b4e]" />
                    Estatus de la Vacante
                  </span>
                  <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    vacanteEstatusCodigo === 1
                      ? 'bg-emerald-100 text-emerald-800'
                      : cveVacante
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}>
                    {vacanteEstatusTexto}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-black text-slate-800">
                    {data.VacantePuestoOficial || data.vacantePuestoOficial || data.PuestoOfrecido || data.puestoOfrecido || 'Vacante en Proceso'}
                  </h3>
                  {cveVacante && (
                    <span className="text-xs font-mono font-bold text-[#235b4e]">
                      Folio de Vacante Oficial: #{cveVacante}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-[#bc955c]" />
                    <span>
                      {(data.VacanteSalarioOficial ?? data.Salario ?? data.salario)
                        ? `$${Number(data.VacanteSalarioOficial ?? data.Salario ?? data.salario).toLocaleString()} MXN`
                        : 'A convenir'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-500" />
                    <span>{data.VacantePlazasOficial ?? data.NoPlazas ?? data.noPlazas ?? 1} plaza(s)</span>
                  </div>
                  {(data.VacanteVigencia || data.vacanteVigencia) && (
                    <div className="flex items-center gap-1.5 col-span-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Vigencia: {new Date(data.VacanteVigencia || data.vacanteVigencia).toLocaleDateString('es-MX')}</span>
                    </div>
                  )}
                </div>

                {cveVacante && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#235b4e] bg-emerald-50 px-2.5 py-1 rounded-lg">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{totalPostulacionesQR} postulado(s) por QR</span>
                    </div>

                    <Link
                      to={`/oferta/${cveVacante}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold rounded-lg transition-colors"
                    >
                      <span>Ver Oferta Pública</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {!data && !error && !loading && (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
            <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-sm font-bold text-slate-700">Consulta el avance de tu registro</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Escribe el folio que recibiste al publicar tu vacante exprés (por ejemplo <span className="font-mono text-[#235b4e] font-bold">EMP-20261125-7325</span>) para ver si ya fue validada y publicada.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
