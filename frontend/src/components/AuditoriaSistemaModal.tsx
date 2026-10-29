import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import {
  Shield,
  Search,
  RefreshCw,
  X,
  Filter,
  Calendar,
  User,
  Activity,
  FileText,
  AlertTriangle,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  Database,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Clock,
  Laptop,
  Copy,
  Check
} from 'lucide-react';

interface AuditoriaSistemaModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
}

export const AuditoriaSistemaModal: React.FC<AuditoriaSistemaModalProps> = ({
  isOpen,
  onClose,
  token
}) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // KPIs
  const [kpis, setKpis] = useState<any>(null);
  const [isLoadingKpis, setIsLoadingKpis] = useState<boolean>(false);

  // Filtros
  const [filterTipo, setFilterTipo] = useState<string>('TODOS');
  const [filterModulo, setFilterModulo] = useState<string>('TODOS');
  const [filterConsejero, setFilterConsejero] = useState<string>('');
  const [filterFechaInicio, setFilterFechaInicio] = useState<string>('');
  const [filterFechaFin, setFilterFechaFin] = useState<string>('');
  const [filterBusqueda, setFilterBusqueda] = useState<string>('');

  // Lista de consejeros de empleo para el filtro
  const [consejerosList, setConsejerosList] = useState<Array<{ id: number; nombre: string; userName?: string }>>([]);

  // Detalle seleccionado para el visor forense
  const [selectedLog, setSelectedLog] = useState<any | null>(null);
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);

  // Formateador seguro de usuario responsable (elimina totalmente la leyenda 'INTERNAL')
  const getDisplayUser = (item: any) => {
    let name = (item?.nombreUsuario || '').trim();
    let uname = (item?.userName || '').trim();
    let role = (item?.rol || '').trim();

    if (!name || name.toUpperCase() === 'INTERNAL') {
      if (uname && uname !== '—' && uname.toUpperCase() !== 'INTERNAL') {
        name = uname;
      } else {
        name = 'Operador del Sistema';
      }
    }

    if (!role || role.toUpperCase() === 'INTERNAL') {
      role = 'Consejero';
    }

    const initial = (name || 'O').charAt(0).toUpperCase();
    const cleanUname = uname && uname !== '—' && uname.toUpperCase() !== 'INTERNAL' ? uname : '';

    return { name, uname: cleanUname, role, initial };
  };

  const fetchKpis = async () => {
    if (!token) return;
    setIsLoadingKpis(true);
    try {
      const data = await api.getAuditoriaResumen(token, {
        fechaInicio: filterFechaInicio || undefined,
        fechaFin: filterFechaFin || undefined
      });
      if (data && data.kpis) {
        setKpis(data.kpis);
      }
    } catch (err) {
      console.error('Error cargando KPIs de auditoría:', err);
    } finally {
      setIsLoadingKpis(false);
    }
  };

  const fetchLogs = async (page = currentPage) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const data = await api.getAuditoriaLogs(token, {
        fechaInicio: filterFechaInicio || undefined,
        fechaFin: filterFechaFin || undefined,
        tipoAccion: filterTipo !== 'TODOS' ? filterTipo : undefined,
        modulo: filterModulo !== 'TODOS' ? filterModulo : undefined,
        usuarioId: filterConsejero ? Number(filterConsejero) : undefined,
        busqueda: filterBusqueda.trim() || undefined,
        page,
        pageSize
      });

      if (data) {
        setLogs(data.items || []);
        setTotalRecords(data.total || 0);
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.page || 1);
      }
    } catch (err) {
      console.error('Error al consultar logs de auditoría:', err);
      toast.error('Error al cargar la auditoría del sistema.');
    } finally {
      setIsLoading(false);
    }
  };

  // Al abrir la pantalla de primera NO cargar datos hasta que el usuario use los filtros
  useEffect(() => {
    if (isOpen) {
      setHasSearched(false);
      setLogs([]);
      setKpis(null);
      setTotalRecords(0);
      setSelectedLog(null);

      // Cargar lista de consejeros de empleo para el selector de filtro
      if (token) {
        api.getConsejerosEmpleo(token).then((data) => {
          if (Array.isArray(data)) {
            const sorted = [...data].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
            setConsejerosList(sorted);
          }
        }).catch((err) => {
          console.error('Error cargando consejeros para filtro de auditoría:', err);
        });
      }
    }
  }, [isOpen, token]);

  const handleApplyFilters = () => {
    setHasSearched(true);
    setCurrentPage(1);
    fetchKpis();
    fetchLogs(1);
  };

  const handleResetFilters = () => {
    setFilterTipo('TODOS');
    setFilterModulo('TODOS');
    setFilterConsejero('');
    setFilterFechaInicio('');
    setFilterFechaFin('');
    setFilterBusqueda('');
    setCurrentPage(1);
    setHasSearched(false);
    setLogs([]);
    setKpis(null);
    setTotalRecords(0);
  };

  // Helper para interpretar los metadatos almacenados en ValoresNuevos
  const parseMetadata = (jsonStr: string | null) => {
    if (!jsonStr) return { ip: '—', status: 200, query: null, motivo: null, payload: null };
    try {
      return JSON.parse(jsonStr);
    } catch {
      return { ip: '—', status: 200, query: null, motivo: null, payload: jsonStr };
    }
  };

  // Exportar logs cargados a CSV
  const handleExportCSV = () => {
    if (logs.length === 0) {
      toast.info('No hay registros para exportar con los filtros actuales.');
      return;
    }

    const headers = ['ID', 'Fecha', 'Usuario', 'Rol', 'Operacion', 'Modulo', 'Accion', 'FilaID', 'Motivo', 'IP', 'EstadoHTTP'];
    const rows = logs.map((log) => {
      const meta = parseMetadata(log.valoresNuevos);
      const motivo = meta.motivo || log.valoresAnteriores || '';
      return [
        log.id,
        `"${new Date(log.fechaRegistro).toLocaleString('es-MX')}"`,
        `"${log.nombreUsuario || log.userName || ''}"`,
        `"${log.rol || ''}"`,
        `"${log.tipoOperacion}"`,
        `"${log.modulo || ''}"`,
        `"${log.accion || ''}"`,
        log.filaId || '',
        `"${motivo.replace(/"/g, '""')}"`,
        `"${meta.ip || ''}"`,
        meta.status || 200
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `auditoria_sistema_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Reporte de auditoría descargado exitosamente.');
  };

  const handleCopyPayload = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
    toast.success('Payload copiado al portapapeles');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-2 sm:p-4 animate-fade-in text-slate-800">
      <div className="bg-white w-full max-w-7xl h-[94vh] rounded-2xl shadow-2xl flex flex-col border border-gob-border overflow-hidden">
        
        {/* ─── ENCABEZADO ─── */}
        <div className="bg-[#235b4e] text-white px-6 py-4 flex items-center justify-between border-b border-[#4a0d26] shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <Shield className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight">Centro de Auditoría Integral del Sistema</h3>
                <span className="bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> Activo 360°
                </span>
              </div>
              <p className="text-xs text-white/80 font-light mt-0.5">
                Trazabilidad completa: qué usuario consulta qué dato, quién crea, modifica o elimina información y sus motivos registrados.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              type="button"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
              title="Descargar reporte en formato CSV"
            >
              <Download className="w-3.5 h-3.5" /> Exportar CSV
            </button>
            <button
              onClick={() => {
                if (hasSearched) {
                  fetchKpis();
                  fetchLogs();
                } else {
                  handleApplyFilters();
                }
              }}
              type="button"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
              title="Actualizar listado"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-300' : ''}`} /> Refrescar
            </button>
            <button
              onClick={onClose}
              type="button"
              className="text-white/70 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer ml-2"
              title="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ─── TARJETAS DE KPIS SUPERIORES ─── */}
        <div className="bg-[#f9fafb] p-4 border-b border-gob-border grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="bg-white p-3.5 rounded-xl border border-gob-border shadow-xs flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Histórico</p>
              <p className="text-lg font-black text-slate-800 font-mono">
                {kpis ? Number(kpis.totalHistorico || 0).toLocaleString() : '—'}
              </p>
              <span className="text-[10px] text-slate-500 font-medium">
                {kpis ? <>Hoy: <strong className="text-blue-700 font-mono">+{kpis?.eventosHoy || 0}</strong></> : <span className="text-slate-400">Sin consultar</span>}
              </span>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gob-border shadow-xs flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Consultas (GET)</p>
              <p className="text-lg font-black text-indigo-700 font-mono">
                {kpis ? Number(kpis.totalConsultas || 0).toLocaleString() : '—'}
              </p>
              <span className="text-[10px] text-slate-500 font-medium">
                {kpis ? <>Hoy: <strong className="text-indigo-700 font-mono">+{kpis?.consultasHoy || 0}</strong></> : <span className="text-slate-400">Sin consultar</span>}
              </span>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gob-border shadow-xs flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Altas & Cambios</p>
              <p className="text-lg font-black text-amber-800 font-mono">
                {kpis ? Number((kpis.totalCreaciones || 0) + (kpis.totalModificaciones || 0)).toLocaleString() : '—'}
              </p>
              <span className="text-[10px] text-slate-500 font-medium">
                {kpis ? <>Hoy: <strong className="text-amber-800 font-mono">+{((kpis?.creacionesHoy || 0) + (kpis?.modificacionesHoy || 0))}</strong></> : <span className="text-slate-400">Sin consultar</span>}
              </span>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gob-border shadow-xs flex items-center gap-3 border-l-4 border-l-rose-600">
            <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center border border-rose-200">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-rose-700 tracking-wider">Eliminaciones / Bajas</p>
              <p className="text-lg font-black text-rose-800 font-mono">
                {kpis ? Number(kpis.totalEliminaciones || 0).toLocaleString() : '—'}
              </p>
              <span className="text-[10px] text-rose-600 font-medium">
                {kpis ? <>Hoy: <strong className="text-rose-700 font-mono">+{kpis?.eliminacionesHoy || 0}</strong> con motivo</> : <span className="text-slate-400">Sin consultar</span>}
              </span>
            </div>
          </div>
        </div>

        {/* ─── FILTROS Y BÚSQUEDA ─── */}
        <div className="bg-white p-4 border-b border-gob-border flex flex-wrap gap-3 items-end text-xs">
          {/* Tipo de Operación */}
          <div className="flex flex-col gap-1 min-w-[140px] flex-1 sm:flex-initial">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Tipo de Operación</label>
            <select
              value={filterTipo}
              onChange={(e) => setFilterTipo(e.target.value)}
              className="bg-[#f5f5f7] border border-gob-border rounded-lg px-2.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-[#235b4e] cursor-pointer"
            >
              <option value="TODOS">Todas las operaciones</option>
              <option value="CONSULTA">🔍 Consultas de Datos (GET)</option>
              <option value="CREACION">➕ Altas / Creaciones (POST)</option>
              <option value="MODIFICACION">✏️ Modificaciones (PUT/PATCH)</option>
              <option value="ELIMINACION">🗑️ Eliminaciones y Bajas (DELETE)</option>
            </select>
          </div>

          {/* Módulo */}
          <div className="flex flex-col gap-1 min-w-[150px] flex-1 sm:flex-initial">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Módulo del Sistema</label>
            <select
              value={filterModulo}
              onChange={(e) => setFilterModulo(e.target.value)}
              className="bg-[#f5f5f7] border border-gob-border rounded-lg px-2.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-[#235b4e] cursor-pointer"
            >
              <option value="TODOS">Todos los módulos</option>
              <option value="buscadores">Buscadores & Expedientes</option>
              <option value="vacantes">Ofertas de Empleo / Vacantes</option>
              <option value="empresas">Empresas</option>
              <option value="consejeros">Citas & Consejería</option>
              <option value="callcenter">Call Center</option>
              <option value="usuarios">Usuarios & Seguridad</option>
              <option value="AtencionCiudadana">Atención Ciudadana</option>
              <option value="eventos">Eventos / Ferias</option>
            </select>
          </div>

          {/* Consejero de Empleo */}
          <div className="flex flex-col gap-1 min-w-[170px] flex-1 sm:flex-initial">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Consejero / Responsable</label>
            <select
              value={filterConsejero}
              onChange={(e) => setFilterConsejero(e.target.value)}
              className="bg-[#f5f5f7] border border-gob-border rounded-lg px-2.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-[#235b4e] cursor-pointer"
            >
              <option value="">Todos los consejeros</option>
              {consejerosList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Fecha Inicio */}
          <div className="flex flex-col gap-1 min-w-[130px]">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Fecha Desde</label>
            <input
              type="date"
              value={filterFechaInicio}
              onChange={(e) => setFilterFechaInicio(e.target.value)}
              className="bg-[#f5f5f7] border border-gob-border rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            />
          </div>

          {/* Fecha Fin */}
          <div className="flex flex-col gap-1 min-w-[130px]">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Fecha Hasta</label>
            <input
              type="date"
              value={filterFechaFin}
              onChange={(e) => setFilterFechaFin(e.target.value)}
              className="bg-[#f5f5f7] border border-gob-border rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            />
          </div>

          {/* Buscador de texto */}
          <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Buscar por Usuario, Motivo o Recurso</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Nombre, username, CURP, folio, motivo..."
                value={filterBusqueda}
                onChange={(e) => setFilterBusqueda(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyFilters();
                }}
                className="w-full bg-[#f5f5f7] border border-gob-border rounded-lg pl-8 pr-3 py-2 text-xs font-medium focus:ring-1 focus:ring-[#235b4e]"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex gap-2">
            <button
              onClick={handleApplyFilters}
              type="button"
              className="bg-[#235b4e] hover:bg-[#10312b] text-white font-bold text-xs px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Filter className="w-3.5 h-3.5" /> Filtrar
            </button>
            <button
              onClick={handleResetFilters}
              type="button"
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs px-3 py-2 rounded-lg transition-all cursor-pointer"
            >
              Limpiar
            </button>
          </div>
        </div>

        {/* ─── CONTENEDOR PRINCIPAL: TABLA DE AUDITORÍA ─── */}
        <div className="flex-1 overflow-auto bg-slate-50 p-4">
          {isLoading ? (
            <div className="p-16 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-9 h-9 border-3 border-[#235b4e] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-600">Cargando registros forenses de auditoría...</p>
            </div>
          ) : !hasSearched ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center flex flex-col items-center justify-center gap-3 max-w-xl mx-auto my-10 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#235b4e] flex items-center justify-center border border-emerald-100 shadow-xs">
                <Filter className="w-8 h-8 text-[#235b4e]" />
              </div>
              <h4 className="text-base font-extrabold text-slate-800">Centro de Consulta de Auditoría</h4>
              <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                Para garantizar un rendimiento óptimo del sistema, los registros no se cargan automáticamente al ingresar. 
                Defina los filtros deseados (rango de fechas, módulo, tipo de operación o término de búsqueda) y haga clic en <strong>"Filtrar"</strong>.
              </p>
              <button
                onClick={handleApplyFilters}
                type="button"
                className="mt-2 bg-[#235b4e] hover:bg-[#10312b] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-sm"
              >
                <Search className="w-4 h-4 text-amber-300" />
                Buscar Registros de Auditoría
              </button>
            </div>
          ) : logs.length === 0 ? (
            <div className="bg-white rounded-xl border border-gob-border p-12 text-center flex flex-col items-center justify-center gap-2">
              <Shield className="w-12 h-12 text-slate-300" />
              <h4 className="text-sm font-bold text-slate-700">No se encontraron registros de auditoría</h4>
              <p className="text-xs text-slate-500 max-w-md">
                No hay actividades que coincidan con los filtros seleccionados. Pruebe ampliando el rango de fechas o limpiando los filtros.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gob-border shadow-xs overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <th className="p-3 w-36">Fecha / Hora</th>
                    <th className="p-3">Usuario Responsable</th>
                    <th className="p-3 text-center w-28">Operación</th>
                    <th className="p-3">Módulo / Acción</th>
                    <th className="p-3">Motivo / Justificación</th>
                    <th className="p-3 w-28">IP / Estado</th>
                    <th className="p-3 text-right w-24">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {logs.map((item) => {
                    const meta = parseMetadata(item.valoresNuevos);
                    const motivo = meta.motivo || (item.valoresAnteriores?.startsWith('[MOTIVO]:') ? item.valoresAnteriores.replace('[MOTIVO]:', '').trim() : item.valoresAnteriores);
                    const accionUpper = (item.accion || '').toUpperCase();
                    const isConsulta = item.tipoOperacion === 'CONSULTA' || accionUpper.includes('[GET]');
                    const isCreacion = !isConsulta && (item.tipoOperacion === 'CREACION' || accionUpper.includes('[POST]'));
                    const isModificacion = !isConsulta && !isCreacion && (item.tipoOperacion === 'MODIFICACION' || accionUpper.includes('[PUT]') || accionUpper.includes('[PATCH]'));
                    const isEliminacion = !isConsulta && !isCreacion && !isModificacion && (item.tipoOperacion === 'ELIMINACION' || accionUpper.includes('[DELETE]'));

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Fecha */}
                        <td className="p-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          <div className="font-semibold text-slate-800">
                            {new Date(item.fechaRegistro).toLocaleDateString('es-MX')}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(item.fechaRegistro).toLocaleTimeString('es-MX')}
                          </div>
                        </td>

                        {/* Usuario Responsable */}
                        <td className="p-3">
                          {(() => {
                            const u = getDisplayUser(item);
                            return (
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-[#235b4e]/10 text-[#235b4e] font-black flex items-center justify-center text-[10px] shrink-0 border border-emerald-200/60">
                                  {u.initial}
                                </div>
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-800 block truncate" title={u.name}>
                                    {u.name}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-mono block">
                                    {u.uname ? `@${u.uname} • ` : ''}{u.role}
                                  </span>
                                </div>
                              </div>
                            );
                          })()}
                        </td>

                        {/* Tipo de Operación Badge */}
                        <td className="p-3 text-center whitespace-nowrap">
                          {isConsulta ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                              🔍 CONSULTA
                            </span>
                          ) : isCreacion ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                              ➕ ALTA / POST
                            </span>
                          ) : isModificacion ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                              ✏️ CAMBIO / PUT
                            </span>
                          ) : isEliminacion ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                              🗑️ BAJA / DEL
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                              ⚙️ ACCIÓN
                            </span>
                          )}
                        </td>

                        {/* Módulo / Acción */}
                        <td className="p-3">
                          <span className="font-bold text-slate-800 text-[11px] block">
                            {item.modulo}
                            {item.filaId && (
                              <span className="ml-1 text-[10px] bg-slate-100 text-slate-700 px-1 py-0.2 rounded font-mono">
                                ID: #{item.filaId}
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 block truncate max-w-xs mt-0.5" title={item.accion}>
                            {item.accion}
                          </span>
                        </td>

                        {/* Motivo / Causa */}
                        <td className="p-3 max-w-xs">
                          {motivo ? (
                            <div className="bg-rose-50/80 border border-rose-200/80 rounded px-2 py-1 text-[11px] text-rose-900 font-medium">
                              <span className="font-bold block text-[9px] uppercase text-rose-700 tracking-wider">Motivo registrado:</span>
                              <p className="line-clamp-2" title={motivo}>{motivo}</p>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">
                              {isEliminacion ? 'Sin motivo especificado' : 'Operación estándar'}
                            </span>
                          )}
                        </td>

                        {/* IP y Estado */}
                        <td className="p-3 font-mono text-[10px] whitespace-nowrap">
                          <div className="text-slate-600 font-semibold">{meta.ip || '127.0.0.1'}</div>
                          <span className={`inline-block mt-0.5 px-1 py-0.2 rounded font-bold text-[9px] ${
                            (meta.status || 200) < 400 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            HTTP {meta.status || 200}
                          </span>
                        </td>

                        {/* Botón Ver Detalle */}
                        <td className="p-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedLog(item)}
                            className="bg-slate-100 hover:bg-[#235b4e] hover:text-white text-slate-700 font-bold text-[10px] uppercase px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ml-auto"
                            title="Inspeccionar traza forense de la operación"
                          >
                            <Eye className="w-3 h-3" /> Detalle
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ─── BARRA DE PAGINACIÓN ─── */}
        <div className="bg-white px-6 py-3 border-t border-gob-border flex flex-wrap items-center justify-between text-xs gap-3">
          {!hasSearched ? (
            <div className="text-slate-500 font-medium text-[11px] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              Seleccione los criterios de búsqueda arriba y haga clic en <strong>"Filtrar"</strong> para consultar la bitácora forense.
            </div>
          ) : (
            <>
              <div className="text-slate-500 font-medium text-[11px]">
                Mostrando registros del <strong className="text-slate-800">{logs.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}</strong> al{' '}
                <strong className="text-slate-800">{Math.min(currentPage * pageSize, totalRecords)}</strong> de un total de{' '}
                <strong className="text-slate-800 font-mono">{Number(totalRecords).toLocaleString()}</strong>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500">Por página:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setPageSize(val);
                    setCurrentPage(1);
                    if (token) {
                      api.getAuditoriaLogs(token, {
                        fechaInicio: filterFechaInicio || undefined,
                        fechaFin: filterFechaFin || undefined,
                        tipoAccion: filterTipo !== 'TODOS' ? filterTipo : undefined,
                        modulo: filterModulo !== 'TODOS' ? filterModulo : undefined,
                        usuarioId: filterConsejero ? Number(filterConsejero) : undefined,
                        busqueda: filterBusqueda.trim() || undefined,
                        page: 1,
                        pageSize: val
                      }).then((res) => {
                        setLogs(res.items || []);
                        setTotalRecords(res.total || 0);
                        setTotalPages(res.totalPages || 1);
                        setCurrentPage(1);
                      });
                    }
                  }}
                  className="bg-[#f5f5f7] border border-gob-border rounded px-2 py-1 text-xs font-semibold"
                >
                  <option value="15">15</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>

                <div className="flex items-center gap-1 ml-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1 || isLoading}
                    onClick={() => fetchLogs(currentPage - 1)}
                    className="p-1.5 rounded border border-gob-border bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Página anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-bold font-mono text-[11px]">
                    {currentPage} / {totalPages || 1}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages || isLoading}
                    onClick={() => fetchLogs(currentPage + 1)}
                    className="p-1.5 rounded border border-gob-border bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Página siguiente"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── MODAL VISOR FORENSE DE AUDITORÍA DETALLADA ─── */}
      {selectedLog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gob-border overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-[#1f2937] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold">Detalle Forense del Registro #{selectedLog.id}</h4>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Información General del Actor */}
              {(() => {
                const u = getDisplayUser(selectedLog);
                return (
                  <div className="bg-[#f9fafb] p-3.5 rounded-xl border border-gob-border grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Usuario Responsable</span>
                      <p className="font-bold text-slate-800 text-sm mt-0.5">{u.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {u.uname ? `@${u.uname} • ` : ''}ID #{selectedLog.usuarioId || 'General'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Rol / Permisos</span>
                      <p className="font-bold text-slate-800 mt-0.5">{u.role}</p>
                      <p className="text-[10px] text-slate-500">{selectedLog.email !== '—' ? selectedLog.email : ''}</p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Fecha y Hora</span>
                      <p className="font-mono text-slate-700 font-semibold mt-0.5">
                        {new Date(selectedLog.fechaRegistro).toLocaleString('es-MX')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">IP & Protocolo</span>
                      <p className="font-mono text-slate-700 font-semibold mt-0.5">
                        {parseMetadata(selectedLog.valoresNuevos).ip || '127.0.0.1'} • HTTP {parseMetadata(selectedLog.valoresNuevos).status || 200}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Acción y Módulo */}
              <div className="bg-white p-3.5 rounded-xl border border-gob-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Acción Ejecutada</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 font-mono">
                    {selectedLog.tipoOperacion}
                  </span>
                </div>
                <p className="font-mono text-xs text-slate-800 font-bold bg-slate-50 p-2 rounded border border-slate-200">
                  {selectedLog.accion}
                </p>
                {selectedLog.filaId && (
                  <p className="text-[11px] text-slate-600 font-semibold">
                    Recurso ID / Fila afectada: <strong className="text-slate-900 font-mono">#{selectedLog.filaId}</strong>
                  </p>
                )}
              </div>

              {/* Alerta de Motivo / Justificación */}
              {(parseMetadata(selectedLog.valoresNuevos).motivo || selectedLog.valoresAnteriores) && (
                <div className="bg-rose-50 border border-rose-300 rounded-xl p-3.5 space-y-1 text-rose-900">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    Motivo / Justificación Registrada:
                  </div>
                  <p className="text-xs font-semibold pl-5 text-rose-950">
                    {parseMetadata(selectedLog.valoresNuevos).motivo || selectedLog.valoresAnteriores}
                  </p>
                </div>
              )}

              {/* Query parameters si fue consulta */}
              {parseMetadata(selectedLog.valoresNuevos).query && (
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Parámetros de Consulta (Query String)</span>
                  <div className="bg-slate-900 text-amber-300 font-mono text-[11px] p-2.5 rounded-lg border border-slate-800 break-all">
                    {parseMetadata(selectedLog.valoresNuevos).query}
                  </div>
                </div>
              )}

              {/* Payload completo */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Datos Enviados / Payload Técnico</span>
                  <button
                    type="button"
                    onClick={() => handleCopyPayload(selectedLog.valoresNuevos || '')}
                    className="text-[10px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer bg-slate-100 px-2 py-0.5 rounded border border-slate-200"
                  >
                    {copiedPayload ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {copiedPayload ? 'Copiado' : 'Copiar JSON'}
                  </button>
                </div>
                <div className="bg-[#111827] text-emerald-400 font-mono text-[11px] p-3 rounded-xl border border-slate-800 overflow-x-auto max-h-48">
                  <pre className="whitespace-pre-wrap">
                    {(() => {
                      try {
                        const parsed = JSON.parse(selectedLog.valoresNuevos || '{}');
                        return JSON.stringify(parsed, null, 2);
                      } catch {
                        return selectedLog.valoresNuevos || 'Sin payload adicional.';
                      }
                    })()}
                  </pre>
                </div>
              </div>
            </div>

            <div className="bg-slate-100 px-5 py-3 border-t border-gob-border flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs px-4 py-2 rounded-lg transition-all cursor-pointer"
              >
                Cerrar Detalle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
