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
  X,
  Database,
  AlertTriangle,
  History,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  CheckCheck,
  HardDrive,
  Send,
  ArrowUpRight
} from 'lucide-react';

interface BuetEventoEnviado {
  id: number;
  tipoEntidad: string;
  idSivilab?: number;
  nombre: string;
  rfc?: string;
  fechaEnvio: string;
  estatus: string;
  statusCode: number;
  remoteId?: string;
  correlationId?: string;
  detalleTecnico?: string;
  payloadJson: string;
  validadoPor?: string;
}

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

interface BuetSalud {
  totalPendientes: number;
  empresasPendientes: number;
  vacantesPendientes: number;
  solicitantesPendientes: number;
  totalAtorados: number;
  empresasAtoradas: number;
  vacantesAtoradas: number;
  solicitantesAtoradas: number;
  totalBackups: number;
  estadoSalud: string;
  reintentosActivos: number;
  ultimaFalla?: string;
  fechaConsulta: string;
}

interface BuetBackupItem {
  idBackup: number;
  tipoEntidad: string;
  idOrigen?: number;
  idBue?: number;
  idSivilab?: number;
  direccion: string;
  payloadJson: string;
  hashSha256: string;
  estatusSync: string;
  motivo?: string;
  fechaRegistro: string;
  detalleTecnico?: string;
}

interface BuetAtoradoItem {
  tipoEntidad: string;
  id: number;
  idBue: number;
  referencia: string;
  estatus: string;
  reintentos: number;
  maxReintentos: number;
  ultimoError?: string;
  fechaUltimoIntento?: string;
  proximoReintento?: string;
  fechaRecepcion?: string;
  jsonData: string;
}

interface ItemPendiente {
  id: number;
  idBue: number;
  referencia: string;
  jsonData: string;
  estatus: string;
  fechaRecepcion?: string;
  reintentos?: number;
  maxReintentos?: number;
  ultimoError?: string;
  proximoReintento?: string;
  hashIntegridad?: string;
}

