import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  Building2,
  MapPin,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  RefreshCw,
  CheckSquare,
  Square,
  Filter,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';

interface ModalMunicipiosUnidadesProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

interface MunicipioUnidadItem {
  cveMunicipio: number;
  codigoPostalMun: string;
  nombreMunicipio: string;
  nombreCatMunicipios: string;
  cveUnOperativa: number | null;
  nombreUnidadOperativa: string;
  totalCandidatos: number;
}

const DEFAULT_OFICINAS: { id: number; nombre: string }[] = [
  { id: 1, nombre: 'TUXTLA GUTIERREZ' },
  { id: 2, nombre: 'TAPACHULA' },
  { id: 3, nombre: 'SAN CRISTOBAL' },
  { id: 4, nombre: 'COMITAN DE DOMINGUEZ' },
  { id: 5, nombre: 'PALENQUE' },
  { id: 7, nombre: 'UNIDAD CENTRAL' },
  { id: 8, nombre: 'VENTANILLA EDUCATIVA UNACH' },
  { id: 9, nombre: 'VENTANILLA MUNICIPAL OCOZOCOAUTLA' },
  { id: 10, nombre: 'VENTANILLA MUNICIPAL OCOSINGO' },
  { id: 11, nombre: 'PORTAL SIVILAB' }
];

