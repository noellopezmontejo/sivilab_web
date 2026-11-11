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
  Info
} from 'lucide-react';

interface BuetConfigInfo {
  baseUrl: string;
  hasServiceToken: boolean;
  syncEndpoint: string;
  source: string;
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

  // Modal para ver JSON
  const [modalItem, setModalItem] = useState<ItemPendiente | null>(null);

  useEffect(() => {
    loadConfig();
    loadData();
  }, [activeTab]);

  const loadConfig = async () => {
    try {
      if (token) {
        const cfg = await api.getBuzonBuetConfig(token);
        setConfig(cfg);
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
        confirmButtonColor: '#1e3a8a'
      });
    } finally {
      setLoading(false);
    }
  };

  // Sincronización PULL desde el Microservicio
  const handleSincronizarMicroservicio = async () => {
    setSyncing(true);
    try {
      const res = await api.sincronizarBuzonBuet(token!);
      if (res.exitoso) {
        Swal.fire({
          icon: 'success',
          title: 'Sincronización BUET Exitosa',
          html: `
            <p class="text-sm text-gray-700">${res.mensaje}</p>
            <div class="mt-3 p-3 bg-gray-50 rounded text-xs text-left">
              <strong>Total procesados:</strong> ${res.totalDescargados}<br/>
              <strong>Empresas:</strong> ${res.empresasProcesadas}<br/>
              <strong>Vacantes:</strong> ${res.vacantesProcesadas}<br/>
              <strong>Buscadores:</strong> ${res.solicitantesProcesados}
            </div>
          `,
          confirmButtonColor: '#15803d'
        });
        loadData();
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Aviso de Conexión Microservicio',
          html: `
            <p class="text-sm text-gray-700 font-semibold">${res.mensaje}</p>
            ${res.detalles && res.detalles.length > 0 ? `
              <div class="mt-3 p-2 bg-amber-50 text-amber-900 border border-amber-200 rounded text-xs text-left max-h-40 overflow-y-auto">
                ${res.detalles.map((d: string) => `<div>• ${d}</div>`).join('')}
              </div>
            ` : ''}
          `,
          confirmButtonColor: '#d97706'
        });
      }
    } catch (err: any) {
      console.error("Error al sincronizar con microservicio:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error de Sincronización',
        text: err?.message || 'No fue posible completar la comunicación con el microservicio BUET.',
        confirmButtonColor: '#b91c1c'
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateStatus = async (id: number, estatus: 'Aprobado' | 'Rechazado') => {
    const isApprove = estatus === 'Aprobado';
    const confirm = await Swal.fire({
      title: `¿${isApprove ? 'Aprobar' : 'Rechazar'} registro?`,
      text: `Se marcará este registro como ${estatus.toUpperCase()} en la base de datos de SIVILAB.`,
      icon: isApprove ? 'question' : 'warning',
      showCancelButton: true,
      confirmButtonText: isApprove ? 'Sí, Aprobar' : 'Sí, Rechazar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: isApprove ? '#15803d' : '#b91c1c'
    });

    if (!confirm.isConfirmed) return;

    try {
      if (activeTab === 'empresas') {
        await api.updateBuzonEmpresa(token!, id, estatus);
      } else if (activeTab === 'vacantes') {
        await api.updateBuzonVacante(token!, id, estatus);
      } else if (activeTab === 'solicitantes') {
        await api.updateBuzonSolicitante(token!, id, estatus);
      }

      Swal.fire({
        icon: 'success',
        title: 'Estatus Actualizado',
        text: `El registro #${id} ha sido ${estatus.toLowerCase()} exitosamente.`,
        timer: 1800,
        showConfirmButton: false
      });
      loadData();
    } catch (err: any) {
      console.error("Error actualizando estatus:", err);
      Swal.fire('Error', 'No se pudo actualizar el estatus en base de datos', 'error');
    }
  };

  // Filtrado de items
  const currentItems = useMemo(() => {
    let list: ItemPendiente[] = [];
    if (activeTab === 'empresas') list = empresas;
    else if (activeTab === 'vacantes') list = vacantes;
    else if (activeTab === 'solicitantes') list = solicitantes;

    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter(i => 
      i.referencia?.toLowerCase().includes(term) ||
      i.id.toString().includes(term) ||
      i.idBue.toString().includes(term)
    );
  }, [activeTab, empresas, vacantes, solicitantes, searchTerm]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Payload copiado al portapapeles',
      showConfirmButton: false,
      timer: 1500
    });
  };

  const parseJsonSafe = (raw: string) => {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Encabezado Principal */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
                <Inbox className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-800">Buzón BUET</h1>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Bolsa Única de Empleo del Trabajo
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">
                  Recepción, descarga y validación de entidades intermediadas por el Microservicio BUET.
                </p>
              </div>
            </div>

            {/* Botón de Sincronización con Microservicio */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleSincronizarMicroservicio}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                title="Descargar datos pendientes desde el Microservicio BUET"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Descargando...' : 'Sincronizar con Microservicio BUET'}</span>
              </button>
            </div>
          </div>

          {/* Tarjeta de Información de Conectividad Servicio a Servicio */}
          <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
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
              <div>
                <span className="font-semibold text-slate-500 block">Seguridad Máquina a Máquina:</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Token Servicio a Servicio Activo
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

        {/* Barra de Filtros y Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            {/* Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => { setActiveTab('empresas'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'empresas' 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Empresas</span>
                {empresas.length > 0 && (
                  <span className="ml-1 text-xs px-2 py-0.2 rounded-full bg-slate-200 text-slate-700 font-bold">
                    {empresas.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => { setActiveTab('vacantes'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'vacantes' 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>Vacantes</span>
                {vacantes.length > 0 && (
                  <span className="ml-1 text-xs px-2 py-0.2 rounded-full bg-slate-200 text-slate-700 font-bold">
                    {vacantes.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => { setActiveTab('solicitantes'); setSearchTerm(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'solicitantes' 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Buscadores</span>
                {solicitantes.length > 0 && (
                  <span className="ml-1 text-xs px-2 py-0.2 rounded-full bg-slate-200 text-slate-700 font-bold">
                    {solicitantes.length}
                  </span>
                )}
              </button>
            </div>

            {/* Búsqueda y Refrescar */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por referencia o ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent w-60"
                />
              </div>

              <button
                onClick={loadData}
                disabled={loading}
                className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 transition-colors"
                title="Recargar bandeja actual"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Tabla de Registros */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600 mb-3" />
              <p className="text-sm font-medium">Consultando registros del buzón...</p>
            </div>
          ) : currentItems.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Inbox className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-base font-semibold text-slate-700">No hay registros pendientes</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Todos los elementos de {activeTab} han sido procesados, o aún no se han descargado nuevos registros desde el Microservicio BUET.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4">ID SIVILAB</th>
                    <th className="px-6 py-4">ID BUET</th>
                    <th className="px-6 py-4">Referencia Principal</th>
                    <th className="px-6 py-4">Estatus</th>
                    <th className="px-6 py-4 text-center">Payload JSON</th>
                    <th className="px-6 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono font-semibold text-slate-800">
                        #{item.id}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-600">
                        #{item.idBue}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {item.referencia || <span className="text-slate-400 italic">Sin referencia</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.estatus === 'Pendiente'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : item.estatus === 'Aprobado'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}>
                          {item.estatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => setModalItem(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                        >
                          <Code className="w-3.5 h-3.5 text-slate-500" />
                          <span>Ver Payload</span>
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleUpdateStatus(item.id, 'Aprobado')}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                            title="Aprobar e integrar a SIVILAB"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aprobar</span>
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(item.id, 'Rechazado')}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                            title="Rechazar registro"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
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

      </div>

      {/* Modal para Visualizar Payload JSON */}
      {modalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header del Modal */}
            <div className="p-4 px-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-base">
                  Payload JSON - {activeTab.toUpperCase()} #{modalItem.id} (BUET #{modalItem.idBue})
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(modalItem.jsonData)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                  title="Copiar JSON"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </button>
                <button
                  onClick={() => setModalItem(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Contenido JSON con formato */}
            <div className="p-6 overflow-y-auto flex-1 font-mono text-xs bg-slate-950 text-emerald-400">
              <pre className="whitespace-pre-wrap break-words">
                {(() => {
                  const parsed = parseJsonSafe(modalItem.jsonData);
                  return parsed ? JSON.stringify(parsed, null, 2) : modalItem.jsonData;
                })()}
              </pre>
            </div>

            {/* Footer */}
            <div className="p-4 px-6 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Referencia: <strong className="text-slate-700">{modalItem.referencia || 'N/A'}</strong>
              </span>
              <button
                onClick={() => setModalItem(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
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