export default function BuzonBuetView() {
  const { token } = useAppContext();
  const extractValidadoPor = (jsonStr?: string): string => {
    if (!jsonStr) return '';
    try {
      const parsed = JSON.parse(jsonStr);
      const val = parsed?.validadoPor || parsed?.payload?.validadoPor;
      return typeof val === 'string' ? val.trim() : '';
    } catch {
      const match = jsonStr.match(/"validadoPor"\s*:\s*"([^"]+)"/i);
      return match ? match[1].trim() : '';
    }
  };
  const [activeTab, setActiveTab] = useState<'empresas' | 'vacantes' | 'solicitantes' | 'enviados' | 'errores' | 'atorados' | 'recibidos' | 'backups'>('empresas');

  const [empresas, setEmpresas] = useState<ItemPendiente[]>([]);
  const [vacantes, setVacantes] = useState<ItemPendiente[]>([]);
  const [solicitantes, setSolicitantes] = useState<ItemPendiente[]>([]);
  const [enviados, setEnviados] = useState<BuetEventoEnviado[]>([]);
  const [erroresEnvio, setErroresEnvio] = useState<any[]>([]);
  const [reintentosLista, setReintentosLista] = useState<any[]>([]);
  const [recibidosExito, setRecibidosExito] = useState<any[]>([]);
  const [atorados, setAtorados] = useState<BuetAtoradoItem[]>([]);
  const [backups, setBackups] = useState<BuetBackupItem[]>([]);
  const [salud, setSalud] = useState<BuetSalud | null>(null);
  const [reenviandoId, setReenviandoId] = useState<number | null>(null);
  const [limpiandoEnviados, setLimpiandoEnviados] = useState<boolean>(false);
  const [selectedBackupIds, setSelectedBackupIds] = useState<number[]>([]);
  const [eliminandoBackups, setEliminandoBackups] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [testingConnection, setTestingConnection] = useState<boolean>(false);
  const [retryingAll, setRetryingAll] = useState<boolean>(false);
  const [creatingBackup, setCreatingBackup] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filtroBackupTipo, setFiltroBackupTipo] = useState<string>('TODOS');
  const [config, setConfig] = useState<BuetConfigInfo | null>(null);

  // Modal para ver JSON Payload
  const [modalItem, setModalItem] = useState<{ id: number; idBue?: number; titulo?: string; jsonData: string } | null>(null);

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
      // 1. Consultar en paralelo la salud global del motor y todas las listas principales
      try {
        const [stats, empData, vacData, solData, envData, resumenEstados] = await Promise.all([
          api.getBuzonBuetSalud(token!).catch(() => null),
          api.getBuzonEmpresas(token!).catch(() => []),
          api.getBuzonVacantes(token!).catch(() => []),
          api.getBuzonSolicitantes(token!).catch(() => []),
          api.getBuzonBuetEnviados(token!).catch(() => []),
          api.getResumenEstadosBuzon(token!).catch(() => ({ errores: [], reintentos: [], recibidosExito: [] }))
        ]);
        if (stats) setSalud(stats);
        if (empData) setEmpresas(empData);
        if (vacData) setVacantes(vacData);
        if (solData) setSolicitantes(solData);
        if (envData) setEnviados(envData);
        if (resumenEstados) {
          setErroresEnvio(resumenEstados.errores || []);
          setReintentosLista(resumenEstados.reintentos || []);
          setRecibidosExito(resumenEstados.recibidosExito || []);
        }
      } catch {}

      // 2. Si la pestaña activa es atorados, backups o enviados, consultarlas si aplica
      if (activeTab === 'atorados') {
        const data = await api.getBuzonBuetAtorados(token!);
        setAtorados(data || []);
      } else if (activeTab === 'backups') {
        const data = await api.getBuzonBuetBackups(token!, filtroBackupTipo === 'TODOS' ? undefined : filtroBackupTipo);
        setBackups(data || []);
      } else if (activeTab === 'enviados') {
        const data = await api.getBuzonBuetEnviados(token!);
        setEnviados(data || []);
      }
    } catch (err: any) {
      console.error("Error cargando buzón SIVILAB:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error de carga',
        text: 'No se pudieron consultar los registros del Buzón SIVILAB',
        confirmButtonColor: '#009887'
      });
    } finally {
      setLoading(false);
    }
  };

  // Crear Punto de Restauración Manual / Backup
  const handleCreateManualBackup = async () => {
    const { value: motivo } = await Swal.fire({
      title: 'Crear Backup Preventivo Inmediato',
      text: 'Se generará una instantánea inmutable y auditada del estado actual del buzón.',
      input: 'text',
      inputPlaceholder: 'Ej. Respaldo previo a actualización / Auditoría semanal',
      inputValue: `Respaldo Preventivo ${new Date().toLocaleDateString('es-MX')} ${new Date().toLocaleTimeString('es-MX')}`,
      showCancelButton: true,
      confirmButtonText: 'Generar Backup',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#009887'
    });

    if (motivo) {
      setCreatingBackup(true);
      try {
        await api.crearBuzonBuetBackupManual(token!, motivo);
        Swal.fire({
          icon: 'success',
          title: 'Respaldo Generado',
          text: 'Punto de restauración creado con éxito con firma SHA-256 inmutable.',
          confirmButtonColor: '#009887'
        });
        await loadData();
      } catch (err: any) {
        Swal.fire('Error', err?.message || 'No se pudo generar el backup manual.', 'error');
      } finally {
        setCreatingBackup(false);
      }
    }
  };

  // Restaurar registro desde Backup
  const handleRestoreBackup = async (idBackup: number) => {
    const confirm = await Swal.fire({
      title: `¿Restaurar Backup #${idBackup}?`,
      text: 'El registro volverá a ingresar en la cola de procesamiento en estado "Pendiente" con reintentos reseteados.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, Restaurar a Cola',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#009887'
    });

    if (confirm.isConfirmed) {
      try {
        await api.restaurarBuzonBuetBackup(token!, idBackup);
        Swal.fire({
          icon: 'success',
          title: 'Registro Restaurado',
          text: 'El elemento se encuentra nuevamente activo en la cola pendiente.',
          timer: 2000,
          showConfirmButton: false
        });
        await loadData();
      } catch (err: any) {
        Swal.fire('Error', err?.message || 'No se pudo restaurar el registro.', 'error');
      }
    }
  };

  // Reintentar todos los registros atorados / aislados
  const handleRetryAllAtorados = async () => {
    setRetryingAll(true);
    try {
      const res = await api.reintentarBuzonBuetAtorados(token!);
      Swal.fire({
        icon: 'success',
        title: 'Reintento Masivo Disparado',
        text: res.message || 'Los registros atorados han sido desbloqueados y el ciclo de reintento automático se encuentra en marcha.',
        confirmButtonColor: '#009887'
      });
      await loadData();
      await loadConfig();
    } catch (err: any) {
      Swal.fire('Error', err?.message || 'No se pudo ejecutar el reintento de los datos atorados.', 'error');
    } finally {
      setRetryingAll(false);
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

  // Evaluar en vivo la conexión con el microservicio de interoperabilidad
  const handleProbarConexion = async () => {
    setTestingConnection(true);
    try {
      const res = await api.probarConexionBuet(token!);
      if (res.exitoso) {
        Swal.fire({
          icon: 'success',
          title: '¡Microservicio de Interoperabilidad En Línea!',
          html: `
            <div class="text-left text-sm space-y-3">
              <div class="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <p class="font-bold text-emerald-900 flex items-center gap-2">
                  <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Conexión Exitosa (HTTP ${res.codigoHttp} OK)
                </p>
                <p class="text-xs text-emerald-800 mt-1"><strong>URL Evaluada:</strong> ${res.urlProbada}</p>
                <p class="text-xs text-emerald-800"><strong>Latencia:</strong> ${res.latenciaMs} ms</p>
              </div>
              <div class="p-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl border border-slate-700 overflow-x-auto">
                <span class="text-slate-400">// Payload recibido desde el Microservicio (NestJS + Prisma):</span><br/>
                ${res.respuestaRaw || '{"status": "ok"}'}
              </div>
              <p class="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">${res.mensaje}</p>
            </div>
          `,
          confirmButtonColor: '#009887'
        });
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Aviso del Microservicio',
          html: `
            <div class="text-left text-sm space-y-2">
              <p class="font-semibold text-amber-900">${res.mensaje}</p>
              <p class="text-xs text-slate-500"><strong>URL:</strong> ${res.urlProbada}</p>
              <p class="text-xs text-slate-500"><strong>Código HTTP:</strong> ${res.codigoHttp || 'Sin respuesta'}</p>
            </div>
          `,
          confirmButtonColor: '#009887'
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error de Comunicación',
        text: err?.message || 'No fue posible evaluar la conexión con el microservicio.',
        confirmButtonColor: '#009887'
      });
    } finally {
      setTestingConnection(false);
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

  const reintentosCombinados = useMemo(() => {
    const map = new Map<string, any>();
    atorados.forEach((a) => map.set(`${a.tipoEntidad}-${a.id}`, a));
    reintentosLista.forEach((r) => {
      const key = `${r.tipoEntidad}-${r.id}`;
      if (!map.has(key)) {
        map.set(key, {
          tipoEntidad: r.tipoEntidad,
          id: r.id,
          idBue: r.idBue,
          referencia: r.referencia,
          estatus: r.estatus,
          reintentos: r.reintentos,
          maxReintentos: 5,
          ultimoError: r.ultimoError,
          proximoReintento: r.proximoReintento,
          jsonData: r.jsonData || ''
        });
      }
    });
    return Array.from(map.values());
  }, [atorados, reintentosLista]);

  const filteredAtorados = useMemo(() => {
    if (!searchTerm.trim()) return reintentosCombinados;
    const term = searchTerm.toLowerCase();
    return reintentosCombinados.filter(item =>
      String(item.idBue || '').includes(term) ||
      (item.referencia || '').toLowerCase().includes(term) ||
      (item.tipoEntidad || '').toLowerCase().includes(term) ||
      (item.ultimoError && item.ultimoError.toLowerCase().includes(term))
    );
  }, [reintentosCombinados, searchTerm]);

  const filteredErrores = useMemo(() => {
    if (!searchTerm.trim()) return erroresEnvio;
    const term = searchTerm.toLowerCase();
    return erroresEnvio.filter((e) =>
      String(e.idSivilab || e.id || '').includes(term) ||
      (e.tipoEntidad || '').toLowerCase().includes(term) ||
      (e.referencia || '').toLowerCase().includes(term) ||
      (e.errorDetalle || '').toLowerCase().includes(term)
    );
  }, [erroresEnvio, searchTerm]);

  const filteredRecibidos = useMemo(() => {
    if (!searchTerm.trim()) return recibidosExito;
    const term = searchTerm.toLowerCase();
    return recibidosExito.filter((r) =>
      String(r.idBue || r.id || '').includes(term) ||
      (r.tipoEntidad || '').toLowerCase().includes(term) ||
      (r.referencia || '').toLowerCase().includes(term)
    );
  }, [recibidosExito, searchTerm]);

  const filteredBackups = useMemo(() => {
    let list = backups;
    if (filtroBackupTipo !== 'TODOS') {
      list = list.filter(b => b.tipoEntidad.toUpperCase() === filtroBackupTipo.toUpperCase());
    }
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter(b =>
      b.idBackup.toString().includes(term) ||
      b.tipoEntidad.toLowerCase().includes(term) ||
      (b.motivo && b.motivo.toLowerCase().includes(term)) ||
      b.hashSha256.toLowerCase().includes(term)
    );
  }, [backups, filtroBackupTipo, searchTerm]);

  const filteredEnviados = useMemo(() => {
    if (!searchTerm.trim()) return enviados;
    const term = searchTerm.toLowerCase();
    return enviados.filter(item =>
      item.nombre.toLowerCase().includes(term) ||
      (item.rfc && item.rfc.toLowerCase().includes(term)) ||
      (item.correlationId && item.correlationId.toLowerCase().includes(term)) ||
      (item.remoteId && item.remoteId.toLowerCase().includes(term)) ||
      item.tipoEntidad.toLowerCase().includes(term)
    );
  }, [enviados, searchTerm]);

  const handleReenviarEmpresa = async (idEmpresa: number, nombre: string) => {
    const confirm = await Swal.fire({
      title: '¿Reenviar Empresa a BUET?',
      html: `Se generará y transmitirá un nuevo evento Outbox hacia el Microservicio de interoperabilidad para <strong>${nombre}</strong>.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#009887',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, reenviar ahora',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    setReenviandoId(idEmpresa);
    try {
      const res = await api.enviarEmpresaAlMicroservicio(token!, idEmpresa);
      if (res.exitoso) {
        Swal.fire({
          icon: 'success',
          title: '¡Despacho Exitoso!',
          html: `
            <div class="text-left text-sm space-y-2">
              <p class="text-emerald-800 font-bold">${res.mensaje}</p>
              <p class="text-xs text-slate-600"><strong>Endpoint:</strong> <span class="font-mono text-xs">POST https://api.interop.seyt.gob.mx/outbox/events</span></p>
              <p class="text-xs text-slate-600"><strong>HTTP Status:</strong> <span class="font-bold text-emerald-700">201 Created</span></p>
              <p class="text-xs text-slate-600"><strong>Remote ID (BUET):</strong> <span class="font-mono text-emerald-900">${res.remoteId || 'N/A'}</span></p>
              <p class="text-xs text-slate-600"><strong>Correlation ID:</strong> <span class="font-mono text-slate-800 text-xs">${res.correlationId || 'N/A'}</span></p>
            </div>
          `,
          confirmButtonColor: '#009887'
        });
        loadData();
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error de Despacho',
          text: res.mensaje,
          confirmButtonColor: '#009887'
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Falla al comunicar',
        text: err?.message || 'Error desconocido al reenviar empresa.',
        confirmButtonColor: '#009887'
      });
    } finally {
      setReenviandoId(null);
    }
  };

  const handleLimpiarEnviados = async () => {
    const confirm = await Swal.fire({
      title: '¿Limpiar Historial de Pruebas?',
      html: `Se vaciará el historial de eventos enviados hacia BUET y se reiniciará el estado de las empresas de prueba para que puedas volver a probar el flujo de validación y despacho desde cero.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, limpiar historial de prueba',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    setLimpiandoEnviados(true);
    try {
      const res = await api.limpiarBuzonBuetEnviados(token!);
      if (res.success) {
        Swal.fire({
          icon: 'success',
          title: 'Historial Limpio',
          text: res.message,
          confirmButtonColor: '#009887'
        });
        loadData();
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error al limpiar',
          text: 'No se pudo vaciar el historial de pruebas.',
          confirmButtonColor: '#009887'
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error de comunicación',
        text: err?.message || 'Error desconocido al limpiar.',
        confirmButtonColor: '#009887'
      });
    } finally {
      setLimpiandoEnviados(false);
    }
  };

  const handleQuitarBuzonItem = async (
    tipo: 'EMPRESA' | 'VACANTE' | 'SOLICITANTE',
    id: number,
    etiqueta?: string
  ) => {
    const confirm = await Swal.fire({
      title: '¿Quitar registro?',
      text: `Se descartará "${etiqueta || `#${id}`}" de esta bandeja.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, quitar',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    try {
      await api.descartarItemBuet(token!, tipo, id);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Registro quitado',
        showConfirmButton: false,
        timer: 2000
      });
      await loadData();
    } catch (err: any) {
      Swal.fire('Error', err.message || 'No se pudo quitar el registro', 'error');
    }
  };

  const handleQuitarTodoBuzon = async () => {
    const tipo =
      activeTab === 'empresas'
        ? 'EMPRESA'
        : activeTab === 'vacantes'
          ? 'VACANTE'
          : 'SOLICITANTE';
    const labelTab =
      activeTab === 'empresas'
        ? 'Empresas'
        : activeTab === 'vacantes'
          ? 'Vacantes'
          : 'Solicitantes';
    const ids = currentList.map((i) => Number(i.id)).filter((id) => !Number.isNaN(id));
    if (ids.length === 0) return;

    const confirm = await Swal.fire({
      title: `¿Quitar todos (${ids.length})?`,
      text: `Se descartarán ${ids.length} registro(s) visibles de la bandeja de ${labelTab}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, quitar todo',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await api.descartarLoteBuet(token!, tipo, ids);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `${res.descartados ?? ids.length} registro(s) quitados`,
        showConfirmButton: false,
        timer: 2500
      });
      await loadData();
    } catch (err: any) {
      Swal.fire('Error', err.message || 'No se pudieron quitar los registros', 'error');
    }
  };

  const handleEliminarEnviadoItem = async (id: number, nombre?: string) => {
    const confirm = await Swal.fire({
      title: '¿Eliminar evento enviado?',
      text: `Se eliminará "${nombre || `#${id}`}" del historial de eventos enviados a BUET.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    try {
      await api.eliminarBuzonBuetEnviado(token!, id);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Evento eliminado',
        showConfirmButton: false,
        timer: 2000
      });
      await loadData();
    } catch (err: any) {
      Swal.fire('Error', err.message || 'No se pudo eliminar el evento', 'error');
    }
  };

  const handleEliminarBackupItem = async (idBackup: number) => {
    const confirm = await Swal.fire({
      title: '¿Eliminar respaldo?',
      text: `Se eliminará el backup #${idBackup} del historial.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    try {
      await api.eliminarBuzonBuetBackup(token!, idBackup);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Respaldo eliminado',
        showConfirmButton: false,
        timer: 2000
      });
      await loadData();
    } catch (err: any) {
      Swal.fire('Error', err.message || 'No se pudo eliminar el respaldo', 'error');
    }
  };

  const handleToggleSelectBackup = (idBackup: number) => {
    setSelectedBackupIds((prev) =>
      prev.includes(idBackup) ? prev.filter((id) => id !== idBackup) : [...prev, idBackup]
    );
  };

  const handleToggleSelectAllBackups = () => {
    const visibleIds = filteredBackups.map((b) => b.idBackup);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedBackupIds.includes(id));
    if (allSelected) {
      setSelectedBackupIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedBackupIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleEliminarBackupsSeleccionados = async () => {
    if (selectedBackupIds.length === 0) return;

    const confirm = await Swal.fire({
      title: `¿Eliminar ${selectedBackupIds.length} respaldo(s)?`,
      text: 'Se eliminarán permanentemente del historial los respaldos seleccionados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: `Sí, eliminar (${selectedBackupIds.length})`,
      cancelButtonText: 'Cancelar'
    });
    if (!confirm.isConfirmed) return;

    setEliminandoBackups(true);
    try {
      const resp = await api.eliminarBuzonBuetBackupsLote(token!, selectedBackupIds);
      const count = resp?.eliminados ?? selectedBackupIds.length;
      setSelectedBackupIds([]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `${count} respaldo(s) eliminado(s)`,
        showConfirmButton: false,
        timer: 2500
      });
      await loadData();
    } catch (err: any) {
      Swal.fire(
        'Error',
        err.message || 'No se pudieron eliminar los respaldos seleccionados',
        'error'
      );
    } finally {
      setEliminandoBackups(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">

        {/* ── 1. ENCABEZADO PRINCIPAL CON ACCIÓN DE TOKENS, BACKUP Y ESTADO ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#009887] to-teal-500 flex items-center justify-center text-white shadow-md shadow-[#009887]/20 shrink-0">
                <Inbox className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-800">Buzón SIVILAB</h1>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-teal-100 text-[#006f62] border border-teal-200">
                    Interoperabilidad BUET
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                    <Radio className="w-3 h-3 text-amber-600 animate-pulse" />
                    Microservicio Conectado
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">
                  Autogestión, respaldo inmutable, reintentos adaptativos y notificaciones en tiempo real vía Stored Procedures.
                </p>
              </div>
            </div>

            {/* Botones de Acción */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Botón Gestor de Tokens */}
              <button
                type="button"
                onClick={() => {
                  setShowTokensModal(true);
                  if (!generatedToken) handleGenerateRandomToken();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 shadow-2xs cursor-pointer transition-all active:scale-[0.98]"
                title="Generar y administrar tokens de seguridad de servicio"
              >
                <Key className="w-4 h-4 text-amber-600" />
                <span>Tokens</span>
                {config?.tokens && (
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-800 text-[11px] font-mono font-black">
                    {config.tokens.length}
                  </span>
                )}
              </button>

              {/* Botón Backup Manual Preventivo */}
              <button
                type="button"
                onClick={handleCreateManualBackup}
                disabled={creatingBackup}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 shadow-2xs cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                title="Crear un punto de restauración y auditoría manual"
              >
                <HardDrive className={`w-4 h-4 text-teal-600 ${creatingBackup ? 'animate-spin' : ''}`} />
                <span>{creatingBackup ? 'Respaldando...' : 'Crear Backup'}</span>
              </button>

              {/* Botón Reintentar Todo (Si hay atorados) */}
              {(salud?.totalAtorados || 0) > 0 && (
                <button
                  type="button"
                  onClick={handleRetryAllAtorados}
                  disabled={retryingAll}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 border border-rose-700 shadow-md shadow-rose-600/20 cursor-pointer transition-all active:scale-[0.98] animate-pulse"
                  title="Desbloquear y forzar reintento de todos los datos en cuarentena"
                >
                  <RotateCcw className={`w-4 h-4 ${retryingAll ? 'animate-spin' : ''}`} />
                  <span>Reintentar Atorados ({salud?.totalAtorados})</span>
                </button>
              )}

              {/* Botón Evaluar Conexión Microservicio */}
              <button
                type="button"
                onClick={handleProbarConexion}
                disabled={testingConnection}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 shadow-2xs cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                title="Evaluar conectividad, latencia y handshake en vivo con el microservicio de interoperabilidad"
              >
                <Zap className={`w-4 h-4 text-emerald-600 ${testingConnection ? 'animate-bounce' : ''}`} />
                <span>{testingConnection ? 'Evaluando...' : 'Evaluar Conexión'}</span>
              </button>

              {/* Botón Sincronizar Manual */}
              <button
                type="button"
                onClick={handleSincronizarMicroservicio}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-gradient-to-r from-[#009887] to-teal-600 hover:from-[#008374] hover:to-teal-700 shadow-md shadow-[#009887]/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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
                  Stored Procedures de Staging & Backups Activos
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2.5 BANNER DE SALUD DEL MOTOR & KPIS DE RESILIENCIA ── */}
        <div className={`rounded-2xl p-4 border shadow-sm transition-all ${
          (salud?.totalAtorados || 0) > 0
            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
            : (salud?.estadoSalud === 'PRECAUCION' || !config?.autoSync?.ultimaEjecucionExitosa)
              ? 'bg-amber-50/70 border-amber-200 text-amber-900'
              : 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl text-white shrink-0 shadow-sm ${
                (salud?.totalAtorados || 0) > 0
                  ? 'bg-rose-600'
                  : (salud?.estadoSalud === 'PRECAUCION' || !config?.autoSync?.ultimaEjecucionExitosa)
                    ? 'bg-amber-600'
                    : 'bg-emerald-600'
              }`}>
                {(salud?.totalAtorados || 0) > 0 ? (
                  <ShieldAlert className="w-5 h-5 animate-bounce" />
                ) : (salud?.estadoSalud === 'PRECAUCION' || !config?.autoSync?.ultimaEjecucionExitosa) ? (
                  <AlertTriangle className="w-5 h-5 animate-pulse" />
                ) : (
                  <CheckCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm uppercase tracking-wide">
                    Salud Global del Motor: {salud?.estadoSalud || (config?.autoSync?.ultimaEjecucionExitosa ? 'ÓPTIMO' : 'PRECAUCIÓN')}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-white/80 border border-current shadow-2xs">
                    Autogestión Adaptativa Activa
                  </span>
                </div>
                <p className="text-xs opacity-80 mt-0.5">
                  {(salud?.totalAtorados || 0) > 0 
                    ? `Hay ${salud?.totalAtorados} dato(s) aislados en cuarentena tras agotar los reintentos para no frenar la sincronización.`
                    : 'El motor no reporta registros bloqueados; todos los flujos operan con respaldo y tolerancia a fallas.'}
                </p>
              </div>
            </div>

            {/* Rejilla de Métricas Rápidas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div className="px-3 py-1.5 rounded-lg bg-white/90 border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">En Cola</span>
                <span className="text-base font-black text-slate-800 font-mono">
                  {salud?.totalPendientes ?? (empresas.length + vacantes.length + solicitantes.length)}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-white/90 border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Cuarentena</span>
                <span className={`text-base font-black font-mono ${(salud?.totalAtorados || 0) > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                  {salud?.totalAtorados ?? atorados.length}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-white/90 border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Reintentando</span>
                <span className="text-base font-black text-amber-700 font-mono">
                  {salud?.reintentosActivos ?? 0}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-white/90 border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Backups</span>
                <span className="text-base font-black text-teal-800 font-mono">
                  {salud?.totalBackups ?? backups.length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. BARRA DE FILTROS Y TABS MULTIFUNCIÓN ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => { setActiveTab('empresas'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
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

              <button
                type="button"
                onClick={() => { setActiveTab('enviados'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'enviados' 
                    ? 'bg-white text-indigo-900 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Send className="w-4 h-4 text-indigo-600" />
                <span>Enviadas a BUET</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${activeTab === 'enviados' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-600'}`}>
                  {enviados.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('errores'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'errores'
                    ? 'bg-white text-amber-900 shadow-sm'
                    : erroresEnvio.length > 0
                      ? 'text-amber-700 hover:text-amber-900'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Con Error / Detalle</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${
                  erroresEnvio.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'
                }`}>
                  {erroresEnvio.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('atorados'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'atorados' 
                    ? 'bg-white text-rose-800 shadow-sm' 
                    : ((salud?.totalAtorados || 0) > 0 || reintentosCombinados.length > 0)
                      ? 'text-rose-600 hover:text-rose-800' 
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>En Reintentos / Atorados</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${
                  ((salud?.totalAtorados || 0) > 0 || reintentosCombinados.length > 0)
                    ? 'bg-rose-100 text-rose-800 animate-pulse' 
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {reintentosCombinados.length || salud?.totalAtorados || 0}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('recibidos'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'recibidos'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Recibidos con Éxito</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${
                  activeTab === 'recibidos' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                }`}>
                  {recibidosExito.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('backups'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'backups' 
                    ? 'bg-white text-teal-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Database className="w-4 h-4 text-teal-600" />
                <span>Historial de Backups</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-black ${activeTab === 'backups' ? 'bg-teal-100 text-teal-800' : 'bg-slate-200 text-slate-600'}`}>
                  {salud?.totalBackups ?? backups.length}
                </span>
              </button>
            </div>

            {/* Buscador de texto y filtros */}
            <div className="flex items-center gap-2 w-full lg:w-auto">
              {activeTab === 'backups' && (
                <select
                  value={filtroBackupTipo}
                  onChange={(e) => setFiltroBackupTipo(e.target.value)}
                  className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#009887]/20"
                >
                  <option value="TODOS">Todos los Backups</option>
                  <option value="LOTE_PULL">Lotes PULL</option>
                  <option value="LOTE_PUSH">Lotes PUSH</option>
                  <option value="EMPRESA">Empresas</option>
                  <option value="VACANTE">Vacantes</option>
                  <option value="SOLICITANTE">Solicitantes</option>
                  <option value="SNAPSHOT_GLOBAL">Snapshots Manuales</option>
                </select>
              )}

              {(activeTab === 'empresas' || activeTab === 'vacantes' || activeTab === 'solicitantes') && currentList.length > 0 && (
                <button
                  type="button"
                  onClick={handleQuitarTodoBuzon}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  title="Quitar todos los registros visibles de esta pestaña"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Quitar todo ({currentList.length})</span>
                </button>
              )}

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por ID, folio o detalle..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#009887]/20 focus:border-[#009887]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── 4. CONTENIDO SEGÚN LA PESTAÑA ACTIVA ── */}

        {/* ── TAB: ATORADOS / CUARENTENA ── */}
        {activeTab === 'atorados' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#009887] mb-2" />
                <p className="text-sm">Consultando registros en cuarentena...</p>
              </div>
            ) : filteredAtorados.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-base font-semibold text-slate-700">Sin registros atorados ni aislados</p>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  El motor autogestionado ha integrado o reintentado con éxito todos los paquetes de datos. Ningún dato se encuentra atrapado.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-rose-50/60 text-rose-900 uppercase text-[11px] font-black border-b border-rose-200">
                    <tr>
                      <th className="px-6 py-4">Tipo & ID</th>
                      <th className="px-6 py-4">Referencia / Identificador</th>
                      <th className="px-6 py-4">Reintentos</th>
                      <th className="px-6 py-4">Último Error Registrado</th>
                      <th className="px-6 py-4">Próximo Reintento</th>
                      <th className="px-6 py-4 text-right">Acciones de Rescate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAtorados.map((item) => (
                      <tr key={`${item.tipoEntidad}-${item.id}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-mono">
                          <span className="font-bold text-slate-900">#{item.idBue}</span>
                          <span className="block text-[11px] font-bold text-rose-700">
                            {item.tipoEntidad}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-800">
                          {item.referencia || 'Sin referencia'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 font-mono">
                              {item.reintentos} / {item.maxReintentos}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {item.estatus}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 max-w-xs">
                          <div className="p-2 rounded bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 max-h-16 overflow-y-auto" title={item.ultimoError || 'Sin detalle de error'}>
                            {item.ultimoError || 'Fallo durante el ciclo de sincronización.'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {item.proximoReintento ? new Date(item.proximoReintento).toLocaleTimeString('es-MX') : 'Inmediato'}
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setModalItem({ id: item.id, idBue: item.idBue, titulo: `ATORK_${item.tipoEntidad}`, jsonData: item.jsonData })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            <Code className="w-3.5 h-3.5 text-slate-500" />
                            <span>JSON</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                if (item.tipoEntidad === 'EMPRESA') await api.updateBuzonEmpresa(token!, item.id, 'Pendiente');
                                else if (item.tipoEntidad === 'VACANTE') await api.updateBuzonVacante(token!, item.id, 'Pendiente');
                                else if (item.tipoEntidad === 'SOLICITANTE') await api.updateBuzonSolicitante(token!, item.id, 'Pendiente');
                                Swal.fire('Reintento Programado', 'El registro volverá a evaluarse de inmediato.', 'success');
                                await loadData();
                              } catch (e: any) {
                                Swal.fire('Error', e?.message, 'error');
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Desbloquear</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuitarBuzonItem(item.tipoEntidad as 'EMPRESA' | 'VACANTE' | 'SOLICITANTE', item.id, item.etiqueta)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 shadow-xs cursor-pointer ml-2"
                            title="Quitar / descartar este registro atorado"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Quitar</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: HISTORIAL DE BACKUPS INMUTABLES ── */}
        {activeTab === 'backups' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#009887] mb-2" />
                <p className="text-sm">Consultando registros históricos de backup...</p>
              </div>
            ) : filteredBackups.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <Database className="w-12 h-12 text-slate-400 mx-auto mb-2 opacity-60" />
                <p className="text-base font-semibold text-slate-700">Sin respaldos para el filtro seleccionado</p>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  Cada evento de recepción (PULL / Webhooks) y envío (PUSH) se archiva automáticamente con hash SHA-256 inmutable.
                </p>
              </div>
            ) : (
              <div>
                <div className="px-6 py-3 bg-teal-50/40 border-b border-teal-100 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={filteredBackups.length > 0 && filteredBackups.every((b) => selectedBackupIds.includes(b.idBackup))}
                      onChange={handleToggleSelectAllBackups}
                      className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                    />
                    <span>Seleccionar todo ({filteredBackups.length})</span>
                  </label>

                  <div className="flex items-center gap-3">
                    {selectedBackupIds.length > 0 && (
                      <span className="text-xs font-semibold text-teal-800 bg-teal-100 px-2.5 py-1 rounded-full">
                        {selectedBackupIds.length} seleccionado(s)
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleEliminarBackupsSeleccionados}
                      disabled={selectedBackupIds.length === 0 || eliminandoBackups}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {eliminandoBackups
                          ? 'Eliminando...'
                          : `Eliminar seleccionados (${selectedBackupIds.length})`}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-teal-50/60 text-teal-950 uppercase text-[11px] font-black border-b border-teal-200">
                    <tr>
                      <th className="pl-6 pr-2 py-4 w-10">
                        <input
                          type="checkbox"
                          aria-label="Seleccionar todos los respaldos"
                          checked={filteredBackups.length > 0 && filteredBackups.every((b) => selectedBackupIds.includes(b.idBackup))}
                          onChange={handleToggleSelectAllBackups}
                          className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                        />
                      </th>
                      <th className="px-6 py-4">ID Backup</th>
                      <th className="px-6 py-4">Tipo & Flujo</th>
                      <th className="px-6 py-4">Motivo / Auditoría</th>
                      <th className="px-6 py-4">Firma SHA-256</th>
                      <th className="px-6 py-4">Fecha</th>
                      <th className="px-6 py-4 text-center">Estatus</th>
                      <th className="px-6 py-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBackups.map((b) => (
                      <tr
                        key={b.idBackup}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          selectedBackupIds.includes(b.idBackup) ? 'bg-rose-50/40' : ''
                        }`}
                      >
                        <td className="pl-6 pr-2 py-4">
                          <input
                            type="checkbox"
                            aria-label={`Seleccionar backup #${b.idBackup}`}
                            checked={selectedBackupIds.includes(b.idBackup)}
                            onChange={() => handleToggleSelectBackup(b.idBackup)}
                            className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-slate-900">
                          #{b.idBackup}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-800 block text-xs">{b.tipoEntidad}</span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            b.direccion === 'ENTRANTE' 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : b.direccion === 'SALIENTE'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-purple-100 text-purple-800'
                          }`}>
                            {b.direccion}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-slate-700 max-w-xs truncate" title={b.motivo || ''}>
                          {b.motivo || 'Auto-Backup de Seguridad'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <span className="truncate max-w-[120px]">{b.hashSha256}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(b.hashSha256, 'Hash SHA-256')}
                              className="p-1 hover:bg-slate-200 rounded cursor-pointer"
                              title="Copiar Hash SHA-256"
                            >
                              <Copy className="w-3 h-3 text-slate-400" />
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                          {new Date(b.fechaRegistro).toLocaleString('es-MX')}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            b.estatusSync === 'Restaurado'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {b.estatusSync}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setModalItem({ id: Number(b.idBackup), titulo: `BACKUP_${b.tipoEntidad}_#${b.idBackup}`, jsonData: b.payloadJson })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            <Code className="w-3.5 h-3.5 text-slate-500" />
                            <span>Ver Payload</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestoreBackup(b.idBackup)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-xs cursor-pointer"
                            title="Restaurar este elemento a la cola de pendientes"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>Restaurar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarBackupItem(b.idBackup)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 shadow-xs cursor-pointer ml-2"
                            title="Eliminar este respaldo del historial"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Eliminar</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: PENDIENTES DE STAGING (EMPRESAS, VACANTES, SOLICITANTES) ── */}
        {(activeTab === 'empresas' || activeTab === 'vacantes' || activeTab === 'solicitantes') && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#009887] mb-2" />
                <p className="text-sm">Consultando registros del Buzón SIVILAB...</p>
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
                      <th className="px-6 py-4">Validado por</th>
                      <th className="px-6 py-4">Estatus Staging</th>
                      <th className="px-6 py-4 text-center">Payload JSON</th>
                      <th className="px-6 py-4 text-right">Auditoría & Respaldo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentList.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-slate-800">
                          #{item.idBue}
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-700">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{item.referencia || 'Sin referencia'}</span>
                            {item.jsonData && (
                              item.jsonData.includes('SIVILAB_BUET') ||
                              item.jsonData.includes('SIVILAB_VALIDACION') ||
                              item.jsonData.includes('SIVILAB_CHIAPAS') ||
                              item.jsonData.includes('"origen":"SIVILAB') ||
                              item.jsonData.includes('"origen": "SIVILAB') ||
                              item.jsonData.includes('"sistemaOrigen":"SIVILAB"') ||
                              item.jsonData.includes('"sistemaOrigen": "SIVILAB"')
                            ) ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                                SIVILAB → BUET
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                BUET → SIVILAB
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {(() => {
                            const validador = extractValidadoPor(item.jsonData);
                            const esSivilab = Boolean(
                              item.jsonData && (
                                item.jsonData.includes('SIVILAB_BUET') ||
                                item.jsonData.includes('SIVILAB_VALIDACION') ||
                                item.jsonData.includes('SIVILAB_CHIAPAS') ||
                                item.jsonData.includes('"origen":"SIVILAB') ||
                                item.jsonData.includes('"origen": "SIVILAB') ||
                                item.jsonData.includes('"sistemaOrigen":"SIVILAB"') ||
                                item.jsonData.includes('"sistemaOrigen": "SIVILAB"')
                              )
                            );
                            if (validador) {
                              return (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  <Users className="w-3.5 h-3.5 text-[#235b4e]" />
                                  <span>{validador}</span>
                                </span>
                              );
                            }
                            if (esSivilab) {
                              return (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Sistema SIVILAB</span>
                                </span>
                              );
                            }
                            return (
                              <span className="text-xs text-slate-400 font-medium">Origen BUET</span>
                            );
                          })()}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              {item.estatus || 'PENDIENTE'}
                            </span>
                            {(item.reintentos || 0) > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 font-mono">
                                Reintentos: {item.reintentos}/{item.maxReintentos || 5}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            type="button"
                            onClick={() => setModalItem({ id: item.id, idBue: item.idBue, titulo: `${activeTab.toUpperCase()}_#${item.id}`, jsonData: item.jsonData })}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            <Code className="w-3.5 h-3.5 text-slate-500" />
                            <span>Ver JSON</span>
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className="text-xs text-slate-400 font-mono">
                              {item.fechaRecepcion ? new Date(item.fechaRecepcion).toLocaleString('es-MX') : 'Respaldado vía SP'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuitarBuzonItem(
                                  activeTab === 'empresas' ? 'EMPRESA' : activeTab === 'vacantes' ? 'VACANTE' : 'SOLICITANTE',
                                  item.id,
                                  item.etiqueta || item.folio
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 shadow-xs cursor-pointer"
                              title="Quitar / descartar este registro de la bandeja"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Quitar</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: EVENTOS ENVIADOS HACIA BUET (OUTBOX) ── */}
        {activeTab === 'enviados' && (
          <div className="space-y-4">
            {/* Banner Informativo de Entrega */}
            <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-5 text-white shadow-md border border-indigo-700/50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-indigo-200 border border-white/10 shadow-inner shrink-0">
                    <Send className="w-5 h-5 text-indigo-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-white">Eventos Despachados hacia el Microservicio BUET</h2>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCheck className="w-3 h-3 text-emerald-400" />
                        Acuse HTTP 201 Confirmado
                      </span>
                    </div>
                    <p className="text-xs text-indigo-200/90 mt-0.5">
                      Canal de salida (Outbox): Las entidades validadas en SIVILAB son notificadas en tiempo real al microservicio en <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-[11px] text-white">https://api.interop.seyt.gob.mx/outbox/events</code>.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-3 bg-white/5 p-2.5 rounded-xl border border-white/10 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-indigo-300 block">Total Despachos</span>
                      <span className="text-lg font-black font-mono text-white">{enviados.length}</span>
                    </div>
                    <div className="w-px h-8 bg-white/20"></div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-indigo-300 block">Estatus Remoto</span>
                      <span className="text-xs font-bold text-emerald-400 block font-mono">201 Created</span>
                    </div>
                  </div>

                  {enviados.length > 0 && (
                    <button
                      type="button"
                      onClick={handleLimpiarEnviados}
                      disabled={limpiandoEnviados}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-rose-200 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                      title="Limpiar los registros de prueba enviados y reiniciar estado para volver a probar desde cero"
                    >
                      <Trash2 className="w-4 h-4 text-rose-300" />
                      <span>{limpiandoEnviados ? 'Limpiando...' : 'Limpiar Pruebas'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Tabla de Enviados */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-slate-500">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600 mb-2" />
                  <p className="text-sm">Consultando historial de eventos despachados...</p>
                </div>
              ) : filteredEnviados.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Send className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-base font-semibold text-slate-700">Sin eventos enviados aún</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    Cuando verifiques una empresa en el módulo de Validación con "Publicar en BUET" o presiones "Enviar a BUET", los acuses de recepción quedarán registrados aquí.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="bg-indigo-50/70 text-indigo-950 uppercase text-[11px] font-black border-b border-indigo-100">
                      <tr>
                        <th className="px-5 py-4">ID Envío</th>
                        <th className="px-5 py-4">Entidad & Razón Social</th>
                        <th className="px-5 py-4">Validado por</th>
                        <th className="px-5 py-4">Fecha y Hora</th>
                        <th className="px-5 py-4 text-center">Estado de Entrega</th>
                        <th className="px-5 py-4">Identificadores Remotos</th>
                        <th className="px-5 py-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEnviados.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-slate-900 text-xs">
                            #{item.id}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <span className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700">
                                {item.tipoEntidad === 'EMPRESA' ? <Building2 className="w-4 h-4" /> : <Briefcase className="w-4 h-4" />}
                              </span>
                              <div>
                                <span className="font-bold text-slate-900 text-xs block">{item.nombre}</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  {item.rfc && (
                                    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                      RFC: {item.rfc}
                                    </span>
                                  )}
                                  {item.idSivilab && (
                                    <span className="text-[10px] text-slate-500 font-mono">
                                      SIVILAB #{item.idSivilab}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            {(() => {
                              const validador = item.validadoPor || extractValidadoPor(item.payloadJson);
                              return validador ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  <Users className="w-3.5 h-3.5 text-[#235b4e]" />
                                  <span>{validador}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Sistema SIVILAB</span>
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-5 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{new Date(item.fechaEnvio).toLocaleString('es-MX')}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs">
                              <CheckCheck className="w-3 h-3 text-emerald-600" />
                              <span>HTTP {item.statusCode || 201} • Entregado</span>
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs">
                            <div className="space-y-1">
                              {item.remoteId && (
                                <div className="flex items-center gap-1 font-mono text-[11px]">
                                  <span className="text-slate-400">RemoteID:</span>
                                  <span className="font-bold text-indigo-900 truncate max-w-[130px]" title={item.remoteId}>
                                    {item.remoteId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(item.remoteId!, 'Remote ID')}
                                    className="p-0.5 hover:bg-slate-200 rounded cursor-pointer"
                                    title="Copiar Remote ID"
                                  >
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  </button>
                                </div>
                              )}
                              {item.correlationId && (
                                <div className="flex items-center gap-1 font-mono text-[10px] text-slate-500">
                                  <span className="text-slate-400">Correlation:</span>
                                  <span className="truncate max-w-[120px]" title={item.correlationId}>
                                    {item.correlationId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(item.correlationId!, 'Correlation ID')}
                                    className="p-0.5 hover:bg-slate-200 rounded cursor-pointer"
                                    title="Copiar Correlation ID"
                                  >
                                    <Copy className="w-2.5 h-2.5 text-slate-400" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setModalItem({ 
                                id: Number(item.id), 
                                titulo: `OUTBOX_${item.tipoEntidad}_${item.nombre}`, 
                                jsonData: item.payloadJson 
                              })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                              title="Ver Acuse y Payload JSON transmitido"
                            >
                              <Code className="w-3.5 h-3.5 text-slate-500" />
                              <span>Ver Acuse y Payload</span>
                            </button>

                            {item.idSivilab && item.tipoEntidad === 'EMPRESA' && (
                              <button
                                type="button"
                                onClick={() => handleReenviarEmpresa(item.idSivilab!, item.nombre)}
                                disabled={reenviandoId === item.idSivilab}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs cursor-pointer disabled:opacity-50 transition-all active:scale-95"
                                title="Reenviar este evento Outbox al Microservicio de Interoperabilidad"
                              >
                                <Send className={`w-3.5 h-3.5 ${reenviandoId === item.idSivilab ? 'animate-spin' : ''}`} />
                                <span>{reenviandoId === item.idSivilab ? 'Enviando...' : 'Reenviar'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleEliminarEnviadoItem(item.id, item.nombre)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 shadow-xs cursor-pointer ml-2"
                              title="Eliminar este evento enviado del historial"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Eliminar</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}



        {/* ── TAB: CON ERROR / DETALLE ── */}
        {activeTab === 'errores' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-amber-600 mb-2" />
                <p className="text-sm">Consultando envíos con error o detalle...</p>
              </div>
            ) : filteredErrores.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-base font-semibold text-slate-700">Sin envíos con error</p>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  No se registran envíos fallidos hacia el Microservicio BUET.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-amber-50/70 text-amber-950 uppercase text-[11px] font-black border-b border-amber-200">
                    <tr>
                      <th className="px-5 py-4">Tipo & ID SIVILAB</th>
                      <th className="px-5 py-4">Referencia</th>
                      <th className="px-5 py-4 text-center">HTTP</th>
                      <th className="px-5 py-4">Error / Detalle</th>
                      <th className="px-5 py-4">Fecha</th>
                      <th className="px-5 py-4 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredErrores.map((errItem) => (
                      <tr key={`err-${errItem.id}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono text-xs">
                          <span className="font-bold text-slate-900">#{errItem.idSivilab ?? errItem.id}</span>
                          <span className="block text-[10px] font-bold text-amber-700">{errItem.tipoEntidad}</span>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-800 text-xs">
                          {errItem.referencia || 'Sin referencia'}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            {errItem.statusCode || 'ERR'}
                          </span>
                        </td>
                        <td className="px-5 py-4 max-w-md">
                          <div className="p-2 rounded bg-amber-50/50 border border-amber-200 text-xs font-mono text-slate-700 max-h-20 overflow-y-auto">
                            {errItem.errorDetalle || 'Error al despachar al microservicio.'}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                          {new Date(errItem.fecha).toLocaleString('es-MX')}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {errItem.idSivilab && errItem.tipoEntidad === 'EMPRESA' && (
                            <button
                              type="button"
                              onClick={() => handleReenviarEmpresa(errItem.idSivilab, errItem.referencia)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Reintentar</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: RECIBIDOS CON ÉXITO ── */}
        {activeTab === 'recibidos' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600 mb-2" />
                <p className="text-sm">Consultando registros incorporados con éxito...</p>
              </div>
            ) : filteredRecibidos.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <p className="text-base font-semibold text-slate-700">Sin registros recibidos e incorporados aún</p>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  Aquí aparecerán las empresas, vacantes y solicitantes recibidos desde BUET que ya fueron incorporados con éxito en SIVILAB.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-emerald-50/70 text-emerald-950 uppercase text-[11px] font-black border-b border-emerald-200">
                    <tr>
                      <th className="px-6 py-4">ID BUET</th>
                      <th className="px-6 py-4">Tipo</th>
                      <th className="px-6 py-4">Referencia / Identificador</th>
                      <th className="px-6 py-4 text-center">Estatus</th>
                      <th className="px-6 py-4">Fecha Recepción</th>
                      <th className="px-6 py-4 text-right">Payload JSON</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecibidos.map((rec) => (
                      <tr key={`rec-${rec.tipoEntidad}-${rec.id}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-slate-800">
                          #{rec.idBue || rec.id}
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {rec.tipoEntidad}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-800 text-xs sm:text-sm">
                          {rec.referencia || 'Sin referencia'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {rec.estatus || 'Incorporado'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                          {new Date(rec.fecha).toLocaleString('es-MX')}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setModalItem({ id: rec.id, idBue: rec.idBue, titulo: `RECIBIDO_${rec.tipoEntidad}`, jsonData: rec.jsonData || '{}' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            <Code className="w-3.5 h-3.5 text-slate-500" />
                            <span>Ver JSON</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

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