export const ModalMunicipiosUnidades: React.FC<ModalMunicipiosUnidadesProps> = ({
  isOpen,
  onClose,
  onSaved
}) => {
  const { token, centrosAtencion } = useAppContext();
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [savingKey, setSavingKey] = useState<number | null>(null);
  const [savedKey, setSavedKey] = useState<number | null>(null);

  const [municipios, setMunicipios] = useState<MunicipioUnidadItem[]>([]);
  const [oficinas, setOficinas] = useState<{ id: number; nombre: string }[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterOffice, setFilterOffice] = useState<number>(0); // 0 = all, -1 = unassigned, >0 = specific
  const [selectedKeys, setSelectedKeys] = useState<Set<number>>(new Set());
  const [bulkOffice, setBulkOffice] = useState<number>(0);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Lista definitiva de oficinas garantizada (servidor -> contexto -> catálogo estándar de Chiapas)
  const oficinasList = useMemo(() => {
    if (oficinas && oficinas.length > 0) return oficinas;
    if (centrosAtencion && centrosAtencion.length > 0) return centrosAtencion;
    return DEFAULT_OFICINAS;
  }, [oficinas, centrosAtencion]);

  // Cargar catálogo de municipios, oficinas y asignaciones
  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // 1. Obtener datos desde backend
      const res = await api.getMunicipiosUnidades(token);
      const rawList: any[] = Array.isArray(res) ? res : (res?.municipios || []);
      const backendOficinas: any[] = Array.isArray(res?.oficinas) ? res.oficinas : [];

      let activeOficinas = oficinas;
      if (backendOficinas.length > 0) {
        activeOficinas = backendOficinas;
        setOficinas(backendOficinas);
      } else if (activeOficinas.length === 0) {
        try {
          const cat = await api.getCentrosAtencion(token);
          if (Array.isArray(cat) && cat.length > 0) {
            activeOficinas = cat;
            setOficinas(cat);
          }
        } catch {
          // continuar con catálogo base
        }
      }

      // Mapa auxiliar para resolver nombres de unidad operativa si faltan
      const combined = activeOficinas.length > 0 
        ? activeOficinas 
        : (centrosAtencion && centrosAtencion.length > 0 ? centrosAtencion : DEFAULT_OFICINAS);
      const officeMap = new Map<number, string>();
      combined.forEach((o: any) => officeMap.set(Number(o.id), String(o.nombre)));

      const normalized: MunicipioUnidadItem[] = rawList.map((d: any) => {
        const rawOffice = d.cveUnOperativa !== undefined ? d.cveUnOperativa : d.CveUnOperativa;
        const cveUO = rawOffice != null && Number(rawOffice) > 0 ? Number(rawOffice) : null;
        const rawName = d.nombreUnidadOperativa || d.NombreUnidadOperativa;
        const uoName = cveUO 
          ? (rawName && rawName !== 'Sin Asignar' ? rawName : (officeMap.get(cveUO) || `Oficina ${cveUO}`))
          : 'Sin Asignar';

        return {
          cveMunicipio: Number(d.cveMunicipio !== undefined ? d.cveMunicipio : d.CveMunicipio),
          codigoPostalMun: String(d.codigoPostalMun !== undefined ? d.codigoPostalMun : (d.CodigoPostalMun || '')),
          nombreMunicipio: String(d.nombreMunicipio !== undefined ? d.nombreMunicipio : (d.NombreMunicipio || '')),
          nombreCatMunicipios: String(d.nombreCatMunicipios !== undefined ? d.nombreCatMunicipios : (d.NombreCatMunicipios || '')),
          cveUnOperativa: cveUO,
          nombreUnidadOperativa: uoName,
          totalCandidatos: Number(d.totalCandidatos !== undefined ? d.totalCandidatos : (d.TotalCandidatos || 0))
        };
      });

      setMunicipios(normalized);
      setSelectedKeys(new Set());
    } catch (err: any) {
      console.error('Error al cargar municipios-unidades:', err);
      setToast({ type: 'error', message: 'No se pudo cargar la relación de municipios.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, token]);

  // Guardado inmediato individual al cambiar el selector de una fila
  const handleOfficeChange = async (cveMunicipio: number, newOfficeId: number) => {
    if (!token) return;
    setSavingKey(cveMunicipio);
    setToast(null);

    const officeVal = newOfficeId > 0 ? newOfficeId : null;
    const targetOfficeObj = oficinasList.find((c: any) => c.id === newOfficeId);
    const officeName = targetOfficeObj ? targetOfficeObj.nombre : 'Sin Asignar';
    const munObj = municipios.find((m) => m.cveMunicipio === cveMunicipio);
    const munName = munObj ? munObj.nombreMunicipio : `Municipio ${cveMunicipio}`;

    try {
      await api.guardarMunicipiosUnidades(token, [
        { cveMunicipio, cveUnOperativa: officeVal }
      ]);

      // Actualizar estado local al instante
      setMunicipios((prev) =>
        prev.map((m) =>
          m.cveMunicipio === cveMunicipio
            ? { ...m, cveUnOperativa: officeVal, nombreUnidadOperativa: officeName }
            : m
        )
      );

      setSavedKey(cveMunicipio);
      setTimeout(() => setSavedKey((k) => (k === cveMunicipio ? null : k)), 3500);

      setToast({
        type: 'success',
        message: `✓ Se asignó "${munName}" a "${officeName}" exitosamente.`
      });

      if (onSaved) {
        try {
          onSaved();
        } catch (callbackErr) {
          console.warn('Advertencia en callback onSaved:', callbackErr);
        }
      }
    } catch (err: any) {
      console.error('Error al guardar municipio:', err);
      setToast({
        type: 'error',
        message: `Error al guardar "${munName}": ${err.message || 'Error en el servidor'}`
      });
    } finally {
      setSavingKey(null);
    }
  };

  // Guardado masivo inmediato para los municipios seleccionados
  const handleApplyBulk = async () => {
    if (!token) return;
    if (selectedKeys.size === 0) {
      setToast({ type: 'error', message: 'Selecciona al menos un municipio de la lista con las casillas.' });
      return;
    }
    if (bulkOffice === 0) {
      setToast({ type: 'error', message: 'Selecciona una oficina en el menú desplegable para asignar.' });
      return;
    }

    setSaving(true);
    setToast(null);

    const officeObj = oficinasList.find((c: any) => c.id === bulkOffice);
    const officeName = officeObj ? officeObj.nombre : 'Sin Asignar';
    const count = selectedKeys.size;

    try {
      const payload = Array.from(selectedKeys).map((cveMunicipio) => ({
        cveMunicipio,
        cveUnOperativa: bulkOffice > 0 ? bulkOffice : null
      }));

      await api.guardarMunicipiosUnidades(token, payload);

      setToast({
        type: 'success',
        message: `✓ ¡Listo! Se asignaron y guardaron ${count} municipios a "${officeName}" exitosamente en la base de datos.`
      });

      setSelectedKeys(new Set());
      await loadData();

      if (onSaved) {
        try {
          onSaved();
        } catch (callbackErr) {
          console.warn('Advertencia en callback onSaved:', callbackErr);
        }
      }
    } catch (err: any) {
      console.error('Error al guardar lote:', err);
      setToast({
        type: 'error',
        message: `Error al guardar lote: ${err.message || 'Error en el servidor'}`
      });
    } finally {
      setSaving(false);
    }
  };

  // Filtrado de municipios
  const filteredMunicipios = useMemo(() => {
    return municipios.filter((m) => {
      const term = searchTerm.trim().toLowerCase();
      const matchSearch =
        !term ||
        m.nombreMunicipio.toLowerCase().includes(term) ||
        m.nombreCatMunicipios.toLowerCase().includes(term) ||
        String(m.cveMunicipio).includes(term) ||
        m.codigoPostalMun.includes(term);

      if (!matchSearch) return false;

      if (filterOffice === 0) return true; // Todos
      if (filterOffice === -1) return !m.cveUnOperativa || m.cveUnOperativa <= 0; // Sin asignar
      return m.cveUnOperativa === filterOffice;
    });
  }, [municipios, searchTerm, filterOffice]);

  // Selección masiva
  const handleToggleSelectAll = () => {
    if (selectedKeys.size === filteredMunicipios.length && filteredMunicipios.length > 0) {
      setSelectedKeys(new Set());
    } else {
      const allKeys = new Set(filteredMunicipios.map((m) => m.cveMunicipio));
      setSelectedKeys(allKeys);
    }
  };

  const handleToggleRow = (cveMunicipio: number) => {
    const next = new Set(selectedKeys);
    if (next.has(cveMunicipio)) {
      next.delete(cveMunicipio);
    } else {
      next.add(cveMunicipio);
    }
    setSelectedKeys(next);
  };

  // Estadísticas del catálogo
  const stats = useMemo(() => {
    const total = municipios.length;
    let asignados = 0;
    let totalCands = 0;
    municipios.forEach((m) => {
      if (m.cveUnOperativa && m.cveUnOperativa > 0) asignados++;
      totalCands += m.totalCandidatos;
    });
    return {
      total,
      asignados,
      sinAsignar: total - asignados,
      totalCands
    };
  }, [municipios]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* ── HEADER ── */}
        <div className="px-6 py-4 bg-linear-to-r from-[#235b4e] to-[#1a473d] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-xs border border-white/20">
              <MapPin size={22} className="text-[#BC955C]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                Mapeo de Municipios de Chiapas y Unidades Operativas (SNE)
              </h2>
              <p className="text-xs text-rose-200/90 font-medium">
                Asigna la oficina encargada de cada municipio para la correcta segmentación y contabilización de candidatos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Cerrar modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── METRIC BADGES ── */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Municipios de Chiapas</span>
            <span className="text-base font-extrabold text-slate-800 font-mono">{stats.total}</span>
          </div>
          <div className="bg-white px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Oficina Asignada</span>
            <span className="text-base font-extrabold text-emerald-700 font-mono">{stats.asignados}</span>
          </div>
          <div className="bg-white px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/30 shadow-2xs">
            <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block">Sin Asignar</span>
            <span className="text-base font-extrabold text-rose-700 font-mono">{stats.sinAsignar}</span>
          </div>
          <div className="bg-white px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/30 shadow-2xs">
            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Candidatos Registrados</span>
            <span className="text-base font-extrabold text-indigo-700 font-mono">{stats.totalCands.toLocaleString()}</span>
          </div>
        </div>

        {/* ── TOAST / ALERTA DE CONFIRMACIÓN ── */}
        {toast && (
          <div
            className={`px-6 py-2.5 flex items-center justify-between text-xs font-semibold animate-in fade-in ${
              toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> : <AlertCircle size={16} className="text-rose-600 shrink-0" />}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="hover:opacity-75 cursor-pointer ml-3 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* ── TOOLBAR / FILTROS Y ASIGNACIÓN MASIVA ── */}
        <div className="p-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
            {/* Buscador */}
            <div className="relative flex-1 min-w-[180px] max-w-[280px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar municipio o clave..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#235b4e] focus:bg-white transition-colors"
              />
            </div>

            {/* Filtro por Oficina */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
              <Filter size={13} className="text-slate-400 shrink-0" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Filtrar:</span>
              <select
                value={filterOffice}
                onChange={(e) => setFilterOffice(Number(e.target.value))}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer max-w-[170px]"
              >
                <option value="0">Todos ({municipios.length})</option>
                <option value="-1">Sin Asignar ({stats.sinAsignar})</option>
                {oficinasList.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Asignación en Lote Directa */}
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 uppercase px-1">
              Asignar seleccionados ({selectedKeys.size}):
            </span>
            <select
              value={bulkOffice}
              onChange={(e) => setBulkOffice(Number(e.target.value))}
              disabled={selectedKeys.size === 0 || saving}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg focus:outline-none cursor-pointer max-w-[170px] disabled:opacity-50"
            >
              <option value="0">Seleccionar oficina...</option>
              {oficinasList.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleApplyBulk}
              disabled={selectedKeys.size === 0 || bulkOffice === 0 || saving}
              className="bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-extrabold px-3.5 py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-40 shadow-xs flex items-center gap-1.5"
            >
              {saving ? <RefreshCw size={13} className="animate-spin" /> : <Save size={13} />}
              <span>{saving ? 'Guardando...' : `Asignar y Guardar (${selectedKeys.size})`}</span>
            </button>
          </div>
        </div>

        {/* ── TABLA DE MUNICIPIOS ── */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400">
              <RefreshCw size={28} className="animate-spin text-[#235b4e]" />
              <p className="text-xs font-medium">Cargando catálogo de municipios y asignaciones...</p>
            </div>
          ) : filteredMunicipios.length === 0 ? (
            <div className="py-20 text-center text-slate-400">
              <p className="text-sm font-semibold">No se encontraron municipios con los filtros aplicados.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilterOffice(0);
                }}
                className="mt-2 text-xs text-[#235b4e] font-bold hover:underline cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 text-slate-600 font-extrabold uppercase tracking-wider text-[10px] border-b border-slate-200 shadow-xs">
                <tr>
                  <th className="px-4 py-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="cursor-pointer text-slate-500 hover:text-slate-800"
                      title="Seleccionar o deseleccionar todos los visibles"
                    >
                      {selectedKeys.size > 0 && selectedKeys.size === filteredMunicipios.length ? (
                        <CheckSquare size={16} className="text-[#235b4e]" />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3">Claves</th>
                  <th className="px-4 py-3">Municipio de Chiapas</th>
                  <th className="px-4 py-3 text-center">Candidatos</th>
                  <th className="px-4 py-3">Unidad Operativa Asignada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMunicipios.map((m) => {
                  const isSelected = selectedKeys.has(m.cveMunicipio);
                  const isSavingThis = savingKey === m.cveMunicipio;
                  const isJustSaved = savedKey === m.cveMunicipio;

                  return (
                    <tr
                      key={m.cveMunicipio}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? 'bg-indigo-50/40' : isJustSaved ? 'bg-emerald-50/40' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleRow(m.cveMunicipio)}
                          className="cursor-pointer text-slate-400 hover:text-slate-700"
                        >
                          {isSelected ? (
                            <CheckSquare size={16} className="text-[#235b4e]" />
                          ) : (
                            <Square size={16} />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        <span className="font-bold text-slate-700">{m.cveMunicipio}</span>
                        <span className="text-[10px] text-slate-400 ml-1.5">({m.codigoPostalMun})</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-extrabold text-slate-800">{m.nombreMunicipio}</div>
                        {m.nombreCatMunicipios && m.nombreCatMunicipios !== m.nombreMunicipio && (
                          <div className="text-[10px] font-medium text-slate-400 uppercase tracking-tight">
                            Migración: {m.nombreCatMunicipios}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                            m.totalCandidatos > 0
                              ? 'bg-slate-100 text-slate-800 border border-slate-200'
                              : 'text-slate-400'
                          }`}
                        >
                          <Users size={11} className="text-slate-400" />
                          {m.totalCandidatos.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <select
                            value={m.cveUnOperativa || 0}
                            disabled={isSavingThis}
                            onChange={(e) => handleOfficeChange(m.cveMunicipio, Number(e.target.value))}
                            className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none cursor-pointer transition-all ${
                              m.cveUnOperativa && m.cveUnOperativa > 0
                                ? 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                                : 'bg-rose-50 text-rose-700 border-rose-200 font-bold'
                            }`}
                          >
                            <option value="0">— Sin Asignar —</option>
                            {oficinasList.map((c: any) => (
                              <option key={c.id} value={c.id}>
                                {c.nombre}
                              </option>
                            ))}
                          </select>

                          {/* Indicador de estado por fila */}
                          {isSavingThis && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                              <RefreshCw size={11} className="animate-spin" />
                              Guardando...
                            </span>
                          )}

                          {isJustSaved && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded animate-in fade-in">
                              <Check size={12} className="text-emerald-600" />
                              Guardado
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* ── FOOTER ── */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-emerald-600" />
            <span>Los cambios de oficina se guardan automáticamente en la base de datos al seleccionarlos.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 transition-colors cursor-pointer shadow-xs"
          >
            Cerrar Ventana
          </button>
        </div>
      </div>
    </div>
  );
};
