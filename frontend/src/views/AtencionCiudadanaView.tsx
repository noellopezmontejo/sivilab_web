import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import {
  FileText,
  Users,
  Plus,
  Check,
  Download,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  Link as LinkIcon,
  Eye,
  Info,
  User,
  Clock,
  FileCheck,
  Printer,
  RotateCcw,
  Search,
  RefreshCw,
  X,
  ShieldCheck,
  FolderOpen,
  CheckCircle2
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import { BuscadorSearchSelector } from '../components/BuscadorSearchSelector';
import { ProspectoSearchSelector } from '../components/ProspectoSearchSelector';
import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';
import { HistorialInteraccionesModal } from '../components/CallCenterProspectosTab';
import { FormatoAtencionModal, type FormatoAtencionData } from '../components/FormatoAtencionModal';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

export const AtencionCiudadanaView: React.FC = () => {
  const { token, hasPermission, userInfo } = useAppContext();
  const canAccess =
    userInfo?.idRol === 1 ||
    userInfo?.rol === 'ADMINISTRADOR' ||
    userInfo?.rol === 'ADMIN' ||
    (hasPermission && hasPermission('ATENCION_CIUDADANA'));

  const [memorandums, setMemorandums] = useState<any[]>([]);
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reopeningId, setReopeningId] = useState<number | null>(null);

  // Filtros de tabla
  const [searchTerm, setSearchTerm] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<'TODOS' | 'Aperturado' | 'Cerrado'>('TODOS');

  const [showApertura, setShowApertura] = useState(false);
  const [showCierre, setShowCierre] = useState(false);
  const [showVincular, setShowVincular] = useState(false);
  const [showDetalle, setShowDetalle] = useState(false);
  const [detalleData, setDetalleData] = useState<any>(null);
  const [selectedMemo, setSelectedMemo] = useState<number | null>(null);
  const [expandedElement, setExpandedElement] = useState<{
    idElemento: number;
    idPersona: number;
    nombre: string;
    tipo: string;
  } | null>(null);
  const [showFormatoModal, setShowFormatoModal] = useState(false);
  const [formatoModalData, setFormatoModalData] = useState<FormatoAtencionData | null>(null);

  const [vincularForm, setVincularForm] = useState({
    IdPersona: 0,
    TipoElemento: 'Candidato (SNE)',
    HistorialSeguimiento: ''
  });

  // Form State
  const [aperturaForm, setAperturaForm] = useState({
    NumeroMemorandumApertura: '',
    FechaApertura: new Date().toISOString().split('T')[0],
    DescripcionBreve: '',
    IdEmisorApertura: 0,
    EmisorAperturaPuesto: '',
    EmisorAperturaArea: '',
    NumeroPersonasSeguimiento: 1
  });

  const [cierreForm, setCierreForm] = useState({
    IdMemorandum: 0,
    NumeroMemorandumCierre: '',
    FechaEmisionCierre: new Date().toISOString().split('T')[0],
    LugarEmision: 'Tuxtla Gutiérrez, Chiapas',
    IdEmisorCierre: 0,
    EmisorCierrePuesto: '',
    EmisorCierreArea: '',
    IdDestinatario: 0,
    CuerpoDocumento: ''
  });

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [memosData, funcData] = await Promise.all([
        api.atencionObtenerListado(token),
        api.getFuncionarios(token, false)
      ]);
      setMemorandums(Array.isArray(memosData) ? memosData : []);
      setFuncionarios(funcData.data || []);
    } catch (e) {
      console.error(e);
      toast.error('Error al cargar la información.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const stats = useMemo(() => {
    const total = memorandums.length;
    const activos = memorandums.filter((m) => m.estado === 'Aperturado').length;
    const cerrados = memorandums.filter((m) => m.estado === 'Cerrado').length;
    const personas = memorandums.reduce((acc, curr) => acc + (curr.numeroPersonasSeguimiento || 0), 0);
    return { total, activos, cerrados, personas };
  }, [memorandums]);

  const filteredMemorandums = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return memorandums.filter((memo) => {
      if (estadoFilter !== 'TODOS' && memo.estado !== estadoFilter) return false;
      if (!term) return true;
      return (
        (memo.numeroMemorandumApertura || '').toLowerCase().includes(term) ||
        (memo.numeroMemorandumCierre || '').toLowerCase().includes(term) ||
        (memo.emisorApertura || '').toLowerCase().includes(term) ||
        (memo.descripcionBreve || '').toLowerCase().includes(term)
      );
    });
  }, [memorandums, searchTerm, estadoFilter]);

  const handleFuncionarioAperturaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value);
    const func = funcionarios.find((f) => f.idFuncionario === id);
    if (func) {
      setAperturaForm({
        ...aperturaForm,
        IdEmisorApertura: id,
        EmisorAperturaPuesto: func.puesto || '',
        EmisorAperturaArea: func.area || ''
      });
    }
  };

  const handleFuncionarioCierreChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value);
    const func = funcionarios.find((f) => f.idFuncionario === id);
    if (func) {
      setCierreForm({
        ...cierreForm,
        IdEmisorCierre: id,
        EmisorCierrePuesto: func.puesto || '',
        EmisorCierreArea: func.area || ''
      });
    }
  };

  const handleCreateApertura = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (aperturaForm.IdEmisorApertura === 0) {
      toast.error('Debe seleccionar un Funcionario Emisor.');
      return;
    }

    try {
      await api.atencionCrearApertura(token, aperturaForm);
      toast.success('Memorándum aperturado con éxito');
      setShowApertura(false);
      setAperturaForm({
        NumeroMemorandumApertura: '',
        FechaApertura: new Date().toISOString().split('T')[0],
        DescripcionBreve: '',
        IdEmisorApertura: 0,
        EmisorAperturaPuesto: '',
        EmisorAperturaArea: '',
        NumeroPersonasSeguimiento: 1
      });
      fetchData();
    } catch (error) {
      console.error('Error al aperturar', error);
      toast.error('Ocurrió un error al crear la apertura.');
    }
  };

  const handleOpenCierreModal = async (memo: any) => {
    setSelectedMemo(memo.idMemorandum);
    setCierreForm({
      IdMemorandum: memo.idMemorandum,
      NumeroMemorandumCierre: memo.numeroMemorandumCierre || '',
      FechaEmisionCierre: new Date().toISOString().split('T')[0],
      LugarEmision: 'Tuxtla Gutiérrez, Chiapas',
      IdEmisorCierre: 0,
      EmisorCierrePuesto: '',
      EmisorCierreArea: '',
      IdDestinatario: 0,
      CuerpoDocumento: ''
    });

    // Si fue reaperturado previamente y tiene cuerpo guardado, prellenar para facilitar edición
    if (token && memo.numeroMemorandumCierre) {
      try {
        const det = await api.atencionObtenerDetalle(token, memo.idMemorandum);
        if (det) {
          setCierreForm((prev) => ({
            ...prev,
            NumeroMemorandumCierre: det.numeroMemorandumCierre || prev.NumeroMemorandumCierre,
            LugarEmision: det.lugarEmision || prev.LugarEmision,
            CuerpoDocumento: det.cuerpoDocumento || prev.CuerpoDocumento
          }));
        }
      } catch {
        // Silencioso si no hay cierre previo
      }
    }

    setShowCierre(true);
  };

  const handleCloseMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (cierreForm.IdEmisorCierre === 0 || cierreForm.IdDestinatario === 0) {
      toast.error('Debe seleccionar Emisor y Destinatario.');
      return;
    }

    const stripped = cierreForm.CuerpoDocumento.replace(/(<([^>]+)>)/gi, '').trim();
    if (!stripped) {
      toast.error('El cuerpo del documento no puede estar vacío.');
      return;
    }

    try {
      await api.atencionCerrarMemorandum(token, cierreForm);
      toast.success('Memorándum cerrado correctamente');
      setShowCierre(false);
      fetchData();
    } catch (error) {
      console.error('Error al cerrar', error);
      toast.error('Ocurrió un error al cerrar el memorándum.');
    }
  };

  const handleReaperturarMemo = async (idMemorandum: number, folio?: string) => {
    if (!token) return;
    const confirmResult = await Swal.fire({
      title: '¿Reaperturar Memorándum?',
      html: `<p class="text-sm text-slate-600">El memorándum <strong>${folio || `#${idMemorandum}`}</strong> volverá al estado <strong>Aperturado</strong> para vincular más personas o actualizar su cierre.</p>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, reaperturar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#235b4e',
      cancelButtonColor: '#64748b'
    });

    if (!confirmResult.isConfirmed) return;

    setReopeningId(idMemorandum);
    try {
      await api.atencionReaperturarMemorandum(token, idMemorandum);
      toast.success('Memorándum reaperturado. Ahora puedes vincular personas o volver a cerrarlo.');
      await fetchData();
      if (showDetalle && detalleData?.idMemorandum === idMemorandum) {
        await handleVerDetalles(idMemorandum);
      }
    } catch (error: any) {
      console.error('Error al reaperturar', error);
      toast.error(error?.message || 'No se pudo reaperturar el memorándum.');
    } finally {
      setReopeningId(null);
    }
  };

  const handleVincularElemento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedMemo) return;
    if (vincularForm.IdPersona === 0) {
      toast.error('Debe seleccionar a la persona (Prospecto o Candidato).');
      return;
    }
    try {
      await api.atencionVincularElemento(token, selectedMemo, vincularForm);
      toast.success('Elemento vinculado al memorándum.');
      setShowVincular(false);
      setVincularForm({ IdPersona: 0, TipoElemento: 'Candidato (SNE)', HistorialSeguimiento: '' });
      fetchData();
    } catch (error) {
      console.error('Error al vincular', error);
      toast.error('Ocurrió un error al vincular la persona.');
    }
  };

  const handleVerDetalles = async (id: number) => {
    if (!token) return;
    try {
      setExpandedElement(null);
      const data = await api.atencionObtenerDetalle(token, id);
      setDetalleData(data);
      setShowDetalle(true);
    } catch (error) {
      console.error('Error al cargar detalles', error);
      toast.error('Error al obtener los detalles del memorándum.');
    }
  };

  const downloadPdf = async (id: number) => {
    if (!token) return;
    try {
      toast.info('Generando expediente PDF...', { id: 'pdf-toast' });
      const blob = await api.atencionDescargarPdf(token, id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Expediente_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success('Descarga completada', { id: 'pdf-toast' });
    } catch (e) {
      console.error('Error al descargar PDF', e);
      toast.error('Aún faltan implementar campos para el PDF, pero los datos se guardaron correctamente.', { id: 'pdf-toast' });
    }
  };

  if (!canAccess) {
    return (
      <div className="p-8 max-w-xl mx-auto my-12 bg-white rounded-2xl border border-slate-200 shadow-lg text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center font-bold text-xl">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-slate-800">Acceso Restringido</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Su rol no tiene asignada la tarea <strong>Módulo de Atención Ciudadana (ATENCION_CIUDADANA)</strong>. Contacte al administrador si requiere acceso a este módulo.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto min-h-screen space-y-6 animate-fade-in">
      {/* CABECERA EJECUTIVA INSTITUCIONAL */}
      <div className="bg-gradient-to-r from-[#102e28] via-[#235b4e] to-[#611232] rounded-2xl p-6 sm:p-8 text-white shadow-xl border border-white/10 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-80 h-80 bg-[#bc955c]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-10 bottom-0 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-widest text-[#f0dfc2]">
              <ShieldCheck size={13} />
              SIVILAB • Seguimiento Institucional
            </div>
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-xl border border-white/15 shrink-0">
                <FileText className="text-[#bc955c] w-7 h-7" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Atención Ciudadana
              </h1>
            </div>
            <p className="text-white/80 text-xs sm:text-sm leading-relaxed">
              Gestión integral de memorándums institucionales para la atención y vinculación de prospectos y candidatos. Controla aperturas, cierres, reactivaciones y expedientes PDF en un solo lugar.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
              title="Actualizar listado"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
            <button
              type="button"
              onClick={() => setShowApertura(true)}
              className="inline-flex items-center gap-2.5 bg-[#bc955c] hover:bg-[#a68049] text-white px-6 py-3 rounded-xl font-bold text-xs sm:text-sm shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Plus size={18} strokeWidth={2.5} />
              Aperturar Memorándum
            </button>
          </div>
        </div>
      </div>

      {/* DASHBOARD KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setEstadoFilter('TODOS')}
          className={`text-left bg-white rounded-2xl p-5 border transition-all shadow-sm hover:shadow-md cursor-pointer ${
            estadoFilter === 'TODOS' ? 'border-[#235b4e] ring-2 ring-[#235b4e]/15' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Memorándums</span>
            <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
              <ClipboardList size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">{stats.total}</p>
          <p className="text-[11px] text-slate-400 mt-1">Ver todos los folios</p>
        </button>

        <button
          type="button"
          onClick={() => setEstadoFilter('Aperturado')}
          className={`text-left bg-white rounded-2xl p-5 border transition-all shadow-sm hover:shadow-md cursor-pointer ${
            estadoFilter === 'Aperturado' ? 'border-amber-500 ring-2 ring-amber-500/15' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Activos / Aperturados</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
              <FolderOpen size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">{stats.activos}</p>
          <p className="text-[11px] text-amber-600/80 mt-1 font-medium">En seguimiento activo</p>
        </button>

        <button
          type="button"
          onClick={() => setEstadoFilter('Cerrado')}
          className={`text-left bg-white rounded-2xl p-5 border transition-all shadow-sm hover:shadow-md cursor-pointer ${
            estadoFilter === 'Cerrado' ? 'border-emerald-600 ring-2 ring-emerald-600/15' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Cerrados</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">{stats.cerrados}</p>
          <p className="text-[11px] text-emerald-600/80 mt-1 font-medium">Concluidos o reaperturables</p>
        </button>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#611232]">Personas Atendidas</span>
            <div className="p-2 rounded-lg bg-[#611232]/10 text-[#611232]">
              <Users size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">{stats.personas}</p>
          <p className="text-[11px] text-slate-400 mt-1">Acumulado en seguimientos</p>
        </div>
      </div>

      {/* TABLA PRINCIPAL CON BARRA DE FILTROS */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#235b4e]/10 text-[#235b4e]">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800">Listado de Seguimientos</h2>
              <p className="text-[11px] text-slate-500">
                Mostrando <strong className="text-slate-700">{filteredMemorandums.length}</strong> de {memorandums.length} memorándums
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por folio, emisor o asunto..."
                className="w-full sm:w-64 pl-9 pr-8 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
              {(['TODOS', 'Aperturado', 'Cerrado'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setEstadoFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    estadoFilter === tab
                      ? 'bg-[#235b4e] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab === 'TODOS' ? 'Todos' : tab === 'Aperturado' ? 'Aperturados' : 'Cerrados'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 text-slate-500 text-[11px] uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-5 font-bold">No. Apertura / Folio</th>
                <th className="py-3.5 px-5 font-bold">Emisor (Apertura)</th>
                <th className="py-3.5 px-5 font-bold">Fecha</th>
                <th className="py-3.5 px-5 font-bold">Estado</th>
                <th className="py-3.5 px-5 font-bold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="text-xs sm:text-sm text-slate-700 divide-y divide-slate-100">
              {filteredMemorandums.map((memo) => {
                const isAperturado = memo.estado === 'Aperturado';
                const isCerrado = memo.estado === 'Cerrado';
                return (
                  <tr key={memo.idMemorandum} className="hover:bg-slate-50/90 transition-colors group">
                    <td className="py-4 px-5 align-middle">
                      <div className="font-bold text-[#611232] font-mono text-xs sm:text-sm">
                        {memo.numeroMemorandumApertura}
                      </div>
                      {memo.numeroMemorandumCierre && (
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          Cierre: {memo.numeroMemorandumCierre}
                        </div>
                      )}
                      {memo.descripcionBreve && (
                        <p className="text-[11px] text-slate-500 line-clamp-1 max-w-xs mt-0.5" title={memo.descripcionBreve}>
                          {memo.descripcionBreve}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-5 align-middle">
                      <div className="font-semibold text-slate-800 text-xs sm:text-sm">{memo.emisorApertura}</div>
                    </td>
                    <td className="py-4 px-5 align-middle text-slate-500 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-xs bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/70">
                        <Calendar size={13} className="text-slate-400" />
                        {new Date(memo.fechaApertura).toLocaleDateString('es-MX')}
                      </div>
                    </td>
                    <td className="py-4 px-5 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide border ${
                          isAperturado
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isAperturado ? 'bg-amber-500 animate-pulse' : 'bg-emerald-600'
                          }`}
                        />
                        {memo.estado}
                      </span>
                    </td>
                    <td className="py-4 px-5 align-middle">
                      <div className="flex justify-end items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleVerDetalles(memo.idMemorandum)}
                          className="bg-white border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:border-slate-300 transition-all text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <Eye size={14} /> Detalles
                        </button>

                        {isAperturado && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMemo(memo.idMemorandum);
                                setShowVincular(true);
                              }}
                              className="bg-[#bc955c] hover:bg-[#a37e47] text-white px-3.5 py-1.5 rounded-lg hover:shadow-sm transition-all text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <LinkIcon size={14} /> Vincular
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenCierreModal(memo)}
                              className="bg-[#235b4e] hover:bg-[#194239] text-white px-3.5 py-1.5 rounded-lg hover:shadow-sm transition-all text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check size={14} /> Cerrar
                            </button>
                          </>
                        )}

                        {isCerrado && (
                          <>
                            <button
                              type="button"
                              onClick={() => downloadPdf(memo.idMemorandum)}
                              className="bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-1.5 rounded-lg hover:shadow-sm transition-all text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download size={14} /> PDF
                            </button>
                            <button
                              type="button"
                              disabled={reopeningId === memo.idMemorandum}
                              onClick={() => handleReaperturarMemo(memo.idMemorandum, memo.numeroMemorandumApertura)}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 px-3 py-1.5 rounded-lg transition-all text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              title="Volver a aperturar para vincular más personas o editar el cierre"
                            >
                              <RotateCcw size={14} className={reopeningId === memo.idMemorandum ? 'animate-spin' : ''} />
                              {reopeningId === memo.idMemorandum ? 'Reaperturando...' : 'Reaperturar'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredMemorandums.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-slate-400">
                    <ClipboardList className="mx-auto h-10 w-10 text-slate-300 mb-2.5" />
                    <p className="text-sm font-semibold text-slate-500">
                      {searchTerm || estadoFilter !== 'TODOS'
                        ? 'No se encontraron memorándums con los filtros aplicados.'
                        : 'No hay memorándums registrados.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL APERTURA PREMIUM */}
      {showApertura && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-200">
            <div className="bg-gradient-to-r from-[#102e28] via-[#235b4e] to-[#611232] p-6 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2.5">
                  <FileText className="text-[#bc955c]" />
                  Apertura de Memorándum
                </h2>
                <p className="text-xs text-white/80 mt-1">Registre el inicio del documento para seguimiento de candidatos y prospectos.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowApertura(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateApertura} className="p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">No. Memorándum</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. SEyT/SNECH/AC/001/2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors text-sm"
                    value={aperturaForm.NumeroMemorandumApertura}
                    onChange={(e) => setAperturaForm({ ...aperturaForm, NumeroMemorandumApertura: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Fecha Emisión</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors text-sm"
                    value={aperturaForm.FechaApertura}
                    onChange={(e) => setAperturaForm({ ...aperturaForm, FechaApertura: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Funcionario Emisor</label>
                  <select
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors bg-white text-sm"
                    onChange={handleFuncionarioAperturaChange}
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Seleccione un funcionario del catálogo...
                    </option>
                    {funcionarios.map((f) => (
                      <option key={f.idFuncionario} value={f.idFuncionario}>
                        {f.nombreCompleto}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Briefcase size={12} /> Puesto
                  </label>
                  <input
                    type="text"
                    readOnly
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed text-sm"
                    value={aperturaForm.EmisorAperturaPuesto}
                    placeholder="Autocompletado"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Building2 size={12} /> Área
                  </label>
                  <input
                    type="text"
                    readOnly
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed text-sm"
                    value={aperturaForm.EmisorAperturaArea}
                    placeholder="Autocompletado"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Asunto / Descripción</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Breve descripción del motivo de atención..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors resize-none text-sm"
                    value={aperturaForm.DescripcionBreve}
                    onChange={(e) => setAperturaForm({ ...aperturaForm, DescripcionBreve: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApertura(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold text-sm transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#235b4e] hover:bg-[#194239] text-white rounded-xl shadow-md font-bold text-sm transition-all cursor-pointer"
                >
                  Generar Apertura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CIERRE PREMIUM */}
      {showCierre && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[95vh] border border-slate-200">
            <div className="bg-gradient-to-r from-[#102e28] to-[#235b4e] p-6 text-white shrink-0 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Check />
                  Cierre de Memorándum
                </h2>
                <p className="text-xs text-emerald-100 mt-1">Complete el cuerpo del documento para la generación final del expediente PDF.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCierre(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8 flex-1">
              <form id="cierreForm" onSubmit={handleCloseMemo} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">No. Memorándum Cierre</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. SEyT/SNECH/AC/001-C/2026"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors text-sm"
                      value={cierreForm.NumeroMemorandumCierre}
                      onChange={(e) => setCierreForm({ ...cierreForm, NumeroMemorandumCierre: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Fecha de Cierre</label>
                    <input
                      type="date"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors text-sm"
                      value={cierreForm.FechaEmisionCierre}
                      onChange={(e) => setCierreForm({ ...cierreForm, FechaEmisionCierre: e.target.value })}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Lugar de Emisión</label>
                    <input
                      type="text"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] outline-none transition-colors text-sm"
                      value={cierreForm.LugarEmision}
                      onChange={(e) => setCierreForm({ ...cierreForm, LugarEmision: e.target.value })}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      1. Funcionario que Emite (Firma)
                    </label>
                    <select
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#235b4e] outline-none transition-colors bg-white text-sm"
                      onChange={handleFuncionarioCierreChange}
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Seleccione el emisor...
                      </option>
                      {funcionarios.map((f) => (
                        <option key={f.idFuncionario} value={f.idFuncionario}>
                          {f.nombreCompleto} - {f.puesto}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5 p-4 rounded-xl bg-blue-50/40 border border-blue-100">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      2. Funcionario Destinatario
                    </label>
                    <select
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:border-blue-500 outline-none transition-colors bg-white text-sm"
                      onChange={(e) => setCierreForm({ ...cierreForm, IdDestinatario: parseInt(e.target.value) })}
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Seleccione a quién va dirigido...
                      </option>
                      {funcionarios.map((f) => (
                        <option key={f.idFuncionario} value={f.idFuncionario}>
                          {f.nombreCompleto} - {f.puesto}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between">
                      <span>Cuerpo / Dictamen Final</span>
                      <span className="text-slate-400 font-normal normal-case">Será impreso en el PDF</span>
                    </label>
                    <div className="bg-white rounded-xl border border-slate-300 focus-within:border-[#235b4e] transition-colors overflow-hidden">
                      <ReactQuill
                        theme="snow"
                        placeholder="Redacte el cuerpo del informe, conclusiones y acuerdos..."
                        value={cierreForm.CuerpoDocumento}
                        onChange={(val) => setCierreForm({ ...cierreForm, CuerpoDocumento: val })}
                        className="[&_.ql-container]:border-none [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-editor]:min-h-[160px] [&_.ql-editor]:text-slate-700"
                      />
                    </div>
                  </div>
                </div>
              </form>
            </div>

            <div className="p-5 border-t border-slate-200 flex justify-end gap-3 shrink-0 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowCierre(false)}
                className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-200 font-semibold text-sm transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                form="cierreForm"
                type="submit"
                className="px-6 py-2.5 bg-[#235b4e] hover:bg-[#194239] text-white rounded-xl shadow-md font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <Check size={17} strokeWidth={2.5} />
                Guardar Cierre y Generar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VINCULAR PERSONA */}
      {showVincular && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[95vh] border border-slate-200">
            <div className="bg-gradient-to-r from-[#bc955c] to-[#9b7438] p-6 text-white shrink-0 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <LinkIcon />
                  Vincular Candidato / Prospecto
                </h2>
                <p className="text-xs text-amber-50 mt-1">Añade personas al Memorándum para su seguimiento institucional.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowVincular(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8 flex-1">
              <form id="vincularForm" onSubmit={handleVincularElemento} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tipo de Elemento</label>
                  <select
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#bc955c] outline-none transition-colors bg-white text-sm"
                    value={vincularForm.TipoElemento}
                    onChange={(e) => setVincularForm({ ...vincularForm, TipoElemento: e.target.value, IdPersona: 0 })}
                  >
                    <option value="Candidato (SNE)">Candidato (Buscador SNE)</option>
                    <option value="Prospecto (Call Center)">Prospecto (Call Center)</option>
                  </select>
                </div>

                {vincularForm.TipoElemento === 'Candidato (SNE)' ? (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Buscar Candidato</label>
                    <BuscadorSearchSelector
                      onSelect={(buscador) => setVincularForm({ ...vincularForm, IdPersona: buscador.id || buscador.cveSolicitante })}
                      showRecent={true}
                      placeholder="Buscar por Nombre, CURP o Folio..."
                    />
                    {vincularForm.IdPersona > 0 && (
                      <p className="text-emerald-600 text-xs font-semibold mt-2 flex items-center gap-1">
                        <Check size={15} /> Candidato seleccionado (ID: {vincularForm.IdPersona})
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Buscar Prospecto</label>
                    <ProspectoSearchSelector
                      onSelect={(prospecto) => setVincularForm({ ...vincularForm, IdPersona: prospecto.idProspecto || prospecto.IdProspecto })}
                      placeholder="Buscar prospecto por Nombre, Apellidos o ID..."
                    />
                    {vincularForm.IdPersona > 0 && (
                      <p className="text-[#bc955c] text-xs font-semibold mt-2 flex items-center gap-1">
                        <Check size={15} /> Prospecto seleccionado (ID: {vincularForm.IdPersona})
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Historial / Motivo de Seguimiento
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Escriba brevemente por qué se está vinculando a esta persona al memorándum..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#bc955c] outline-none transition-colors resize-none leading-relaxed text-slate-700 text-sm"
                    value={vincularForm.HistorialSeguimiento}
                    onChange={(e) => setVincularForm({ ...vincularForm, HistorialSeguimiento: e.target.value })}
                  />
                </div>
              </form>
            </div>

            <div className="p-5 border-t border-slate-200 flex justify-end gap-3 shrink-0 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowVincular(false)}
                className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-200 font-semibold text-sm transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                form="vincularForm"
                type="submit"
                className="px-6 py-2.5 bg-[#bc955c] hover:bg-[#a37e47] text-white rounded-xl shadow-md font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <LinkIcon size={16} strokeWidth={2.5} />
                Vincular al Memorándum
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLES DEL MEMORANDUM */}
      {showDetalle && detalleData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[95vh] border border-slate-200">
            <div className="bg-gradient-to-r from-[#102e28] via-[#235b4e] to-[#611232] p-6 text-white shrink-0 flex justify-between items-center border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <FileText className="text-[#bc955c]" />
                  Detalle del Memorándum
                </h2>
                <p className="text-xs text-white/80 mt-1">Expediente completo y trazabilidad de personas vinculadas.</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-3.5 py-1 rounded-full text-[11px] font-extrabold tracking-widest uppercase ${
                    detalleData.estado === 'Cerrado' ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-300/30' : 'bg-[#bc955c] text-white'
                  }`}
                >
                  {detalleData.estado}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDetalle(false)}
                  className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8 flex-1 space-y-6">
              {/* Sección Apertura */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#bc955c]" />
                <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Info className="text-[#bc955c] w-5 h-5" /> Información de Apertura
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">No. Memorándum</p>
                    <p className="font-bold text-slate-800 font-mono">{detalleData.numeroMemorandumApertura}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Fecha de Emisión</p>
                    <p className="font-semibold text-slate-800">{new Date(detalleData.fechaApertura).toLocaleDateString('es-MX')}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Funcionario Emisor</p>
                    <p className="font-semibold text-slate-800">{detalleData.emisorAperturaNombre}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {detalleData.emisorAperturaPuesto} — {detalleData.emisorAperturaArea}
                    </p>
                  </div>
                  <div className="sm:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Asunto / Descripción</p>
                    <p className="text-slate-700 leading-relaxed text-sm whitespace-pre-wrap">{detalleData.descripcionBreve}</p>
                  </div>
                </div>
              </div>

              {/* Sección Vinculados */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500" />
                <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Users className="text-blue-600 w-5 h-5" /> Personas Vinculadas ({detalleData.elementos?.length || 0})
                </h3>
                {detalleData.elementos && detalleData.elementos.length > 0 ? (
                  <div className="grid gap-4">
                    {detalleData.elementos.map((el: any) => (
                      <div key={el.idMemorandumElemento} className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 flex items-start gap-4">
                        <div className="p-2.5 bg-white rounded-xl shadow-2xs border border-slate-100 shrink-0">
                          <User className="text-blue-600 w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                            <div>
                              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded uppercase tracking-wider">
                                {el.tipoElemento}
                              </span>
                              <p className="font-bold text-slate-800 mt-1.5 text-sm">
                                {el.nombrePersona || `Persona ID: ${el.idPersona}`}
                              </p>
                              {el.nombrePersona && (
                                <p className="text-[11px] text-slate-500 font-medium">ID Registro: {el.idPersona}</p>
                              )}
                            </div>
                            <div className="flex flex-col sm:items-end gap-2">
                              <div className="flex items-center gap-1 text-xs text-slate-400 font-medium">
                                <Clock className="w-3 h-3" />
                                {new Date(el.fechaVinculacion).toLocaleDateString('es-MX')}
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormatoModalData({
                                      cveAtencion: el.idMemorandumElemento || 'MEMO-' + (detalleData.numeroMemorandumApertura || '001'),
                                      fecha: el.fechaVinculacion || detalleData.fechaApertura,
                                      hora: new Date(el.fechaVinculacion || Date.now()).toLocaleTimeString('es-MX', {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      }),
                                      observacion:
                                        el.historialSeguimiento ||
                                        detalleData.descripcionBreve ||
                                        'Atención y vinculación ciudadana registrada en el memorándum institucional.',
                                      consejero: detalleData.emisorAperturaNombre || userInfo?.nombre || 'Personal del SNE Chiapas',
                                      consejeroCargo: detalleData.emisorAperturaPuesto || 'Atención Ciudadana y Vinculación',
                                      buscadorNombre: el.nombrePersona || `Persona ID: ${el.idPersona}`,
                                      folio: `MEMO-${detalleData.numeroMemorandumApertura}`,
                                      tipoCita: 'Atención Ciudadana / Memorándum Institucional',
                                      unidadOperativa: 'Servicio Nacional de Empleo Chiapas'
                                    });
                                    setShowFormatoModal(true);
                                  }}
                                  className="text-[10px] font-bold uppercase tracking-wider border border-[#ddc9a3] text-slate-700 bg-[#ddc9a3]/25 hover:bg-[#ddc9a3] px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Ver / Imprimir Formato de Atención"
                                >
                                  <Printer size={12} />
                                  <span>Formato Atención</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (expandedElement?.idElemento === el.idMemorandumElemento) {
                                      setExpandedElement(null);
                                    } else {
                                      setExpandedElement({
                                        idElemento: el.idMemorandumElemento,
                                        idPersona: el.idPersona,
                                        nombre: el.nombrePersona || '',
                                        tipo: el.tipoElemento
                                      });
                                    }
                                  }}
                                  className={`text-[10px] font-bold uppercase tracking-wider border px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                                    expandedElement?.idElemento === el.idMemorandumElemento
                                      ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                                      : 'bg-white border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50'
                                  }`}
                                >
                                  <Eye size={12} />
                                  {expandedElement?.idElemento === el.idMemorandumElemento ? 'Ocultar Expediente' : 'Ver Expediente'}
                                </button>
                              </div>
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm text-slate-600 bg-white p-3 rounded-lg border border-slate-200/70 mt-2 whitespace-pre-wrap leading-relaxed">
                            {el.historialSeguimiento || 'Sin motivo especificado'}
                          </p>

                          {expandedElement?.idElemento === el.idMemorandumElemento && token && (
                            <div className="mt-4 pt-4 border-t border-slate-200 animate-fade-in">
                              {expandedElement.tipo.toLowerCase().includes('candidato') ? (
                                <ExpedienteBuscadorModal
                                  token={token}
                                  buscadorId={expandedElement.idPersona}
                                  buscadorNombre={expandedElement.nombre}
                                  onClose={() => setExpandedElement(null)}
                                  inline={true}
                                />
                              ) : (
                                <HistorialInteraccionesModal
                                  onClose={() => setExpandedElement(null)}
                                  idProspecto={expandedElement.idPersona}
                                  nombreProspecto={expandedElement.nombre}
                                  token={token}
                                  inline={true}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-xs sm:text-sm font-medium">No hay personas vinculadas a este memorándum.</p>
                  </div>
                )}
              </div>

              {/* Sección Cierre */}
              {detalleData.estado === 'Cerrado' && (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-[#235b4e]" />
                  <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <FileCheck className="text-[#235b4e] w-5 h-5" /> Información de Cierre
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">No. Memorándum</p>
                      <p className="font-bold text-slate-800 font-mono">{detalleData.numeroMemorandumCierre}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Fecha de Emisión</p>
                      <p className="font-semibold text-slate-800">
                        {detalleData.fechaEmisionCierre ? new Date(detalleData.fechaEmisionCierre).toLocaleDateString('es-MX') : 'N/A'}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Funcionario Emisor</p>
                      <p className="font-semibold text-slate-800">{detalleData.emisorCierreNombre}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {detalleData.emisorCierrePuesto} — {detalleData.emisorCierreArea}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Funcionario Destinatario</p>
                      <p className="font-semibold text-slate-800">{detalleData.destinatarioNombre}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{detalleData.destinatarioPuesto}</p>
                    </div>
                    <div className="sm:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cuerpo del Documento</p>
                      <div
                        className="text-slate-700 text-sm leading-relaxed ql-editor px-0 py-2 bg-transparent"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(detalleData.cuerpoDocumento) }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-slate-200 bg-white flex flex-wrap justify-between items-center gap-3 shrink-0">
              <div className="flex items-center gap-2">
                {detalleData.estado === 'Cerrado' && (
                  <>
                    <button
                      type="button"
                      onClick={() => downloadPdf(detalleData.idMemorandum)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Download size={14} /> Descargar PDF
                    </button>
                    <button
                      type="button"
                      disabled={reopeningId === detalleData.idMemorandum}
                      onClick={() => handleReaperturarMemo(detalleData.idMemorandum, detalleData.numeroMemorandumApertura)}
                      className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw size={14} className={reopeningId === detalleData.idMemorandum ? 'animate-spin' : ''} />
                      Reaperturar Memorándum
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowDetalle(false)}
                className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer"
              >
                Cerrar Detalles
              </button>
            </div>
          </div>
        </div>
      )}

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
};
