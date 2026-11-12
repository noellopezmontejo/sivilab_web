import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import Swal from 'sweetalert2';
import { 
  Inbox, 
  Building2, 
  Briefcase, 
  Users, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Code, 
  Copy, 
  ShieldCheck, 
  Server, 
  Search,
  ExternalLink,
  Info,
  Key,
  Plus,
  Trash2,
  Check,
  Eye,
  EyeOff,
  Zap,
  Clock,
  Radio,
  Sliders,
  Settings,
  X
} from 'lucide-react';

interface SecurityTokenItem {
  id: string;
  nombre: string;
  token: string;
  prefijo: string;
  fechaCreacion: string;
  activo: boolean;
  creadoPor: string;
  ultimoUso?: string;
}

interface BuetAutoSyncStatus {
  autoSyncHabilitado: boolean;
  intervaloMinutos: number;
  ultimaEjecucion?: string;
  proximaEjecucion?: string;
  ultimoResultado: string;
  ultimaEjecucionExitosa: boolean;
  totalCiclosCompletados: number;
  estadoConexion: string;
}

interface BuetConfigInfo {
  baseUrl: string;
  hasServiceToken: boolean;
  activeTokenMasked: string;
  activeToken: string;
  syncEndpoint: string;
  source: string;
  tokens?: SecurityTokenItem[];
  autoSync?: BuetAutoSyncStatus;
}

interface ItemPendiente {
  id: number;
  idBue: number;
  referencia: string;
  jsonData: string;
  estatus: string;
}

