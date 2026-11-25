import React, { useEffect, useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Users,
  Building2,
  Briefcase,
  Send,
  Award,
  XCircle,
  Calendar,
  Sparkles,
  Search,
  Filter,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  FileText,
  Printer,
  Baby
} from 'lucide-react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { ModalMunicipiosUnidades } from '../components/ModalMunicipiosUnidades';
import { FormatoAtencionModal, type FormatoAtencionData } from '../components/FormatoAtencionModal';
import * as XLSX from 'xlsx';

type ReportType =
  | 'buscadores'
  | 'empresas'
  | 'vacantes'
  | 'postulaciones'
  | 'colocaciones'
  | 'rechazados'
  | 'sin-seguimiento'
  | 'citas'
  | 'eventos'
  | 'seguimiento'
  | 'dependientes';

export default function ReportesView() {
  const { token, userInfo, centrosAtencion } = useAppContext();

  // Helper para formatear fecha local en YYYY-MM-DD sin desfase horario UTC
  const formatYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Fechas por defecto: Todo el año en curso (01 de enero al 31 de diciembre)
  const currentYear = new Date().getFullYear();
  const [fechaInicio, setFechaInicio] = useState<string>(`${currentYear}-01-01`);
  const [fechaFin, setFechaFin] = useState<string>(`${currentYear}-12-31`);
  const [periodoPreset, setPeriodoPreset] = useState<'hoy' | 'semana' | 'mes' | 'año' | 'custom'>('año');
  const [cveUnOperativa, setCveUnOperativa] = useState<number>(0);
  const [showModalMunicipios, setShowModalMunicipios] = useState<boolean>(false);
  const [showFormatoModal, setShowFormatoModal] = useState<boolean>(false);
  const [formatoModalData, setFormatoModalData] = useState<FormatoAtencionData | null>(null);

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  const canSeeGeneral = hasPermission('VER_REPORTES');
  const canSeeAtencion = hasPermission('REPORTE_ATENCION');

  // Estado del módulo
  const [activeTab, setActiveTab] = useState<ReportType>(() => {
    if (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || userInfo?.tareas?.includes('VER_REPORTES')) {
      return 'buscadores';
    }
    if (userInfo?.tareas?.includes('REPORTE_ATENCION')) {
      return 'citas';
    }
    return 'buscadores';
  });
  const [busqueda, setBusqueda] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  // Datos
  const [resumen, setResumen] = useState<any>({
    totalBuscadores: 0,
    totalEmpresas: 0,
    totalVacantes: 0,
    vacantesActivas: 0,
    totalPostulaciones: 0,
    totalColocaciones: 0,
    totalRechazados: 0,
    totalSinSeguimiento: 0,
    tasaColocacion: 0,
    totalCitas: 0,
    totalEventos: 0,
    totalDependientes: 0
  });

  const [reportData, setReportData] = useState<any[]>([]);

  // Paginación
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(15);

  // Pestañas disponibles según los permisos del usuario
  const availableTabs = useMemo(() => {
    const tabs: { id: ReportType; label: string; icon: any; count?: number }[] = [];
    const countSinSeguimiento = 
      resumen.totalSinSeguimiento !== undefined && resumen.totalSinSeguimiento !== null
        ? Number(resumen.totalSinSeguimiento)
        : Math.max(0, (Number(resumen.totalPostulaciones) || 0) - (Number(resumen.totalColocaciones) || 0) - (Number(resumen.totalRechazados) || 0));

    if (canSeeGeneral) {
      tabs.push(
        { id: 'buscadores', label: 'Buscadores de Empleo', icon: Users, count: resumen.totalBuscadores },
        { id: 'dependientes', label: 'Dependientes Económicos', icon: Baby, count: resumen.totalDependientes },
        { id: 'empresas', label: 'Empresas', icon: Building2, count: resumen.totalEmpresas },
        { id: 'vacantes', label: 'Ofertas / Vacantes', icon: Briefcase, count: resumen.totalVacantes },
        { id: 'postulaciones', label: 'Postulaciones', icon: Send, count: resumen.totalPostulaciones },
        { id: 'colocaciones', label: 'Colocaciones', icon: Award, count: resumen.totalColocaciones },
        { id: 'rechazados', label: 'Rechazados', icon: XCircle, count: resumen.totalRechazados },
        { id: 'sin-seguimiento', label: 'Sin Seguimiento', icon: Clock, count: countSinSeguimiento }
      );
    }
    if (canSeeAtencion) {
      tabs.push({ id: 'citas', label: 'Citas y Atención', icon: Calendar, count: resumen.totalCitas });
    }
    if (canSeeGeneral) {
      tabs.push(
        { id: 'eventos', label: 'Eventos y Ferias', icon: Sparkles, count: resumen.totalEventos },
        { id: 'seguimiento', label: 'Seguimiento / Auditoría', icon: ShieldCheck }
      );
    }
    return tabs;
  }, [canSeeGeneral, canSeeAtencion, resumen]);

  // Si la pestaña activa no está permitida para el rol, cambiar a la primera disponible
  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some(t => t.id === activeTab)) {
      setActiveTab(availableTabs[0].id);
    }
  }, [availableTabs, activeTab]);

  // KPIs disponibles según permisos
  const availableKpis = useMemo(() => {
    const kpis: { label: string; value: any; icon: any; color: string; bg: string; border: string; badge?: string }[] = [];
    if (canSeeGeneral) {
      kpis.push(
        { label: 'Buscadores', value: resumen.totalBuscadores, icon: Users, color: 'text-[#009887]', bg: 'bg-[#009887]/10', border: 'border-[#009887]/30' },
        { label: 'Dependientes', value: resumen.totalDependientes, icon: Baby, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-200', badge: 'Familias' },
        { label: 'Empresas', value: resumen.totalEmpresas, icon: Building2, color: 'text-[#c90166]', bg: 'bg-[#c90166]/10', border: 'border-[#c90166]/30' },
        { label: 'Ofertas Totales', value: resumen.totalVacantes, icon: Briefcase, color: 'text-[#545454]', bg: 'bg-[#d3c2b4]/30', border: 'border-[#d3c2b4]' },
        { label: 'Postulaciones', value: resumen.totalPostulaciones, icon: Send, color: 'text-[#009887]', bg: 'bg-[#009887]/10', border: 'border-[#009887]/30' },
        { label: 'Colocaciones', value: resumen.totalColocaciones, icon: Award, color: 'text-[#c90166]', bg: 'bg-[#c90166]/15', border: 'border-[#c90166]/40', badge: `${resumen.tasaColocacion || 0}% tasa` },
        { label: 'Rechazados', value: resumen.totalRechazados, icon: XCircle, color: 'text-[#ae1922]', bg: 'bg-[#ae1922]/10', border: 'border-[#ae1922]/30' },
        { label: 'Sin Seguimiento', value: resumen.totalSinSeguimiento, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/30', badge: 'Pendientes' }
      );
    }
    if (canSeeAtencion) {
      kpis.push(
        { label: 'Citas', value: resumen.totalCitas, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' }
      );
    }
    if (canSeeGeneral) {
      kpis.push(
        { label: 'Eventos SNE', value: resumen.totalEventos, icon: Sparkles, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' }
      );
    }
    return kpis;
  }, [canSeeGeneral, canSeeAtencion, resumen]);

  // Manejador de presets de periodo
  const handlePeriodoPreset = (preset: 'hoy' | 'semana' | 'mes' | 'año') => {
    setPeriodoPreset(preset);
    const today = new Date();

    if (preset === 'hoy') {
      const todayStr = formatYMD(today);
      setFechaInicio(todayStr);
      setFechaFin(todayStr);
    } else if (preset === 'semana') {
      // Semana completa (de Lunes a Domingo)
      const startOfWeek = new Date(today);
      const dayOfWeek = today.getDay(); // 0 es Domingo, 1 es Lunes
      const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      startOfWeek.setDate(today.getDate() + diff);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      setFechaInicio(formatYMD(startOfWeek));
      setFechaFin(formatYMD(endOfWeek));
    } else if (preset === 'mes') {
      // Mes completo: del día 1 al último día del mes en curso (ej. 01/10/2026 al 31/10/2026)
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      setFechaInicio(formatYMD(startOfMonth));
      setFechaFin(formatYMD(endOfMonth));
    } else if (preset === 'año') {
      // Año completo (del 01 de enero al 31 de diciembre)
      setFechaInicio(`${today.getFullYear()}-01-01`);
      setFechaFin(`${today.getFullYear()}-12-31`);
    }
  };

  // Normalizador universal de objetos (resuelve diferencias de casing PascalCase / camelCase de SQL)
  const normalizeRow = (item: any) => {
    if (!item || typeof item !== 'object') return item;
    const norm: Record<string, any> = {};
    for (const [key, val] of Object.entries(item)) {
      norm[key] = val;
      // Convertir PascalCase a camelCase: 'NombreCompleto' -> 'nombreCompleto'
      const camel = key.charAt(0).toLowerCase() + key.slice(1);
      norm[camel] = val;
      // Versión completamente lowercase
      norm[key.toLowerCase()] = val;
    }
    return norm;
  };

  // Carga de Resumen Ejecutivo
  const fetchResumen = async () => {
    if (!token) return;
    try {
      const res = await api.getReportesResumen(token, {
        fechaInicio,
        fechaFin,
        cveUnOperativa: cveUnOperativa > 0 ? cveUnOperativa : undefined
      });
      if (res) {
        setResumen(normalizeRow(res) as ReporteResumen);
      }
    } catch (err) {
      console.error('Error al cargar resumen ejecutivo:', err);
    }
  };

  // Carga de Datos según pestaña
  const fetchReportData = async () => {
    if (!token) return;
    setLoading(true);
    setCurrentPage(1);
    try {
      let data: any[] = [];
      const params: any = { fechaInicio, fechaFin, busqueda };
      if (cveUnOperativa > 0) params.cveUnOperativa = cveUnOperativa;

      switch (activeTab) {
        case 'buscadores':
          data = await api.getReporteBuscadores(token, params);
          break;
        case 'empresas':
          data = await api.getReporteEmpresas(token, params);
          break;
        case 'vacantes':
          data = await api.getReporteVacantes(token, params);
          break;
        case 'postulaciones':
          data = await api.getReportePostulaciones(token, params);
          break;
        case 'colocaciones':
          data = await api.getReporteColocaciones(token, params);
          break;
        case 'rechazados':
          data = await api.getReporteRechazados(token, params);
          break;
        case 'sin-seguimiento':
          data = await api.getReporteSinSeguimiento(token, params);
          break;
        case 'citas':
          data = await api.getReporteCitas(token, params);
          break;
        case 'eventos':
          data = await api.getReporteEventos(token, params);
          break;
        case 'seguimiento':
          data = await api.getReporteSeguimiento(token, params);
          break;
        case 'dependientes':
          data = await api.getReporteDependientes(token, params);
          break;
      }
      const rawList = Array.isArray(data) ? data : [];
      setReportData(rawList.map(normalizeRow));
    } catch (err) {
      console.error('Error al cargar datos del reporte:', err);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumen();
  }, [fechaInicio, fechaFin, cveUnOperativa, token]);

  useEffect(() => {
    fetchReportData();
  }, [activeTab, fechaInicio, fechaFin, cveUnOperativa, token]);

  // Filtrado en vivo sobre el conjunto obtenido
  const filteredData = useMemo(() => {
    if (!busqueda.trim()) return reportData;
    const q = busqueda.toLowerCase().trim();
    return reportData.filter((item) => {
      return Object.values(item).some((val) => {
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(q);
      });
    });
  }, [reportData, busqueda]);

  // Paginación
  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Exportar Excel individual (Endpoint servidor con respaldo en cliente)
  const handleExportIndividual = async () => {
    if (!token) return;
    setDownloading(true);
    try {
      const params: any = { fechaInicio, fechaFin, busqueda };
      if (cveUnOperativa > 0) params.cveUnOperativa = cveUnOperativa;

      const blob = await api.descargarReporteExcel(token, activeTab, params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SIVILAB_Reporte_${activeTab}_${fechaInicio}_${fechaFin}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.warn('Fallo descarga servidor, usando exportación XLSX local:', err);
      // Fallback local con SheetJS
      if (filteredData.length > 0) {
        const ws = XLSX.utils.json_to_sheet(filteredData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, activeTab);
        XLSX.writeFile(wb, `SIVILAB_Reporte_${activeTab}_${fechaInicio}_${fechaFin}.xlsx`);
      } else {
        alert('No hay datos disponibles para exportar con los filtros seleccionados.');
      }
    } finally {
      setDownloading(false);
    }
  };

  // Exportar Cuaderno Consolidado
  const handleExportConsolidado = async () => {
    if (!token) return;
    setDownloading(true);
    try {
      const params: any = { fechaInicio, fechaFin };
      if (cveUnOperativa > 0) params.cveUnOperativa = cveUnOperativa;

      const blob = await api.descargarReporteConsolidado(token, params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SIVILAB_Reporte_Consolidado_${fechaInicio}_${fechaFin}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.error('Error al descargar consolidado:', err);
      alert('Error al generar el cuaderno consolidado. Por favor, intente descargar el reporte individual.');
    } finally {
      setDownloading(false);
    }
  };

  if (!canSeeGeneral && !canSeeAtencion) {
    return (
      <div className="p-12 text-center bg-white rounded-xl border border-gob-border max-w-xl mx-auto my-12">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={32} />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">Acceso no autorizado</h3>
        <p className="text-sm text-slate-500 mb-6">
          No cuentas con los permisos necesarios para visualizar el módulo de reportes. Consulta con el Administrador del sistema para asignar las tareas correspondientes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in gob-card p-6 sm:p-8 bg-white text-left">
      {/* ── 1. CABECERA INSTITUCIONAL Y ACCIONES GLOBALES ── */}
      <div className="pb-6 border-b border-gob-border flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#009887] to-[#005e54] text-white flex items-center justify-center shadow-md border border-[#009887]/30">
              <FileSpreadsheet size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold text-[#545454] tracking-tight">
                  Módulo Integral de Reportes SIVILAB
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#d3c2b4]/40 text-[#545454] border border-[#d3c2b4] uppercase font-mono">
                  Excel Pro
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Generación, auditoría y exportación ejecutiva de indicadores del Servicio Nacional de Empleo Chiapas
              </p>
            </div>
          </div>
        </div>

        {canSeeGeneral && (
          <div className="flex flex-wrap items-center gap-3 self-stretch sm:self-auto justify-end">
            <button
              type="button"
              onClick={handleExportConsolidado}
              disabled={downloading}
              className="bg-[#c90166] hover:bg-[#a60154] text-white text-xs font-extrabold uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-sm disabled:opacity-50"
              title="Descargar libro Excel con todas las hojas consolidadas"
            >
              <FileSpreadsheet size={16} />
              <span>{downloading ? 'Generando...' : 'Cuaderno Consolidado (.xlsx)'}</span>
            </button>
          </div>
        )}
      </div>

      {/* ── 2. TARJETAS DE KPIS EJECUTIVOS DEL PERIODO ── */}
      <div className={`grid gap-3 ${availableKpis.length <= 4 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9'}`}>
        {availableKpis.map((kpi, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-xl border ${kpi.border} ${kpi.bg} flex flex-col justify-between shadow-2xs transition-all hover:shadow-xs`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{kpi.label}</span>
              <kpi.icon size={14} className={kpi.color} />
            </div>
            <div className="mt-2">
              <h4 className="text-xl font-extrabold text-slate-900 font-mono tracking-tight leading-none">
                {(kpi.value || 0).toLocaleString()}
              </h4>
              {kpi.badge && (
                <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.2 rounded-full mt-1.5 inline-block">
                  {kpi.badge}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── 3. BARRA DE FILTROS TEMPORALES Y BÚSQUEDA ── */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Presets Rápidos */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Clock size={12} /> Periodo:
            </span>
            {[
              { id: 'hoy', label: 'Hoy' },
              { id: 'semana', label: 'Esta Semana' },
              { id: 'mes', label: 'Este Mes' },
              { id: 'año', label: `Año ${currentYear}` }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePeriodoPreset(p.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                  periodoPreset === p.id
                    ? 'bg-[#009887] text-white border-[#009887] shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Rango de Fechas Personalizado y Filtro de Oficina */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Filtro de Unidad Operativa u Oficina */}
            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
              <Building2 size={14} className="text-[#98989a] shrink-0" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Oficina:</span>
              <select
                value={cveUnOperativa}
                onChange={(e) => setCveUnOperativa(Number(e.target.value))}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer max-w-[180px] sm:max-w-[220px]"
              >
                <option value="0">Todas las Oficinas</option>
                {centrosAtencion?.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* Botón para abrir el Modal de Mapeo de Municipios */}
            <button
              type="button"
              onClick={() => setShowModalMunicipios(true)}
              className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
              title="Configurar y asignar municipios de Chiapas a las Unidades Operativas (Oficinas)"
            >
              <MapPin size={13} className="text-amber-700" />
              <span>Mapeo Municipios</span>
            </button>

            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Del:</span>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => {
                  setFechaInicio(e.target.value);
                  setPeriodoPreset('custom');
                }}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Al:</span>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => {
                  setFechaFin(e.target.value);
                  setPeriodoPreset('custom');
                }}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                fetchResumen();
                fetchReportData();
              }}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-2 rounded-lg transition-colors cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. SELECTOR DE PESTAÑAS (TABS DE REPORTES) ── */}
      <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-200">
        {availableTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = Number(tab.count) || 0;

          // Clases dinámicas para hacer resaltar el número con fuerza y contraste
          let badgeStyle = '';
          if (isActive) {
            badgeStyle = tab.id === 'sin-seguimiento'
              ? 'bg-amber-300 text-amber-950 ring-1 ring-amber-400 font-black shadow-xs'
              : 'bg-white text-[#006f62] ring-1 ring-black/10 font-black shadow-sm';
          } else if (count === 0) {
            badgeStyle = 'bg-slate-100 text-slate-500 border border-slate-200/90 font-bold';
          } else {
            switch (tab.id) {
              case 'buscadores':
                badgeStyle = 'bg-teal-100/90 text-teal-900 border border-teal-300 font-black shadow-2xs';
                break;
              case 'empresas':
                badgeStyle = 'bg-pink-100/90 text-pink-900 border border-pink-300 font-black shadow-2xs';
                break;
              case 'vacantes':
                badgeStyle = 'bg-slate-200 text-slate-900 border border-slate-300 font-black shadow-2xs';
                break;
              case 'postulaciones':
                badgeStyle = 'bg-emerald-100/90 text-emerald-950 border border-emerald-400 font-black shadow-2xs';
                break;
              case 'colocaciones':
                badgeStyle = 'bg-emerald-100 text-emerald-900 border border-emerald-400 font-black shadow-2xs';
                break;
              case 'rechazados':
                badgeStyle = 'bg-rose-100 text-rose-900 border border-rose-300 font-black shadow-2xs';
                break;
              case 'sin-seguimiento':
                badgeStyle = 'bg-amber-200 text-amber-950 border border-amber-400 font-black shadow-xs ring-1 ring-amber-300/80';
                break;
              case 'citas':
                badgeStyle = 'bg-blue-100 text-blue-900 border border-blue-300 font-black shadow-2xs';
                break;
              case 'eventos':
                badgeStyle = 'bg-purple-100 text-purple-900 border border-purple-300 font-black shadow-2xs';
                break;
              default:
                badgeStyle = 'bg-slate-200 text-slate-900 border border-slate-300 font-black';
                break;
            }
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as ReportType);
                setBusqueda('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 border ${
                isActive
                  ? 'bg-[#009887] text-white border-[#009887] shadow-sm ring-2 ring-[#009887]/20'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <tab.icon size={15} className={isActive ? 'text-amber-200 shrink-0' : 'text-slate-400 shrink-0'} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono shrink-0 tracking-tight min-w-[24px] text-center ${badgeStyle}`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── 5. BARRA DE HERRAMIENTAS Y BÚSQUEDA DEL REPORTE ACTIVO ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        {/* Buscador de texto */}
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar en este reporte (CURP, nombre, folio, etc.)..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg pl-9.5 pr-8 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#009887] focus:ring-1 focus:ring-[#009887]"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer"
            >
              ×
            </button>
          )}
        </div>

        {/* Acciones de exportación y paginado */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="text-xs text-slate-500 font-medium">
            Mostrando <strong>{paginatedData.length}</strong> de <strong>{filteredData.length}</strong> registros
          </div>

          <button
            type="button"
            onClick={handleExportIndividual}
            disabled={downloading || filteredData.length === 0}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            <Download size={14} />
            <span>Exportar Reporte (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* ── 6. TABLA DE DATOS INTERACTIVA ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#98989a] animate-spin mx-auto" />
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Cargando reporte institucional...</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <AlertCircle size={22} />
            </div>
            <h5 className="text-sm font-bold text-slate-700">Sin datos en el periodo</h5>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No se encontraron registros en el rango de fechas seleccionado o con los términos de búsqueda ingresados.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 text-slate-700 border-b border-slate-200 font-extrabold uppercase tracking-wider text-[10px]">
                  {renderTableHeaders(activeTab)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {paginatedData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    {renderTableRow(activeTab, row, (selectedRow) => {
                      setFormatoModalData({
                        cveAtencion: selectedRow.cveCita || '001',
                        fecha: selectedRow.fechaCita,
                        hora: selectedRow.horaCita,
                        observacion: selectedRow.observaciones || 'Atención personalizada y orientación laboral brindada a la persona buscadora de empleo conforme a los protocolos del Servicio Nacional de Empleo.',
                        consejero: selectedRow.consejeroNombre || 'Consejero(a) Laboral SNE',
                        consejeroCargo: 'Consejería y Vinculación Laboral',
                        buscadorNombre: selectedRow.buscadorNombre || 'Persona Buscadora de Empleo',
                        curp: selectedRow.curp,
                        folio: `CITA-${selectedRow.cveCita}`,
                        telefono: selectedRow.telefonoBuscador,
                        unidadOperativa: selectedRow.unidadOperativa || selectedRow.centroAtencion || 'Servicio Nacional de Empleo Chiapas'
                      });
                      setShowFormatoModal(true);
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── 7. PIE DE TABLA Y PAGINACIÓN ── */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-semibold">Mostrar</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="text-slate-500 font-semibold">registros por página</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 mr-2 font-mono text-[11px]">
              Página {currentPage} de {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
      {/* ── MODAL DE MAPEO DE MUNICIPIOS A UNIDADES OPERATIVAS ── */}
      <ModalMunicipiosUnidades
        isOpen={showModalMunicipios}
        onClose={() => setShowModalMunicipios(false)}
        onSaved={() => {
          fetchResumen();
          fetchReportData();
        }}
      />

      {showFormatoModal && (
        <FormatoAtencionModal
          token={token || ''}
          isOpen={showFormatoModal}
          onClose={() => setShowFormatoModal(false)}
          data={formatoModalData}
        />
      )}
    </div>
  );
}

// ── RENDERIZADO DE ENCABEZADOS POR PESTAÑA ──
function renderTableHeaders(tab: ReportType) {
  switch (tab) {
    case 'buscadores':
      return (
        <>
          <th className="p-3">CURP / Folio</th>
          <th className="p-3">Nombre Completo</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Sexo</th>
          <th className="p-3">Edad</th>
          <th className="p-3">Escolaridad</th>
          <th className="p-3">Municipio</th>
          <th className="p-3">Contacto</th>
          <th className="p-3">Fecha Registro</th>
          <th className="p-3">Estatus</th>
          <th className="p-3 text-center">Postulaciones</th>
          <th className="p-3 text-center">Colocaciones</th>
        </>
      );
    case 'empresas':
      return (
        <>
          <th className="p-3">RFC</th>
          <th className="p-3">Razón Social / Comercial</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Municipio</th>
          <th className="p-3">Contacto</th>
          <th className="p-3">Teléfono / Correo</th>
          <th className="p-3">Fecha Registro</th>
          <th className="p-3 text-center">Vacantes Totales</th>
          <th className="p-3 text-center">Activas</th>
          <th className="p-3 text-center">Plazas</th>
          <th className="p-3 text-center">Colocados</th>
        </>
      );
    case 'vacantes':
      return (
        <>
          <th className="p-3">No. Vacante</th>
          <th className="p-3">Puesto Ofrecido</th>
          <th className="p-3">Empresa</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3 text-center">Plazas</th>
          <th className="p-3">Salario</th>
          <th className="p-3">Vigencia</th>
          <th className="p-3">Fecha Publicación</th>
          <th className="p-3">Estatus</th>
          <th className="p-3 text-center">Postulados</th>
          <th className="p-3 text-center">Colocados</th>
        </>
      );
    case 'postulaciones':
      return (
        <>
          <th className="p-3">Folio</th>
          <th className="p-3">Buscador</th>
          <th className="p-3">Puesto / Vacante</th>
          <th className="p-3">Empresa</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Fecha Envío</th>
          <th className="p-3">Estatus Postulación</th>
          <th className="p-3">Fecha Res.</th>
          <th className="p-3">Observaciones</th>
          <th className="p-3">Consejero</th>
        </>
      );
    case 'colocaciones':
      return (
        <>
          <th className="p-3">Folio</th>
          <th className="p-3">Candidato Colocado</th>
          <th className="p-3">Puesto</th>
          <th className="p-3">Empresa Contratante</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Salario</th>
          <th className="p-3">Fecha Colocación</th>
          <th className="p-3">Municipio</th>
          <th className="p-3">Consejero Responsable</th>
        </>
      );
    case 'rechazados':
      return (
        <>
          <th className="p-3">Folio</th>
          <th className="p-3">Candidato</th>
          <th className="p-3">Puesto Solicitado</th>
          <th className="p-3">Empresa Evaluadora</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Fecha Rechazo</th>
          <th className="p-3">Motivo / Causa Rechazo</th>
          <th className="p-3">Consejero</th>
        </>
      );
    case 'sin-seguimiento':
      return (
        <>
          <th className="p-3">Folio</th>
          <th className="p-3">Candidato Postulado</th>
          <th className="p-3">Puesto / Vacante</th>
          <th className="p-3">Empresa</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Fecha Postulación</th>
          <th className="p-3 text-center">Días Sin Seguimiento</th>
          <th className="p-3">Estatus</th>
          <th className="p-3">Consejero</th>
          <th className="p-3">Observaciones</th>
        </>
      );
    case 'citas':
      return (
        <>
          <th className="p-3">Folio</th>
          <th className="p-3">Fecha / Hora</th>
          <th className="p-3">Buscador</th>
          <th className="p-3">Teléfono</th>
          <th className="p-3">Consejero Asignado</th>
          <th className="p-3">Unidad Operativa / Sede</th>
          <th className="p-3">Estatus Cita</th>
          <th className="p-3">Observaciones</th>
          <th className="p-3 text-center">Acciones</th>
        </>
      );
    case 'eventos':
      return (
        <>
          <th className="p-3">ID</th>
          <th className="p-3">Evento</th>
          <th className="p-3">Tipo</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Sede</th>
          <th className="p-3">Fecha Evento</th>
          <th className="p-3 text-center">Empresas</th>
          <th className="p-3 text-center">Vacantes</th>
          <th className="p-3 text-center">Inscritos</th>
          <th className="p-3 text-center">Colocados</th>
          <th className="p-3">Estatus</th>
        </>
      );
    case 'seguimiento':
      return (
        <>
          <th className="p-3">ID</th>
          <th className="p-3">Fecha / Hora</th>
          <th className="p-3">Usuario / Consejero</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Rol</th>
          <th className="p-3">Acción</th>
          <th className="p-3">Módulo</th>
          <th className="p-3">Detalle</th>
        </>
      );
    case 'dependientes':
      return (
        <>
          <th className="p-3">Folio</th>
          <th className="p-3">Buscador de Empleo</th>
          <th className="p-3">Unidad Operativa</th>
          <th className="p-3">Municipio</th>
          <th className="p-3 text-center">Total Dep.</th>
          <th className="p-3 text-center">Mayores (&gt;16)</th>
          <th className="p-3 text-center">Menores (&lt;16)</th>
          <th className="p-3">Detalle Primera Infancia</th>
          <th className="p-3">Ingreso Familiar</th>
          <th className="p-3">Contacto</th>
          <th className="p-3">Fecha Registro</th>
          <th className="p-3">Estatus</th>
        </>
      );
  }
}

// ── RENDERIZADO DE FILAS POR PESTAÑA ──
function renderTableRow(tab: ReportType, row: any, onVerFormato?: (row: any) => void) {
  const formatDate = (dateStr: any) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return String(dateStr);
    }
  };

  const formatCurrency = (val: any) => {
    const num = Number(val) || 0;
    return `$${num.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  switch (tab) {
    case 'buscadores':
      return (
        <>
          <td className="p-3 font-mono text-[10px] text-slate-600 font-bold">{row.curp || `SOL-${row.cveSolicitante}`}</td>
          <td className="p-3 font-bold text-slate-800">{row.nombreCompleto}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3">{row.sexo}</td>
          <td className="p-3 font-mono">{row.edad ? `${row.edad} años` : 'N/D'}</td>
          <td className="p-3 text-[11px] text-slate-600">{row.escolaridad}</td>
          <td className="p-3">{row.municipio}</td>
          <td className="p-3 text-[11px]">
            <div>{row.telefono}</div>
            <div className="text-[10px] text-slate-400">{row.correo}</div>
          </td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaRegistro)}</td>
          <td className="p-3">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              row.estatusDescripcion === 'Colocado'
                ? 'bg-emerald-100 text-emerald-800'
                : row.estatusDescripcion === 'Activo'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-slate-100 text-slate-600'
            }`}>
              {row.estatusDescripcion}
            </span>
          </td>
          <td className="p-3 text-center font-mono font-bold text-slate-700">{row.totalPostulaciones}</td>
          <td className="p-3 text-center font-mono font-bold text-emerald-700">{row.totalColocaciones}</td>
        </>
      );
    case 'empresas':
      return (
        <>
          <td className="p-3 font-mono text-[10px] text-slate-600 font-bold">{row.rfc || `EMP-${row.cveEmpresa}`}</td>
          <td className="p-3 font-bold text-slate-800">{row.nombreComercial}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3">{row.municipio}</td>
          <td className="p-3 text-[11px] text-slate-600">{row.contacto}</td>
          <td className="p-3 text-[11px]">
            <div>{row.telefono}</div>
            <div className="text-[10px] text-slate-400">{row.correo}</div>
          </td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaRegistro)}</td>
          <td className="p-3 text-center font-mono font-bold">{row.totalVacantes}</td>
          <td className="p-3 text-center font-mono font-bold text-emerald-700">{row.totalVacantesActivas}</td>
          <td className="p-3 text-center font-mono font-bold text-slate-700">{row.totalPlazasOfertadas}</td>
          <td className="p-3 text-center font-mono font-bold text-blue-700">{row.totalColocados}</td>
        </>
      );
    case 'vacantes':
      return (
        <>
          <td className="p-3 font-mono text-[10px] text-slate-600 font-bold">{row.noVacante || `VAC-${row.cveVacante}`}</td>
          <td className="p-3 font-bold text-slate-800">{row.puestoOfrecido}</td>
          <td className="p-3 text-slate-600">{row.empresaNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 text-center font-mono font-bold">{row.noPlazas}</td>
          <td className="p-3 font-mono font-bold text-emerald-700">{formatCurrency(row.salario)}</td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.vigencia)}</td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaRegistro)}</td>
          <td className="p-3">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              row.estatusDescripcion === 'Activa'
                ? 'bg-emerald-100 text-emerald-800'
                : row.estatusDescripcion === 'Vencida'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-800'
            }`}>
              {row.estatusDescripcion}
            </span>
          </td>
          <td className="p-3 text-center font-mono font-bold text-slate-700">{row.postuladosCount}</td>
          <td className="p-3 text-center font-mono font-bold text-emerald-700">{row.colocadosCount}</td>
        </>
      );
    case 'postulaciones':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-slate-600">POST-{row.idPostulacion}</td>
          <td className="p-3">
            <p className="font-bold text-slate-800">{row.buscadorNombre}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.curp}</p>
          </td>
          <td className="p-3 text-slate-700">
            <p className="font-semibold">{row.puestoOfrecido}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.noVacante}</p>
          </td>
          <td className="p-3 text-slate-600">{row.empresaNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaEnvio)}</td>
          <td className="p-3">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              row.estatusPostulacion === 'Colocado'
                ? 'bg-emerald-100 text-emerald-800'
                : row.estatusPostulacion === 'Rechazado'
                ? 'bg-rose-100 text-rose-800'
                : 'bg-amber-100 text-amber-800'
            }`}>
              {row.estatusPostulacion}
            </span>
          </td>
          <td className="p-3 font-mono text-[11px] text-slate-500">
            {formatDate(row.fechaColocacion || row.fechaRechazo)}
          </td>
          <td className="p-3 text-[11px] text-slate-500 max-w-xs truncate" title={row.motivoOObservacion}>
            {row.motivoOObservacion}
          </td>
          <td className="p-3 text-[11px] text-slate-600">{row.consejeroEnvio}</td>
        </>
      );
    case 'colocaciones':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-emerald-700">COL-{row.idColocacion}</td>
          <td className="p-3">
            <p className="font-bold text-slate-800">{row.buscadorNombre}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.curp}</p>
          </td>
          <td className="p-3 text-slate-800 font-semibold">{row.puestoOfrecido}</td>
          <td className="p-3 text-slate-600">{row.empresaNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 font-mono font-bold text-emerald-700">{formatCurrency(row.salario)}</td>
          <td className="p-3 font-mono font-bold text-emerald-800">{formatDate(row.fechaColocacion)}</td>
          <td className="p-3 text-slate-600">{row.municipioEmpresa}</td>
          <td className="p-3 text-slate-600 text-[11px]">{row.consejeroResponsable}</td>
        </>
      );
    case 'rechazados':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-rose-700">REC-{row.idRechazo}</td>
          <td className="p-3">
            <p className="font-bold text-slate-800">{row.buscadorNombre}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.curp}</p>
          </td>
          <td className="p-3 text-slate-800 font-semibold">{row.puestoOfrecido}</td>
          <td className="p-3 text-slate-600">{row.empresaNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 font-mono font-bold text-rose-800">{formatDate(row.fechaRechazo)}</td>
          <td className="p-3 text-rose-700 font-medium text-[11px] max-w-xs truncate" title={row.motivoRechazo}>
            {row.motivoRechazo}
          </td>
          <td className="p-3 text-slate-600 text-[11px]">{row.consejeroResponsable}</td>
        </>
      );
    case 'sin-seguimiento':
      const dias = Number(row.diasSinSeguimiento) || 0;
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-amber-700">POST-{row.idPostulacion}</td>
          <td className="p-3">
            <p className="font-bold text-slate-800">{row.buscadorNombre}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.curp}</p>
          </td>
          <td className="p-3 text-slate-700">
            <p className="font-semibold">{row.puestoOfrecido}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.noVacante}</p>
          </td>
          <td className="p-3 text-slate-600">{row.empresaNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaEnvio)}</td>
          <td className="p-3 text-center">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono inline-flex items-center gap-1 ${
              dias > 15
                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                : dias > 7
                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            }`}>
              <Clock size={10} />
              {dias} {dias === 1 ? 'día' : 'días'}
            </span>
          </td>
          <td className="p-3">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
              {row.estatusPostulacion || 'Enviado / Pendiente'}
            </span>
          </td>
          <td className="p-3 text-[11px] text-slate-600">{row.consejeroEnvio}</td>
          <td className="p-3 text-[11px] text-slate-500 max-w-xs truncate" title={row.motivoOObservacion}>
            {row.motivoOObservacion}
          </td>
        </>
      );
    case 'citas':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-slate-600">CITA-{row.cveCita}</td>
          <td className="p-3 font-mono text-[11px]">
            <div>{formatDate(row.fechaCita)}</div>
            <div className="text-[10px] text-slate-400">{row.horaCita} hrs</div>
          </td>
          <td className="p-3">
            <p className="font-bold text-slate-800">{row.buscadorNombre}</p>
            <p className="font-mono text-[10px] text-slate-400">{row.curp}</p>
          </td>
          <td className="p-3 text-[11px] text-slate-600">{row.telefonoBuscador}</td>
          <td className="p-3 font-semibold text-slate-700">{row.consejeroNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || row.centroAtencion || 'Oficina SNE'}</td>
          <td className="p-3">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              row.estatusCita === 'Atendida'
                ? 'bg-emerald-100 text-emerald-800'
                : row.estatusCita === 'Ausente'
                ? 'bg-rose-100 text-rose-800'
                : 'bg-blue-100 text-blue-800'
            }`}>
              {row.estatusCita}
            </span>
          </td>
          <td className="p-3 text-[11px] text-slate-500 max-w-xs truncate" title={row.observaciones}>
            {row.observaciones}
          </td>
          <td className="p-3 text-center">
            <button
              type="button"
              onClick={() => onVerFormato && onVerFormato(row)}
              className="p-1.5 rounded-lg bg-[#ddc9a3]/25 hover:bg-[#ddc9a3]/50 text-[#545454] border border-[#ddc9a3] text-xs font-bold transition-all inline-flex items-center gap-1 shadow-2xs cursor-pointer"
              title="Imprimir Formato de Atención"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Formato</span>
            </button>
          </td>
        </>
      );
    case 'eventos':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-slate-600">EVT-{row.cveEvento}</td>
          <td className="p-3 font-bold text-slate-800">{row.nombreEvento}</td>
          <td className="p-3 text-[11px] text-slate-600">{row.tipoEvento}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 text-slate-600">{row.sede}</td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaEvento)}</td>
          <td className="p-3 text-center font-mono font-bold text-slate-700">{row.empresasParticipantes}</td>
          <td className="p-3 text-center font-mono font-bold text-slate-700">{row.vacantesOfertadas}</td>
          <td className="p-3 text-center font-mono font-bold text-sky-700">{row.buscadoresInscritos}</td>
          <td className="p-3 text-center font-mono font-bold text-emerald-700">{row.colocadosEnEvento}</td>
          <td className="p-3">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
              {row.estatusEvento}
            </span>
          </td>
        </>
      );
    case 'seguimiento':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-slate-600">AUD-{row.idSeguimiento}</td>
          <td className="p-3 font-mono text-[11px]">{formatDate(row.fechaRegistro)}</td>
          <td className="p-3 font-bold text-slate-800">{row.consejeroNombre}</td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">{row.unidadOperativa || 'Oficina SNE'}</td>
          <td className="p-3 text-[11px] text-slate-500">{row.rol}</td>
          <td className="p-3 font-mono text-[11px] text-indigo-700 font-bold">{row.tipoAccion}</td>
          <td className="p-3 text-slate-600">{row.modulo}</td>
          <td className="p-3 text-[11px] text-slate-500 max-w-sm truncate" title={row.detalle}>
            {row.detalle}
          </td>
        </>
      );
    case 'dependientes':
      return (
        <>
          <td className="p-3 font-mono text-[10px] font-bold text-slate-600">
            #{row.cveSolicitante}
          </td>
          <td className="p-3">
            <span className="font-bold text-slate-800 block text-xs">{row.nombreCompleto}</span>
            <span className="text-[10px] text-slate-400 font-mono block">CURP: {row.curp}</span>
          </td>
          <td className="p-3 text-[11px] font-semibold text-[#235b4e]">
            {row.unidadOperativa || 'Oficina SNE'}
          </td>
          <td className="p-3 text-slate-600 text-xs">
            {row.municipio || 'Chiapas'}
          </td>
          <td className="p-3 text-center">
            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full font-bold font-mono text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs">
              {row.totalDependientes || 0}
            </span>
          </td>
          <td className="p-3 text-center font-mono font-medium text-slate-600">
            {row.mayores || 0}
          </td>
          <td className="p-3 text-center font-mono font-bold text-sky-700">
            {row.menores || 0}
          </td>
          <td className="p-3 text-xs max-w-xs">
            {row.detallePrimeraInfancia ? (
              <span className="inline-block bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-md px-2 py-1 text-[11px] font-medium leading-tight">
                👶 {row.detallePrimeraInfancia}
              </span>
            ) : (row.menores && row.menores > 0) ? (
              <span className="text-slate-400 text-[10px] italic">
                {row.menores} menor(es) registrado(s)
              </span>
            ) : (
              <span className="text-slate-300 text-[10px]">—</span>
            )}
          </td>
          <td className="p-3 font-mono font-semibold text-emerald-700 text-xs">
            {row.ingresoMensual && Number(row.ingresoMensual) > 0 ? (
              `$${Number(row.ingresoMensual).toLocaleString('es-MX')} MXN`
            ) : (
              <span className="text-slate-400 font-normal">Sin registro</span>
            )}
          </td>
          <td className="p-3 text-[11px] text-slate-600">
            <span className="block font-mono">{row.telefono || 'Sin teléfono'}</span>
            <span className="text-[10px] text-slate-400 block truncate max-w-[150px]">{row.correo || ''}</span>
          </td>
          <td className="p-3 font-mono text-[11px] text-slate-600">
            {formatDate(row.fechaRegistro)}
          </td>
          <td className="p-3">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              row.estatusDescripcion === 'Colocado' ? 'bg-emerald-100 text-emerald-800' :
              row.estatusDescripcion === 'Activo' ? 'bg-sky-100 text-sky-800' :
              'bg-slate-100 text-slate-700'
            }`}>
              {row.estatusDescripcion || 'Registrado'}
            </span>
          </td>
        </>
      );
  }
}
