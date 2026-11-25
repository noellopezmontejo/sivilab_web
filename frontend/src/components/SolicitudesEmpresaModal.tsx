import React, { useEffect, useState } from 'react';
import {
  Building2,
  X,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  DollarSign,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  MessageCircle,
  Sparkles,
  Link2
} from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';

interface SolicitudesEmpresaModalProps {
  isOpen: boolean;
  onClose: () => void;
  consejeroNombre?: string;
  onCountChange?: (nuevasCount: number) => void;
}

export const SolicitudesEmpresaModal: React.FC<SolicitudesEmpresaModalProps> = ({
  isOpen,
  onClose,
  consejeroNombre,
  onCountChange
}) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [spPendiente, setSpPendiente] = useState(false);
  const [filtroEstatus, setFiltroEstatus] = useState<string>('Todas');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [vacanteVinculada, setVacanteVinculada] = useState<Record<number, string>>({});

  const basePath = (import.meta.env.BASE_URL || '/sivilab/').replace(/\/$/, '');
  const getSeguimientoUrl = (folio: string) => `${window.location.origin}${basePath}/seguimiento-empresa/${encodeURIComponent(folio)}`;

  const cargarSolicitudes = async (estatus = filtroEstatus) => {
    setLoading(true);
    try {
      const res = await api.getSolicitudesEmpresaPublica(estatus, 1);
      const list = Array.isArray(res?.items) ? res.items : [];
      setItems(list);
      setSpPendiente(Boolean(res?.spPendiente));

      if (onCountChange && estatus === 'Todas') {
        const nuevas = list.filter((s: any) => (s.Estatus || s.estatus) === 'Nueva').length;
        onCountChange(nuevas);
      }
    } catch (err: any) {
      toast.error('Error al cargar solicitudes de empresas: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      cargarSolicitudes(filtroEstatus);
    }
  }, [isOpen, filtroEstatus]);

  const handleCambiarEstatus = async (id: number, nuevoEstatus: string, currentCveVacante?: number) => {
    setUpdatingId(id);
    try {
      const inputVal = vacanteVinculada[id];
      const cveVac = inputVal ? Number(inputVal) : currentCveVacante;
      await api.actualizarEstatusSolicitudEmpresa(
        id,
        nuevoEstatus,
        consejeroNombre || 'Consejero SNE',
        cveVac && cveVac > 0 ? cveVac : undefined
      );
      toast.success(`Solicitud actualizada a: ${nuevoEstatus}`);
      await cargarSolicitudes(filtroEstatus);
    } catch (err: any) {
      toast.error('No se pudo actualizar el estatus: ' + (err.message || ''));
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-left animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Cabecera */}
        <div className="bg-gradient-to-r from-[#235b4e] via-[#1a473d] to-[#bc955c] px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
              <Building2 className="w-6 h-6 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-white/20 text-white">
                  Publicar Ofertas Exprés
                </span>
                <span className="text-[10px] font-bold text-amber-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Captación Web Abierta
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                Empresas Registradas sin Cuenta (/publicar-oferta)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de filtros */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {['Todas', 'Nueva', 'EnAtencion', 'Atendida', 'Descartada'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFiltroEstatus(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filtroEstatus === st
                    ? 'bg-[#235b4e] text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st === 'EnAtencion' ? 'En Atención' : st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => cargarSolicitudes(filtroEstatus)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {spPendiente && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Pendiente ejecutar script en Base de Datos (SSMS)</p>
                <p className="mt-1 text-amber-800">
                  Para almacenar y listar aquí las empresas que llenan <code className="font-mono bg-amber-100 px-1 rounded">/publicar-oferta</code>, ejecuta el archivo <code className="font-mono bg-amber-100 px-1 rounded">scripBD/sprint70b_solicitudes_empresa.sql</code> en SQL Server Management Studio.
                </p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-slate-500 text-xs font-medium">
              Cargando solicitudes de empresas...
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 p-8 space-y-2">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">
                No hay solicitudes de empresas en esta vista
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Cuando una empresa llene el formulario exprés en <span className="font-mono text-[#235b4e]">/sivilab/publicar-oferta</span>, aparecerá aquí lista para ser contactada por un consejero.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((s: any) => {
                const id = s.IdSolicitud || s.idSolicitud;
                const folio = s.FolioSolicitud || s.folioSolicitud;
                const empresa = s.NombreEmpresa || s.nombreEmpresa;
                const contacto = s.ContactoNombre || s.contactoNombre;
                const telefono = s.Telefono || s.telefono;
                const email = s.Email || s.email;
                const municipio = s.Municipio || s.municipio;
                const puesto = s.PuestoOfrecido || s.puestoOfrecido;
                const salario = s.Salario ?? s.salario;
                const plazas = s.NoPlazas ?? s.noPlazas ?? 1;
                const descripcion = s.Descripcion || s.descripcion;
                const giro = s.Giro || s.giro;
                const estatus = s.Estatus || s.estatus || 'Nueva';
                const fecha = s.FechaRegistro || s.fechaRegistro;

                return (
                  <div
                    key={id}
                    className="p-4 bg-white rounded-xl border border-slate-200 hover:border-[#235b4e]/40 transition-all shadow-2xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {folio}
                          </span>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            estatus === 'Atendida'
                              ? 'bg-emerald-100 text-emerald-800'
                              : estatus === 'EnAtencion'
                                ? 'bg-blue-100 text-blue-800'
                                : estatus === 'Descartada'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                          }`}>
                            {estatus === 'EnAtencion' ? 'En Atención' : estatus}
                          </span>
                          {fecha && (
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(fecha).toLocaleString('es-MX')}
                            </span>
                          )}
                        </div>

                        <h4 className="text-base font-black text-slate-800 mt-1.5">
                          {empresa}
                        </h4>
                        {giro && (
                          <p className="text-xs text-slate-500 font-medium">{giro}</p>
                        )}
                      </div>

                      {/* Botones de contacto directo */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {telefono && (
                          <a
                            href={`tel:${telefono}`}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{telefono}</span>
                          </a>
                        )}
                        {telefono && (
                          <a
                            href={`https://wa.me/52${String(telefono).replace(/\D/g, '')}?text=${encodeURIComponent(`Hola ${contacto || ''}, le contactamos del Servicio Nacional de Empleo (SNE) Chiapas respecto a su solicitud (${folio}) para publicar la vacante de ${puesto || 'empleo'} en ${empresa}. Puede consultar su avance aquí: ${getSeguimientoUrl(folio)}`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(getSeguimientoUrl(folio));
                            toast.success('Enlace de seguimiento copiado');
                          }}
                          className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Copiar enlace de seguimiento para la empresa"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Link Seguimiento</span>
                        </button>
                        {email && (
                          <a
                            href={`mailto:${email}`}
                            className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Detalles de la vacante solicitada */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#235b4e] shrink-0" />
                        <span className="font-bold truncate">{puesto || 'Sin puesto especificado'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{municipio || 'Chiapas'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />
                        <span>{salario ? `$${Number(salario).toLocaleString()} MXN` : 'A convenir'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{plazas} plaza(s) · Contacto: {contacto || 'N/D'}</span>
                      </div>
                    </div>

                    {descripcion && (
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 text-xs text-slate-600">
                        {descripcion}
                      </div>
                    )}

                    {/* Acciones de Consejero */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          Folio Vacante SIVILAB:
                        </span>
                        <input
                          type="number"
                          placeholder={s.CveVacante ? `#${s.CveVacante}` : 'Ej. 116867'}
                          value={vacanteVinculada[id] ?? (s.CveVacante ? String(s.CveVacante) : '')}
                          onChange={(e) => setVacanteVinculada((prev) => ({ ...prev, [id]: e.target.value }))}
                          className="w-28 px-2 py-1 text-xs font-mono font-bold border border-slate-300 rounded bg-slate-50 text-slate-800"
                          title="Opcional: vincular folio de vacante oficial creada en SIVILAB"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={updatingId === id}
                          onClick={() => handleCambiarEstatus(id, 'EnAtencion', s.CveVacante)}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[10px] font-bold uppercase cursor-pointer"
                        >
                          En Atención
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === id}
                          onClick={() => handleCambiarEstatus(id, 'Atendida', s.CveVacante)}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Marcar Atendida</span>
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === id}
                          onClick={() => handleCambiarEstatus(id, 'Descartada', s.CveVacante)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Descartar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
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