export default function BuzonBuetView() {
  const { token } = useAppContext();
  const [activeTab, setActiveTab] = useState<'empresas' | 'vacantes' | 'solicitantes'>('empresas');

  const [empresas, setEmpresas] = useState<ItemPendiente[]>([]);
  const [vacantes, setVacantes] = useState<ItemPendiente[]>([]);
  const [solicitantes, setSolicitantes] = useState<ItemPendiente[]>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [config, setConfig] = useState<BuetConfigInfo | null>(null);

  // Modal para ver JSON Payload
  const [modalItem, setModalItem] = useState<ItemPendiente | null>(null);

  // Modal de Gestión de Tokens y Configuración
  const [showTokensModal, setShowTokensModal] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'generador' | 'tokens' | 'conexion'>('generador');
  
  // Estados del generador de token
  const [tokenNombre, setTokenNombre] = useState<string>('');
  const [generatedToken, setGeneratedToken] = useState<string>('');
  const [tokenSetAsActive, setTokenSetAsActive] = useState<boolean>(true);
  const [isSavingToken, setIsSavingToken] = useState<boolean>(false);
  const [visibleTokenIds, setVisibleTokenIds] = useState<Record<string, boolean>>({});

  // Estados de conectividad
  const [editBaseUrl, setEditBaseUrl] = useState<string>('');
  const [isSavingConfig, setIsSavingConfig] = useState<boolean>(false);

  useEffect(() => {
    loadConfig();
    loadData();
  }, [activeTab]);

  // Polling ligero para monitorear el sincronizador automático cada 10 segundos
  useEffect(() => {
    const timer = setInterval(() => {
      if (token) {
        api.getBuzonBuetConfig(token)
          .then(cfg => {
            setConfig(cfg);
          })
          .catch(() => {});
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [token]);

  const loadConfig = async () => {
    try {
      if (token) {
        const cfg = await api.getBuzonBuetConfig(token);
        setConfig(cfg);
        if (cfg?.baseUrl) setEditBaseUrl(cfg.baseUrl);
      }
    } catch (err) {
      console.warn("No se pudo obtener la configuración de BUET:", err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'empresas') {
        const data = await api.getBuzonEmpresas(token!);
        setEmpresas(data || []);
      } else if (activeTab === 'vacantes') {
        const data = await api.getBuzonVacantes(token!);
        setVacantes(data || []);
      } else if (activeTab === 'solicitantes') {
        const data = await api.getBuzonSolicitantes(token!);
        setSolicitantes(data || []);
      }
    } catch (err: any) {
      console.error("Error cargando buzón BUET:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error de carga',
        text: 'No se pudieron consultar los registros del Buzón BUET',
        confirmButtonColor: '#009887'
      });
    } finally {
      setLoading(false);
    }
  };

  // Generador de Token aleatorio en el cliente con respaldo criptográfico
  const handleGenerateRandomToken = () => {
    const array = new Uint8Array(32);
    window.crypto.getRandomValues(array);
    const hex = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    const newTok = `buet_sec_${hex}`;
    setGeneratedToken(newTok);
    if (!tokenNombre) {
      const fecha = new Date();
      setTokenNombre(`Token Microservicio BUET - ${fecha.toLocaleDateString('es-MX')}`);
    }
  };

  // Guardar token en la plataforma
  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!generatedToken.trim()) {
      Swal.fire('Atención', 'Por favor genere o ingrese un token de seguridad.', 'warning');
      return;
    }
    if (!tokenNombre.trim()) {
      Swal.fire('Atención', 'Por favor ingrese un nombre o descripción para el token.', 'warning');
      return;
    }

    setIsSavingToken(true);
    try {
      await api.guardarBuzonBuetToken(token!, {
        nombre: tokenNombre.trim(),
        token: generatedToken.trim(),
        activo: true,
        establecerComoActivo: tokenSetAsActive
      });

      await Swal.fire({
        icon: 'success',
        title: '¡Token Guardado!',
        text: 'El token de seguridad ha sido registrado y persistido en la plataforma.',
        confirmButtonColor: '#009887'
      });

      setGeneratedToken('');
      setTokenNombre('');
      await loadConfig();
      setModalTab('tokens');
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar token',
        text: err?.message || 'No fue posible registrar el token en la plataforma.',
        confirmButtonColor: '#009887'
      });
    } finally {
      setIsSavingToken(false);
    }
  };

  // Activar token como principal
  const handleActivarToken = async (id: string, nombre: string) => {
    const res = await Swal.fire({
      title: '¿Activar Token?',
      text: `¿Desea establecer "${nombre}" como el token activo para la comunicación con el microservicio BUET?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, Activar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#009887'
    });

    if (res.isConfirmed) {
      try {
        await api.activarBuzonBuetToken(token!, id);
        Swal.fire('Activado', 'El token ha sido establecido como principal.', 'success');
        await loadConfig();
      } catch (err: any) {
        Swal.fire('Error', err?.message || 'No se pudo activar el token.', 'error');
      }
    }
  };

  // Eliminar token
  const handleEliminarToken = async (id: string, nombre: string) => {
    const res = await Swal.fire({
      title: '¿Eliminar Token?',
      text: `Se eliminará el token "${nombre}". Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#e11d48'
    });

    if (res.isConfirmed) {
      try {
        await api.eliminarBuzonBuetToken(token!, id);
        Swal.fire('Eliminado', 'El token ha sido removido.', 'success');
        await loadConfig();
      } catch (err: any) {
        Swal.fire('Error', err?.message || 'No se pudo eliminar el token.', 'error');
      }
    }
  };

  // Guardar configuración de URL Base
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBaseUrl.trim()) {
      Swal.fire('Atención', 'Ingrese una URL válida para el servicio.', 'warning');
      return;
    }

    setIsSavingConfig(true);
    try {
      await api.updateBuzonBuetConfig(token!, {
        baseUrl: editBaseUrl.trim()
      });
      Swal.fire({
        icon: 'success',
        title: 'Configuración Actualizada',
        text: 'La URL Base del Microservicio BUET ha sido guardada.',
        confirmButtonColor: '#009887'
      });
      await loadConfig();
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo guardar la configuración.', 'error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Toggle Sincronizador Automático
  const handleToggleAutoSync = async () => {
    if (!config?.autoSync) return;
    const nuevoEstado = !config.autoSync.autoSyncHabilitado;
    try {
      await api.configurarBuzonBuetAutoSync(token!, {
        habilitado: nuevoEstado,
        intervaloMinutos: config.autoSync.intervaloMinutos || 3
      });
      await loadConfig();
      Swal.fire({
        icon: nuevoEstado ? 'success' : 'info',
        title: nuevoEstado ? 'Sincronizador Automático Activado' : 'Sincronizador Automático Pausado',
        text: nuevoEstado 
          ? `El sistema se comunicará periódicamente cada ${config.autoSync.intervaloMinutos} minutos con el Microservicio BUET.`
          : 'El proceso en segundo plano ha sido pausado.',
        timer: 2000,
        showConfirmButton: false
      });
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo modificar el sincronizador automático.', 'error');
    }
  };

  // Cambiar intervalo del sincronizador
  const handleChangeInterval = async (minutos: number) => {
    if (!config?.autoSync) return;
    try {
      await api.configurarBuzonBuetAutoSync(token!, {
        habilitado: config.autoSync.autoSyncHabilitado,
        intervaloMinutos: minutos
      });
      await loadConfig();
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo actualizar el intervalo.', 'error');
    }
  };

  // Sincronización Manual PULL & PUSH bajo demanda
  const handleSincronizarMicroservicio = async () => {
    setSyncing(true);
    try {
      const res = await api.sincronizarBuzonBuet(token!);
      if (res.exitoso) {
        Swal.fire({
          icon: 'success',
          title: 'Sincronización Completada',
          html: `
            <div class="text-left text-sm space-y-2">
              <p class="font-semibold text-slate-800">${res.mensaje}</p>
              <div class="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                <p>• <strong>Empresas procesadas:</strong> ${res.empresasProcesadas}</p>
                <p>• <strong>Vacantes procesadas:</strong> ${res.vacantesProcesadas}</p>
                <p>• <strong>Solicitantes procesados:</strong> ${res.solicitantesProcesados}</p>
              </div>
            </div>
          `,
          confirmButtonColor: '#009887'
        });
        await loadData();
        await loadConfig();
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Aviso del Microservicio',
          text: res.mensaje,
          confirmButtonColor: '#009887'
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error de Comunicación',
        text: err?.message || 'No fue posible completar la comunicación con el microservicio BUET.',
        confirmButtonColor: '#009887'
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyText = (txt: string, label: string = 'Texto') => {
    navigator.clipboard.writeText(txt);
    Swal.fire({
      icon: 'success',
      title: '¡Copiado!',
      text: `${label} copiado al portapapeles.`,
      timer: 1500,
      showConfirmButton: false
    });
  };

  const currentList = useMemo(() => {
    let list: ItemPendiente[] = [];
    if (activeTab === 'empresas') list = empresas;
    if (activeTab === 'vacantes') list = vacantes;
    if (activeTab === 'solicitantes') list = solicitantes;

    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter(item => 
      item.idBue.toString().includes(term) ||
      item.referencia.toLowerCase().includes(term) ||
      item.jsonData.toLowerCase().includes(term)
    );
  }, [activeTab, empresas, vacantes, solicitantes, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">

        {/* ── 1. ENCABEZADO PRINCIPAL CON ACCIÓN DE TOKENS Y ESTADO ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#009887] to-teal-500 flex items-center justify-center text-white shadow-md shadow-[#009887]/20 shrink-0">
                <Inbox className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-800">Buzón BUET</h1>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-teal-100 text-[#006f62] border border-teal-200">
                    Bolsa Única de Empleo del Trabajo
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                    <Radio className="w-3 h-3 text-amber-600 animate-pulse" />
                    Microservicio Conectado
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">
                  Recepción automática, validación e integración continua de entidades con el Microservicio BUET.
                </p>
              </div>
            </div>

            {/* Botones de Acción */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Botón Gestor de Tokens */}
              <button
                type="button"
                onClick={() => {
                  setShowTokensModal(true);
                  if (!generatedToken) handleGenerateRandomToken();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 shadow-xs cursor-pointer transition-all active:scale-[0.98]"
                title="Generar y administrar tokens de seguridad de servicio"
              >
                <Key className="w-4 h-4 text-amber-600" />
                <span>Tokens de Seguridad</span>
                {config?.tokens && (
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-800 text-[11px] font-mono font-black">
                    {config.tokens.length}
                  </span>
                )}
              </button>

              {/* Botón Sincronizar Manual */}
              <button
                type="button"
                onClick={handleSincronizarMicroservicio}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-gradient-to-r from-[#009887] to-teal-600 hover:from-[#008374] hover:to-teal-700 shadow-md shadow-[#009887]/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                title="Ejecutar ciclo completo de Pull & Push bajo demanda"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Sincronizando...' : 'Sincronizar Ahora'}</span>
              </button>
            </div>
          </div>

          {/* ── 2. MONITOR DEL SINCRONIZADOR AUTOMÁTICO EN SEGUNDO PLANO ── */}
          <div className="mt-5 p-4 rounded-xl bg-gradient-to-r from-slate-50 via-teal-50/20 to-slate-50 border border-slate-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              
              {/* Estado del Motor */}
              <div className="flex items-start sm:items-center gap-3">
                <div className={`p-2 rounded-lg shrink-0 ${config?.autoSync?.autoSyncHabilitado ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                  <Zap className={`w-5 h-5 ${config?.autoSync?.autoSyncHabilitado ? 'animate-pulse' : ''}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Sincronización Automática:
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-black ${
                      config?.autoSync?.autoSyncHabilitado 
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' 
                        : 'bg-slate-200 text-slate-700'
                    }`}>
                      {config?.autoSync?.autoSyncHabilitado ? 'ACTIVO (Sin autogestión)' : 'PAUSADO'}
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleAutoSync}
                      className="text-[11px] underline font-bold text-slate-600 hover:text-slate-900 cursor-pointer ml-1"
                    >
                      {config?.autoSync?.autoSyncHabilitado ? 'Pausar' : 'Activar'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {config?.autoSync?.ultimoResultado || 'Descarga y envío continuo de datos vía Stored Procedures.'}
                  </p>
                </div>
              </div>

              {/* Tiempos e Intervalo */}
              <div className="flex flex-wrap items-center gap-3 text-xs border-t md:border-t-0 pt-2 md:pt-0">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500">Intervalo:</span>
                  <select
                    value={config?.autoSync?.intervaloMinutos || 3}
                    onChange={(e) => handleChangeInterval(Number(e.target.value))}
                    className="font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option value={1}>1 min</option>
                    <option value={3}>3 min (Recomendado)</option>
                    <option value={5}>5 min</option>
                    <option value={10}>10 min</option>
                    <option value={15}>15 min</option>
                  </select>
                </div>

                <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 font-mono text-[11px]">
                  Ciclos: <span className="font-bold text-slate-900">{config?.autoSync?.totalCiclosCompletados ?? 0}</span>
                </div>
              </div>

            </div>
          </div>

          {/* Tarjeta de Información de Conectividad Servicio a Servicio */}
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
              <Server className="w-4 h-4 text-slate-500 shrink-0" />
              <div className="truncate">
                <span className="font-semibold text-slate-500 block">SIVILAB / BUET API Base URL:</span>
                <span className="font-mono text-slate-800 truncate block" title={config?.baseUrl || 'Cargando...'}>
                  {config?.baseUrl || 'https://empleos.chiapas.gob.mx/buet-service/api'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="truncate">
                <span className="font-semibold text-slate-500 block">Token de Servicio Activo:</span>
                <span className="font-mono text-emerald-800 font-bold truncate block">
                  {config?.activeTokenMasked || 'buet_sec_••••••••••••'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <span className="font-semibold text-slate-500 block">Persistencia en BD:</span>
                <span className="text-slate-800 font-medium">
                  Stored Procedures de Staging Activos
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. BARRA DE FILTROS Y TABS DE PENDIENTES ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            {/* Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => { setActiveTab('empresas'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'empresas' 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>Empresas</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${activeTab === 'empresas' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-600'}`}>
                  {empresas.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('vacantes'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'vacantes' 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Briefcase className="w-4 h-4 text-teal-600" />
                <span>Vacantes</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${activeTab === 'vacantes' ? 'bg-teal-100 text-teal-800' : 'bg-slate-200 text-slate-600'}`}>
                  {vacantes.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('solicitantes'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'solicitantes' 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-4 h-4 text-purple-600" />
                <span>Solicitantes</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${activeTab === 'solicitantes' ? 'bg-purple-100 text-purple-800' : 'bg-slate-200 text-slate-600'}`}>
                  {solicitantes.length}
                </span>
              </button>
            </div>

            {/* Buscador de texto */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por ID, folio o referencia..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#009887]/20 focus:border-[#009887]"
              />
            </div>
          </div>
        </div>

        {/* ── 4. LISTA DE REGISTROS DE STAGING ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#009887] mb-2" />
              <p className="text-sm">Consultando registros del Buzón BUET...</p>
            </div>
          ) : currentList.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-80" />
              <p className="text-base font-semibold text-slate-700">Sin registros pendientes de procesamiento</p>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Los datos recibidos han sido integrados a SIVILAB o no hay nuevos registros reportados por el Microservicio BUET.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-black border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4">ID BUET</th>
                    <th className="px-6 py-4">Referencia / Identificador</th>
                    <th className="px-6 py-4">Estatus Staging</th>
                    <th className="px-6 py-4 text-center">Payload JSON</th>
                    <th className="px-6 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentList.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-slate-800">
                        #{item.idBue}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {item.referencia || 'Sin referencia'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          {item.estatus || 'PENDIENTE'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => setModalItem(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          <Code className="w-3.5 h-3.5 text-slate-500" />
                          <span>Ver JSON</span>
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-xs text-slate-400 italic">
                          Procesado por Stored Procedure
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* ── MODAL: VER PAYLOAD JSON ── */}
      {modalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-[#009887]" />
                <h3 className="font-bold text-slate-800">
                  Payload JSON - {activeTab.toUpperCase()} #{modalItem.id} (BUET #{modalItem.idBue})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-900 text-emerald-400 font-mono text-xs">
              <pre className="whitespace-pre-wrap">
                {(() => {
                  try {
                    return JSON.stringify(JSON.parse(modalItem.jsonData), null, 2);
                  } catch {
                    return modalItem.jsonData;
                  }
                })()}
              </pre>
            </div>
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleCopyText(modalItem.jsonData, 'Payload JSON')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copiar JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: GENERADOR & GESTIÓN DE TOKENS DE SEGURIDAD ── */}
      {showTokensModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            
            {/* Header del Modal */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-teal-50/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 border border-amber-300">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Seguridad & Tokens de Servicio (S2S)</h2>
                  <p className="text-xs text-slate-500">
                    Genere, agregue y administre los tokens de autenticación para el Microservicio BUET.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTokensModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Pestañas del Modal */}
            <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setModalTab('generador')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                  modalTab === 'generador'
                    ? 'border-[#009887] text-[#009887]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Generador de Token</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('tokens')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                  modalTab === 'tokens'
                    ? 'border-[#009887] text-[#009887]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Tokens Registrados ({config?.tokens?.length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('conexion')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                  modalTab === 'conexion'
                    ? 'border-[#009887] text-[#009887]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Configuración de URL</span>
              </button>
            </div>

            {/* Contenido del Modal */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">

              {/* ── TAB 1: GENERADOR DE TOKEN ── */}
              {modalTab === 'generador' && (
                <form onSubmit={handleSaveToken} className="space-y-5">
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                    <strong>Generador Criptográfico Seguro:</strong> El token generado contiene 32 bytes de entropía en formato hexadecimal con prefijo institucional <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">buet_sec_...</code>. Al guardarlo en la plataforma, se registrará vía Stored Procedure y quedará listo para autorizar el tráfico con el microservicio.
                  </div>

                  {/* Botón para generar nuevo aleatorio */}
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Token Criptográfico
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateRandomToken}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                      <span>Generar Nueva Clave Aleatoria</span>
                    </button>
                  </div>

                  {/* Input del Token */}
                  <div className="relative">
                    <input
                      type="text"
                      value={generatedToken}
                      onChange={(e) => setGeneratedToken(e.target.value)}
                      placeholder="buet_sec_a8f9c1b2..."
                      className="w-full px-4 py-3 font-mono text-sm bg-slate-50 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#009887]/30 focus:border-[#009887] pr-20"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyText(generatedToken, 'Token de Seguridad')}
                      className="absolute right-2 top-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100 cursor-pointer flex items-center gap-1 shadow-2xs"
                      title="Copiar token"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </button>
                  </div>

                  {/* Nombre / Descripción */}
                  <div>
                    <label className="text-xs font-black uppercase tracking-wider text-slate-700 block mb-1">
                      Nombre o Identificador del Servicio
                    </label>
                    <input
                      type="text"
                      value={tokenNombre}
                      onChange={(e) => setTokenNombre(e.target.value)}
                      placeholder="Ej: Microservicio BUET Chiapas - Producción"
                      className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#009887]/30 focus:border-[#009887]"
                    />
                  </div>

                  {/* Checkbox: Establecer como Activo */}
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <input
                      type="checkbox"
                      id="tokenActiveCheck"
                      checked={tokenSetAsActive}
                      onChange={(e) => setTokenSetAsActive(e.target.checked)}
                      className="w-4 h-4 text-[#009887] rounded border-slate-300 focus:ring-[#009887]"
                    />
                    <label htmlFor="tokenActiveCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
                      Establecer como Token Activo Principal para SIVILAB & Microservicio BUET
                    </label>
                  </div>

                  {/* Botón Guardar */}
                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingToken || !generatedToken.trim()}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-gradient-to-r from-[#009887] to-teal-600 hover:from-[#008374] hover:to-teal-700 shadow-md shadow-[#009887]/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isSavingToken ? 'Guardando en Plataforma...' : 'Agregar a la Plataforma'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* ── TAB 2: LISTA DE TOKENS REGISTRADOS ── */}
              {modalTab === 'tokens' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Tokens Almacenados en Base de Datos ({config?.tokens?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => { setModalTab('generador'); handleGenerateRandomToken(); }}
                      className="text-xs font-bold text-[#009887] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nuevo Token</span>
                    </button>
                  </div>

                  {!config?.tokens || config.tokens.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                      No hay tokens registrados. Genere uno desde la pestaña Generador.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {config.tokens.map((tok) => {
                        const isMainActive = config.activeToken === tok.token;
                        const isVisible = visibleTokenIds[tok.id];

                        return (
                          <div 
                            key={tok.id} 
                            className={`p-4 rounded-2xl border transition-all ${
                              isMainActive 
                                ? 'bg-teal-50/50 border-teal-300 ring-2 ring-teal-200/50' 
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-sm text-slate-800">{tok.nombre}</h4>
                                  {isMainActive && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-600 text-white shadow-2xs">
                                      TOKEN ACTIVO PRINCIPAL
                                    </span>
                                  )}
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    tok.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                                  }`}>
                                    {tok.activo ? 'Habilitado' : 'Inactivo'}
                                  </span>
                                </div>

                                {/* Token String */}
                                <div className="flex items-center gap-2 mt-1.5 font-mono text-xs">
                                  <span className="text-slate-600 font-bold">
                                    {isVisible ? tok.token : tok.prefijo || 'buet_sec_••••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setVisibleTokenIds(prev => ({ ...prev, [tok.id]: !prev[tok.id] }))}
                                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                                    title={isVisible ? "Ocultar token" : "Mostrar token completo"}
                                  >
                                    {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(tok.token, 'Token de Seguridad')}
                                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                                    title="Copiar token"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <p className="text-[11px] text-slate-400 mt-1">
                                  Creado: {new Date(tok.fechaCreacion).toLocaleString('es-MX')} • Por: {tok.creadoPor}
                                </p>
                              </div>

                              {/* Acciones */}
                              <div className="flex items-center gap-2 self-end sm:self-center">
                                {!isMainActive && (
                                  <button
                                    type="button"
                                    onClick={() => handleActivarToken(tok.id, tok.nombre)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-teal-800 bg-teal-100 hover:bg-teal-200 border border-teal-300 transition-colors cursor-pointer"
                                    title="Activar como token principal"
                                  >
                                    Activar
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleEliminarToken(tok.id, tok.nombre)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Eliminar token"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB 3: CONFIGURACIÓN DE CONEXIÓN ── */}
              {modalTab === 'conexion' && (
                <form onSubmit={handleSaveConfig} className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                    <strong>Parámetros de Red:</strong> Modifique la dirección Base del Microservicio BUET o SIVILAB. Al guardarla, se persistirá en la tabla de configuración mediante Stored Procedures y el servicio automático la utilizará inmediatamente.
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-wider text-slate-700 block mb-1">
                      SIVILAB / BUET API Base URL
                    </label>
                    <input
                      type="text"
                      value={editBaseUrl}
                      onChange={(e) => setEditBaseUrl(e.target.value)}
                      placeholder="https://empleos.chiapas.gob.mx/buet-service/api"
                      className="w-full px-4 py-2.5 text-sm font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#009887]/30 focus:border-[#009887]"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Endpoint de descarga Pull por defecto: <code className="font-mono">{config?.syncEndpoint || '/sync/pendientes'}</code>
                    </p>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingConfig}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-slate-800 hover:bg-slate-900 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>{isSavingConfig ? 'Guardando...' : 'Guardar URL de Red'}</span>
                    </button>
                  </div>
                </form>
              )}

            </div>

            {/* Footer del Modal */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-medium">
                SIVILAB • Integración Servicio a Servicio (S2S)
              </span>
              <button
                type="button"
                onClick={() => setShowTokensModal(false)}
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
