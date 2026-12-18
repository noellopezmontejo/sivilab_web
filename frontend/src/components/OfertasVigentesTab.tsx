import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Eye,
  Filter,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  X
} from 'lucide-react';
import { api } from '../services/api';

interface OfertasVigentesTabProps {
  token: string;
  onInspectOferta?: (vacante: any) => void;
}

type EstatusFilter =
  | 'VIGENTES'
  | 'TODAS'
  | '1'
  | '8'
  | '7'
  | '9'
  | 'VENCIDAS'
  | '3';

interface OfertaItem {
  raw: any;
  vacId: number | string;
  estatus: number;
  isCancelada: boolean;
  isVencida: boolean;
  vigDate: Date | null;
  diffDays: number | null;
  empresaNombre: string;
  oficinaNombre: string;
}

function parseVigenciaDate(vigenciaStr?: string | null): Date | null {
  if (!vigenciaStr) return null;
  const datePart = String(vigenciaStr).split('T')[0];
  const parts = datePart.split('-');
  let d: Date;
  if (parts.length === 3) {
    d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  } else {
    d = new Date(vigenciaStr);
  }
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEstatusBadge(item: OfertaItem) {
  if (item.isCancelada) {
    return { label: 'Cancelada', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (item.isVencida) {
    return { label: 'Vencida', cls: 'bg-slate-200 text-slate-700 border-slate-300' };
  }
  const est = item.estatus;
  if (est === 8 || item.raw.publicarBUE) {
    return { label: 'Certificada BUET', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  }
  if (est === 7) {
    return { label: 'Solo Colocación', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (est === 9) {
    return { label: 'Bolsa Interna', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
  }
  return { label: 'Vigente', cls: 'bg-sky-50 text-sky-800 border-sky-200' };
}

export const OfertasVigentesTab: React.FC<OfertasVigentesTabProps> = ({ token, onInspectOferta }) => {
  const [vacantes, setVacantes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [oficinaFilter, setOficinaFilter] = useState<string>('TODAS');
  const [empresaFilter, setEmpresaFilter] = useState<string>('TODAS');
  const [estatusFilter, setEstatusFilter] = useState<EstatusFilter>('VIGENTES');

  const loadVacantes = async () => {
    if (!token) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getVacantes(token);
      setVacantes(Array.isArray(res) ? res : []);
    } catch (err: any) {
      console.error('Error cargando ofertas:', err);
      setErrorMsg(err?.message || 'No se pudieron cargar las ofertas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVacantes();
  }, [token]);

  const allItems = useMemo<OfertaItem[]>(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const hoyMs = hoy.getTime();

    const list = vacantes.map((v) => {
      const estatus = Number(v.estatus ?? 1);
      const vigDate = parseVigenciaDate(v.vigencia);
      const diffDays = vigDate ? Math.round((vigDate.getTime() - hoyMs) / (1000 * 60 * 60 * 24)) : null;
      const isCancelada = estatus === 3;
      const isVencida = !isCancelada && (estatus === 2 || (diffDays !== null && diffDays < 0));
      const empresaNombre = String(
        v.empresa?.nombre || v.empresa?.razonSocial || v.nombreEmpresa || 'Empresa Confidencial'
      ).trim();
      const oficinaNombre = String(v.oficinaNombre || 'Sin oficina asignada').trim();

      return {
        raw: v,
        vacId: v.id ?? v.cveVacante,
        estatus,
        isCancelada,
        isVencida,
        vigDate,
        diffDays,
        empresaNombre,
        oficinaNombre
      };
    });

    // Ordenar: vigentes próximas a vencer primero, luego abiertas, luego vencidas/canceladas
    list.sort((a, b) => {
      const aInactive = a.isCancelada || a.isVencida;
      const bInactive = b.isCancelada || b.isVencida;
      if (aInactive !== bInactive) return aInactive ? 1 : -1;

      if (!aInactive && !bInactive) {
        if (a.vigDate && b.vigDate) {
          const diff = a.vigDate.getTime() - b.vigDate.getTime();
          if (diff !== 0) return diff;
        } else if (a.vigDate && !b.vigDate) {
          return -1;
        } else if (!a.vigDate && b.vigDate) {
          return 1;
        }
      }
      return Number(b.vacId || 0) - Number(a.vacId || 0);
    });

    return list;
  }, [vacantes]);

  const oficinasOpciones = useMemo(() => {
    return Array.from(new Set(allItems.map((i) => i.oficinaNombre))).sort((a, b) => a.localeCompare(b, 'es'));
  }, [allItems]);

  const empresasOpciones = useMemo(() => {
    const source =
      oficinaFilter === 'TODAS' ? allItems : allItems.filter((i) => i.oficinaNombre === oficinaFilter);
    return Array.from(new Set(source.map((i) => i.empresaNombre))).sort((a, b) => a.localeCompare(b, 'es'));
  }, [allItems, oficinaFilter]);

  const ofertasFiltradas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      // Filtro de estatus
      if (estatusFilter === 'VIGENTES') {
        if (item.isCancelada || item.isVencida) return false;
      } else if (estatusFilter === 'VENCIDAS') {
        if (!item.isVencida) return false;
      } else if (estatusFilter === '3') {
        if (!item.isCancelada) return false;
      } else if (estatusFilter !== 'TODAS') {
        if (item.isCancelada || item.isVencida) return false;
        if (String(item.estatus) !== estatusFilter) return false;
      }

      if (oficinaFilter !== 'TODAS' && item.oficinaNombre !== oficinaFilter) return false;
      if (empresaFilter !== 'TODAS' && item.empresaNombre !== empresaFilter) return false;

      if (!q) return true;
      const v = item.raw;
      const folio = String(item.vacId ?? '');
      const noVacante = String(v.noVacante ?? '');
      const folioSilap = String(v.folioSilap ?? v.folioSIISNE ?? '');
      const puesto = String(v.puestoOfrecido ?? '');
      return (
        folio.toLowerCase().includes(q) ||
        noVacante.toLowerCase().includes(q) ||
        folioSilap.toLowerCase().includes(q) ||
        puesto.toLowerCase().includes(q) ||
        item.empresaNombre.toLowerCase().includes(q)
      );
    });
  }, [allItems, estatusFilter, oficinaFilter, empresaFilter, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    oficinaFilter !== 'TODAS' ||
    empresaFilter !== 'TODAS' ||
    estatusFilter !== 'VIGENTES';

  const handleResetFilters = () => {
    setSearchQuery('');
    setOficinaFilter('TODAS');
    setEmpresaFilter('TODAS');
    setEstatusFilter('VIGENTES');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Motor de búsqueda y filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-[#235b4e] uppercase tracking-wider flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#bc955c]" />
              <span>Buscador y Listado de Ofertas</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                {ofertasFiltradas.length}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Motor de búsqueda por folio, puesto o empresa, con filtros por oficina, empresa y estatus (ordenadas por próximas a vencer).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadVacantes}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
          {/* Caja única de búsqueda */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por folio, puesto o empresa..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtro por Oficina */}
          <div className="relative">
            <select
              value={oficinaFilter}
              onChange={(e) => {
                setOficinaFilter(e.target.value);
                setEmpresaFilter('TODAS');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
            >
              <option value="TODAS">Oficina: Todas ({oficinasOpciones.length})</option>
              {oficinasOpciones.map((of) => (
                <option key={of} value={of}>
                  Oficina: {of}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Empresa */}
          <div>
            <select
              value={empresaFilter}
              onChange={(e) => setEmpresaFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
            >
              <option value="TODAS">Empresa: Todas ({empresasOpciones.length})</option>
              {empresasOpciones.map((emp) => (
                <option key={emp} value={emp}>
                  {emp}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Estatus de la Oferta */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5">
            <Filter className="w-3.5 h-3.5 text-[#235b4e] shrink-0" />
            <select
              value={estatusFilter}
              onChange={(e) => setEstatusFilter(e.target.value as EstatusFilter)}
              className="w-full bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="VIGENTES">Estatus: Vigentes (Todas)</option>
              <option value="8">Estatus: Certificada BUET</option>
              <option value="7">Estatus: Solo Colocación</option>
              <option value="9">Estatus: Bolsa Interna</option>
              <option value="1">Estatus: Vigente sin certificar</option>
              <option value="VENCIDAS">Estatus: Vencidas</option>
              <option value="3">Estatus: Canceladas</option>
              <option value="TODAS">Estatus: Todos</option>
            </select>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* Listado en tabla */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[10px] font-extrabold border-b border-slate-200">
                <th className="p-3.5">Folio</th>
                <th className="p-3.5">Puesto Ofrecido</th>
                <th className="p-3.5">Empresa</th>
                <th className="p-3.5">Oficina</th>
                <th className="p-3.5 text-right">Salario</th>
                <th className="p-3.5 text-center">Plazas</th>
                <th className="p-3.5">Vigencia</th>
                <th className="p-3.5">Estatus</th>
                <th className="p-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && vacantes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-500">
                    Cargando listado de ofertas...
                  </td>
                </tr>
              ) : ofertasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-400 italic">
                    No se encontraron ofertas con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                ofertasFiltradas.map((item) => {
                  const { raw: v, vacId, vigDate, diffDays, empresaNombre, oficinaNombre, isCancelada, isVencida } = item;
                  const estBadge = getEstatusBadge(item);
                  const municipioNombre = v.municipio?.nombre || 'Chiapas';
                  const salarioNum = Number(v.salario ?? 0);

                  let vigText = 'Vigencia abierta';
                  let vigCls = 'bg-slate-100 text-slate-600 border-slate-200';
                  if (isCancelada) {
                    vigText = 'Cancelada';
                    vigCls = 'bg-rose-50 text-rose-700 border-rose-200';
                  } else if (isVencida) {
                    vigText = 'Vencida';
                    vigCls = 'bg-slate-200 text-slate-700 border-slate-300';
                  } else if (diffDays !== null && vigDate) {
                    if (diffDays === 0) {
                      vigText = '¡Vence hoy!';
                      vigCls = 'bg-rose-50 text-rose-700 border-rose-200 font-extrabold';
                    } else if (diffDays <= 7) {
                      vigText = diffDays === 1 ? 'Vence mañana' : `En ${diffDays} días`;
                      vigCls = 'bg-amber-50 text-amber-800 border-amber-200 font-extrabold';
                    } else {
                      vigText = `Faltan ${diffDays} días`;
                      vigCls = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                    }
                  }

                  return (
                    <tr key={vacId} className="hover:bg-slate-50/90 transition-colors">
                      <td className="p-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          #{vacId}
                        </span>
                      </td>
                      <td className="p-3.5 max-w-[260px]">
                        <div className="font-bold text-slate-800 truncate" title={v.puestoOfrecido}>
                          {v.puestoOfrecido || 'Sin título'}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{municipioNombre}</span>
                        </div>
                      </td>
                      <td className="p-3.5 max-w-[220px]">
                        <div className="font-semibold text-[#235b4e] flex items-center gap-1.5 truncate" title={empresaNombre}>
                          <Building2 className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />
                          <span className="truncate">{empresaNombre}</span>
                        </div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-slate-700 font-medium">
                        {oficinaNombre}
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-right font-bold text-slate-800">
                        {salarioNum > 0 ? `$${salarioNum.toLocaleString()}` : 'A convenir'}
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-center font-black text-slate-700">
                        {v.noPlazas ?? 1}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] border inline-flex items-center gap-1 w-fit ${vigCls}`}>
                            <Clock className="w-2.5 h-2.5" />
                            {vigText}
                          </span>
                          {vigDate && (
                            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 pl-1">
                              <Calendar className="w-2.5 h-2.5" />
                              {vigDate.toLocaleDateString('es-MX')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${estBadge.cls}`}>
                          {estBadge.label}
                        </span>
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-right">
                        {onInspectOferta && (
                          <button
                            type="button"
                            onClick={() => onInspectOferta(v)}
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#235b4e]" />
                            <span>Ver Detalle</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
