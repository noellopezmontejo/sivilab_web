import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldCheck, 
  Building2, 
  Briefcase, 
  Users, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Award, 
  RefreshCw, 
  AlertTriangle, 
  Edit3, 
  Eye, 
  Sparkles, 
  Check, 
  X, 
  Sliders, 
  ExternalLink,
  Target,
  FileText,
  BadgeCheck
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { EmpresaModal } from '../components/EmpresaModal';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { parseVacancyToForm } from '../utils/vacancyUtils';

export default function ValidacionView() {
  const { 
    token, 
    userInfo, 
    setNewVacancyForm, 
    setEditingVacancyId, 
    setShowNewVacancyModal,
    showNewVacancyModal 
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<'empresas' | 'vacantes' | 'candidatos'>('empresas');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>({
    empresas: [],
    vacantes: [],
    candidatos: [],
    metricas: {
      totalEmpresas: 0,
      empresasVerificadas: 0,
      empresasPendientes: 0,
      porcentajeEmpresasVerificadas: 0,
      totalVacantes: 0,
      vacantesVerificadas: 0,
      vacantesSoloColocacion: 0,
      vacantesVigentes: 0,
      vacantesPendientes: 0,
      porcentajeVacantesVerificadas: 0,
      totalCandidatos: 0,
      candidatosVerificados: 0,
      candidatosPendientes: 0,
      porcentajeCandidatosVerificados: 0
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [filtroVerificacion, setFiltroVerificacion] = useState<'TODOS' | 'VERIFICADOS' | 'PENDIENTES'>('TODOS');
  
  // Modales
  const [showEmpresaModal, setShowEmpresaModal] = useState(false);
  const [selectedEmpresaToEdit, setSelectedEmpresaToEdit] = useState<any | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const fetchResumen = async () => {
    setLoading(true);
    try {
      const res = await api.getValidacionResumen(token);
      if (res) {
        setData(res);
      }
    } catch (err) {
      console.error('Error al cargar resumen de validación:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchResumen();
    }
  }, [token]);

  const showToast = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  // Toggle verificación Empresa
  const handleToggleVerificarEmpresa = async (empresa: any) => {
    const nextStatus = !empresa.publicarBUE;
    setProcessingId(empresa.id);
    try {
      await api.verificarEmpresa(token, empresa.id, nextStatus);
      showToast(nextStatus ? `Empresa "${empresa.nombre}" verificada con éxito para BUET.` : `Verificación de "${empresa.nombre}" revocada.`);
      // Actualizar localmente de forma reactiva
      setData((prev: any) => ({
        ...prev,
        empresas: prev.empresas.map((e: any) => e.id === empresa.id ? { ...e, publicarBUE: nextStatus } : e),
        metricas: {
          ...prev.metricas,
          empresasVerificadas: prev.metricas.empresasVerificadas + (nextStatus ? 1 : -1),
          empresasPendientes: prev.metricas.empresasPendientes + (nextStatus ? -1 : 1)
        }
      }));
    } catch (err: any) {
      alert(err.message || 'Error al actualizar verificación de la empresa.');
    } finally {
      setProcessingId(null);
    }
  };

  // Cambiar estatus de oferta
  const handleUpdateOfertaStatus = async (vacante: any, newStatus: number) => {
    setProcessingId(vacante.id);
    try {
      const willPublish = newStatus === 8 ? true : undefined;
      await api.updateOfertaEstatus(token, vacante.id, newStatus, willPublish);
      const label = newStatus === 8 ? 'VERIFICADA con Sello Oficial' : newStatus === 7 ? 'SOLO PARA COLOCACIÓN' : 'VIGENTE';
      showToast(`Oferta "${vacante.puestoOfrecido}" actualizada a: ${label}`);
      
      setData((prev: any) => ({
        ...prev,
        vacantes: prev.vacantes.map((v: any) => v.id === vacante.id ? { 
          ...v, 
          estatus: newStatus, 
          publicarBUE: newStatus === 8 ? true : v.publicarBUE 
        } : v)
      }));
      // Refrescar métricas
      fetchResumen();
    } catch (err: any) {
      alert(err.message || 'Error al actualizar estatus de la oferta.');
    } finally {
      setProcessingId(null);
    }
  };

  // Toggle verificación Candidato
  const handleToggleVerificarCandidato = async (candidato: any) => {
    const nextStatus = !candidato.publicarBUE;
    setProcessingId(candidato.id);
    try {
      await api.verificarCandidato(token, candidato.id, nextStatus);
      showToast(nextStatus ? `Candidato "${candidato.nombreCompleto}" validado para BUET.` : `Validación de candidato revocada.`);
      
      setData((prev: any) => ({
        ...prev,
        candidatos: prev.candidatos.map((c: any) => c.id === candidato.id ? { ...c, publicarBUE: nextStatus } : c),
        metricas: {
          ...prev.metricas,
          candidatosVerificados: prev.metricas.candidatosVerificados + (nextStatus ? 1 : -1),
          candidatosPendientes: prev.metricas.candidatosPendientes + (nextStatus ? -1 : 1)
        }
      }));
    } catch (err: any) {
      alert(err.message || 'Error al actualizar verificación del candidato.');
    } finally {
      setProcessingId(null);
    }
  };

  // Filtros de listas
  const filteredEmpresas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (data.empresas || []).filter((e: any) => {
      const matchesSearch = !q || (e.nombre && e.nombre.toLowerCase().includes(q)) || (e.rfc && e.rfc.toLowerCase().includes(q));
      const matchesFilter = filtroVerificacion === 'TODOS' 
        ? true 
        : filtroVerificacion === 'VERIFICADOS' 
          ? Boolean(e.publicarBUE) 
          : !e.publicarBUE;
      return matchesSearch && matchesFilter;
    });
  }, [data.empresas, searchQuery, filtroVerificacion]);

  const filteredVacantes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (data.vacantes || []).filter((v: any) => {
      const matchesSearch = !q || 
        (v.puestoOfrecido && v.puestoOfrecido.toLowerCase().includes(q)) || 
        (v.noVacante && v.noVacante.toLowerCase().includes(q)) ||
        (v.empresaNombre && v.empresaNombre.toLowerCase().includes(q));
      const isVerificada = v.estatus === 8 || Boolean(v.publicarBUE);
      const matchesFilter = filtroVerificacion === 'TODOS' 
        ? true 
        : filtroVerificacion === 'VERIFICADOS' 
          ? isVerificada 
          : !isVerificada;
      return matchesSearch && matchesFilter;
    });
  }, [data.vacantes, searchQuery, filtroVerificacion]);

  const filteredCandidatos = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (data.candidatos || []).filter((c: any) => {
      const matchesSearch = !q || 
        (c.nombreCompleto && c.nombreCompleto.toLowerCase().includes(q)) || 
        (c.curp && c.curp.toLowerCase().includes(q));
      const matchesFilter = filtroVerificacion === 'TODOS' 
        ? true 
        : filtroVerificacion === 'VERIFICADOS' 
          ? Boolean(c.publicarBUE) 
          : !c.publicarBUE;
      return matchesSearch && matchesFilter;
    });
  }, [data.candidatos, searchQuery, filtroVerificacion]);

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 text-left font-sans">
      {/* 1. Header Institucional */}
      <div className="bg-gradient-to-r from-[#13322e] via-[#1e4a43] to-[#285c54] rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-[#bc955c]/30">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-white/10 to-transparent pointer-events-none" />
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#bc955c] text-slate-950 flex items-center gap-1 shadow-sm">
                <Award className="w-3.5 h-3.5" />
                Certificación Institucional
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/15 text-slate-100 border border-white/20">
                SIVILAB / BUET 2026
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-[#f5d085]" />
              Módulo de Validación Institucional
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Auditoría y certificación de certeza laboral. Para que las empresas, sus ofertas de empleo y los candidatos puedan sincronizarse con la <strong>Bolsa Única de Empleo (BUET)</strong>, deben contar con su sello oficial de verificación.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchResumen}
              disabled={loading}
              className="bg-white/15 hover:bg-white/25 text-white border border-white/30 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar Auditoría</span>
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {actionSuccessMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* 2. Tarjetas Métricas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Empresas */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#13322e]" />
              Empresas Verificadas
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {data.metricas.porcentajeEmpresasVerificadas}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-slate-900">{data.metricas.empresasVerificadas}</p>
            <p className="text-xs text-slate-500 font-medium">de {data.metricas.totalEmpresas} registradas</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-[#13322e] h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.porcentajeEmpresasVerificadas}%` }} 
            />
          </div>
          <p className="text-[10px] text-amber-700 font-semibold flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            {data.metricas.empresasPendientes} empresas pendientes de sello BUET
          </p>
        </div>

        {/* Ofertas Verificadas */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              Ofertas con Sello Oficial
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
              {data.metricas.porcentajeVacantesVerificadas}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-slate-900">{data.metricas.vacantesVerificadas}</p>
            <p className="text-xs text-slate-500 font-medium">de {data.metricas.totalVacantes} ofertas</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-amber-500 h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.porcentajeVacantesVerificadas}%` }} 
            />
          </div>
          <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-600" />
            Estatus 8: Verificadas y listas para BUET
          </p>
        </div>

        {/* Solo para Colocación */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              Solo Colocación SNE
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
              Estatus 7
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-indigo-900">{data.metricas.vacantesSoloColocacion}</p>
            <p className="text-xs text-slate-500 font-medium">ofertas internas</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-600 h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.totalVacantes > 0 ? (data.metricas.vacantesSoloColocacion * 100 / data.metricas.totalVacantes) : 0}%` }} 
            />
          </div>
          <p className="text-[10px] text-indigo-700 font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-indigo-600" />
            Vinculación exclusiva por consejero
          </p>
        </div>

        {/* Candidatos */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
              Candidatos BUET
            </span>
            <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {data.metricas.porcentajeCandidatosVerificados}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-black text-slate-900">{data.metricas.candidatosVerificados}</p>
            <p className="text-xs text-slate-500 font-medium">de {data.metricas.totalCandidatos} buscadores</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-600 h-full transition-all duration-500 rounded-full" 
              style={{ width: `${data.metricas.porcentajeCandidatosVerificados}%` }} 
            />
          </div>
          <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#bc955c]" />
            CURP validada y perfil completo
          </p>
        </div>
      </div>

      {/* 3. Controles y Pestañas de Navegación */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
          {/* Pestañas Principales */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('empresas')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeTab === 'empresas'
                  ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white shadow-sm font-black'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-[#f5d085]" />
              <span>1. Empresas ({filteredEmpresas.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('vacantes')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeTab === 'vacantes'
                  ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white shadow-sm font-black'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Briefcase className="w-4 h-4 text-[#f5d085]" />
              <span>2. Ofertas de Empleo ({filteredVacantes.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('candidatos')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeTab === 'candidatos'
                  ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white shadow-sm font-black'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 text-[#f5d085]" />
              <span>3. Candidatos ({filteredCandidatos.length})</span>
            </button>
          </div>

          {activeTab === 'empresas' && (
            <button
              type="button"
              onClick={() => {
                setSelectedEmpresaToEdit(null);
                setShowEmpresaModal(true);
              }}
              className="bg-[#13322e] hover:bg-[#1e4a43] text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ml-auto"
            >
              <span>+ Registrar Empresa</span>
            </button>
          )}
        </div>

        {/* Barra de Filtros y Búsqueda */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              placeholder={`Buscar en ${activeTab}...`}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-[#13322e] focus:ring-1 focus:ring-[#13322e]/20 text-slate-800 font-medium"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Sliders className="w-3 h-3" />
              Filtrar:
            </span>
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setFiltroVerificacion('TODOS')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                  filtroVerificacion === 'TODOS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setFiltroVerificacion('VERIFICADOS')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                  filtroVerificacion === 'VERIFICADOS' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Verificados
              </button>
              <button
                type="button"
                onClick={() => setFiltroVerificacion('PENDIENTES')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                  filtroVerificacion === 'PENDIENTES' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Pendientes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Tablas de Auditoría y Certificación */}

      {/* TABLA 1: EMPRESAS */}
      {activeTab === 'empresas' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4">ID</th>
                  <th className="p-4">Razón Social</th>
                  <th className="p-4">RFC</th>
                  <th className="p-4">Contacto</th>
                  <th className="p-4">Ubicación</th>
                  <th className="p-4">Ofertas</th>
                  <th className="p-4">Certificación BUET</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredEmpresas.length > 0 ? (
                  filteredEmpresas.map((e: any) => {
                    const isVerificada = Boolean(e.publicarBUE);
                    const isWorking = processingId === e.id;

                    return (
                      <tr key={e.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4 font-mono text-slate-400">#{e.id}</td>
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span>{e.nombre}</span>
                            {isVerificada && (
                              <Award className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" title="Empresa Verificada Institucionalmente" />
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-mono font-bold text-slate-700">{e.rfc || '—'}</td>
                        <td className="p-4">
                          <p className="text-slate-800">{e.email || 'Sin correo'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{e.telefono || 'Sin teléfono'}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-700">{e.direccion || 'Sin dirección'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">CP: {e.codigoPostal || '—'}</p>
                        </td>
                        <td className="p-4 font-mono">
                          <span className="font-bold text-slate-900">{e.totalVacantes}</span>
                          <span className="text-[10px] text-slate-400 block">({e.totalVacantesVerificadas} verificadas)</span>
                        </td>
                        <td className="p-4">
                          {isVerificada ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Verificada BUET
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              Pendiente
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleToggleVerificarEmpresa(e)}
                            disabled={isWorking}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs inline-flex items-center gap-1 ${
                              isVerificada
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            }`}
                          >
                            {isVerificada ? (
                              <>
                                <X className="w-3 h-3" />
                                <span>Revocar</span>
                              </>
                            ) : (
                              <>
                                <Award className="w-3 h-3 text-[#f5d085]" />
                                <span>Verificar BUET</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEmpresaToEdit(e);
                              setShowEmpresaModal(true);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 hover:border-[#13322e] hover:bg-slate-100 text-slate-600 hover:text-[#13322e] transition-colors cursor-pointer inline-flex items-center"
                            title="Modificar datos fiscales y de atención de la empresa"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                      No se encontraron empresas con los criterios seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TABLA 2: VACANTES */}
      {activeTab === 'vacantes' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4">Folio</th>
                  <th className="p-4">Puesto Ofrecido</th>
                  <th className="p-4">Empresa Oferente</th>
                  <th className="p-4">Salario</th>
                  <th className="p-4">Plazas</th>
                  <th className="p-4">Estatus Oferta</th>
                  <th className="p-4">Integridad BUET</th>
                  <th className="p-4 text-right">Acciones de Certificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredVacantes.length > 0 ? (
                  filteredVacantes.map((v: any) => {
                    const isVerificada = v.estatus === 8 || Boolean(v.publicarBUE);
                    const isSoloColocacion = v.estatus === 7;
                    const isWorking = processingId === v.id;

                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4 font-mono text-slate-400">{v.noVacante}</td>
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{v.puestoOfrecido}</span>
                            {isVerificada && (
                              <span 
                                className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider shadow-xs inline-flex items-center gap-1"
                                title="Oferta Verificada ante el SNE / BUET"
                              >
                                <Award className="w-3 h-3 text-amber-200 fill-amber-200" />
                                Sello Oficial
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-800">{v.empresaNombre || 'Empresa Confidencial'}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-slate-400 font-mono">RFC: {v.empresaRfc || '—'}</span>
                            {v.empresaVerificada ? (
                              <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-emerald-100 text-emerald-800 uppercase">
                                Empresa OK
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-amber-100 text-amber-800 uppercase" title="La empresa requiere validación">
                                Empresa Pendiente
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-mono font-bold text-[#9f2241]">
                          ${v.salario ? Number(v.salario).toLocaleString() : '0.00'}
                        </td>
                        <td className="p-4 font-mono">{v.noPlazas || 1}</td>
                        <td className="p-4 font-sans">
                          {v.estatus === 8 ? (
                            <span className="px-2.5 py-0.5 text-[9px] font-black bg-gradient-to-r from-amber-50 to-amber-100 text-amber-950 rounded-full border border-amber-300 uppercase tracking-wide inline-flex items-center gap-1 shadow-xs ring-1 ring-amber-400/40">
                              <Award className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                              <span>8 - Verificada</span>
                            </span>
                          ) : v.estatus === 7 ? (
                            <span className="px-2.5 py-0.5 text-[9px] font-black bg-indigo-100 text-indigo-800 rounded-full border border-indigo-300 uppercase tracking-wide inline-flex items-center gap-1 shadow-2xs">
                              <Users className="w-3 h-3 text-indigo-600" />
                              <span>7 - Solo Colocación</span>
                            </span>
                          ) : v.estatus === 1 ? (
                            <span className="px-2.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-700 rounded border border-emerald-300 uppercase">
                              1 - Vigente
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-600 rounded border border-slate-300 uppercase">
                              {v.estatus} - Otro
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {isVerificada ? (
                            <span className="text-[10px] font-extrabold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Publicable en BUET
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">
                              Requiere certificación
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right space-x-1.5">
                          {v.estatus !== 8 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOfertaStatus(v, 8)}
                              disabled={isWorking}
                              className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white transition-all cursor-pointer shadow-xs inline-flex items-center gap-1"
                              title="Asignar Estatus 8 y Sello Oficial Verificada"
                            >
                              <Award className="w-3 h-3 text-amber-100 fill-amber-100" />
                              <span>Verificar Sello</span>
                            </button>
                          )}

                          {v.estatus !== 7 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOfertaStatus(v, 7)}
                              disabled={isWorking}
                              className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-all cursor-pointer inline-flex items-center gap-1"
                              title="Marcar como Solo para Colocación interna"
                            >
                              <Users className="w-3 h-3 text-indigo-600" />
                              <span>Solo Colocación</span>
                            </button>
                          )}

                          {v.estatus === 8 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOfertaStatus(v, 1)}
                              disabled={isWorking}
                              className="px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                              title="Regresar a estatus 1 Vigente regular"
                            >
                              Revocar Sello
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const parsed = parseVacancyToForm(v);
                              setNewVacancyForm(parsed);
                              setEditingVacancyId(v.id || v.cveVacante);
                              setShowNewVacancyModal(true);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 hover:border-[#13322e] hover:bg-slate-100 text-slate-600 hover:text-[#13322e] transition-colors cursor-pointer inline-flex items-center"
                            title="Editar vacante completa"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                      No se encontraron vacantes con los criterios seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TABLA 3: CANDIDATOS */}
      {activeTab === 'candidatos' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4">Folio</th>
                  <th className="p-4">Nombre Completo</th>
                  <th className="p-4">CURP</th>
                  <th className="p-4">Contacto</th>
                  <th className="p-4">Fecha Alta</th>
                  <th className="p-4">Certificación BUET</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredCandidatos.length > 0 ? (
                  filteredCandidatos.map((c: any) => {
                    const isVerificado = Boolean(c.publicarBUE);
                    const isWorking = processingId === c.id;

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4 font-mono text-slate-400">#{c.id}</td>
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span>{c.nombreCompleto}</span>
                            {isVerificado && (
                              <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" title="Candidato Certificado BUET" />
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-mono font-bold text-slate-700">{c.curp || '—'}</td>
                        <td className="p-4">
                          <p className="text-slate-800">{c.email || 'Sin correo'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{c.telefono || 'Sin teléfono'}</p>
                        </td>
                        <td className="p-4 font-mono text-slate-500">
                          {c.fechaAlta ? new Date(c.fechaAlta).toLocaleDateString() : '—'}
                        </td>
                        <td className="p-4">
                          {isVerificado ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Verificado BUET
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 inline-flex items-center gap-1">
                              Pendiente
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleVerificarCandidato(c)}
                            disabled={isWorking}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs inline-flex items-center gap-1 ${
                              isVerificado
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            }`}
                          >
                            {isVerificado ? (
                              <>
                                <X className="w-3 h-3" />
                                <span>Revocar</span>
                              </>
                            ) : (
                              <>
                                <BadgeCheck className="w-3.5 h-3.5 text-[#f5d085]" />
                                <span>Certificar BUET</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 italic">
                      No se encontraron candidatos con los criterios seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Institucional para Crear o Modificar Empresa */}
      <EmpresaModal
        isOpen={showEmpresaModal}
        onClose={() => setShowEmpresaModal(false)}
        empresaToEdit={selectedEmpresaToEdit}
        onSuccess={() => {
          fetchResumen();
          showToast(selectedEmpresaToEdit ? 'Empresa actualizada exitosamente.' : 'Nueva empresa registrada exitosamente.');
        }}
      />

      {/* VacanteFormModal para editar ofertas completas */}
      {showNewVacancyModal && <VacanteFormModal />}
    </div>
  );
}
