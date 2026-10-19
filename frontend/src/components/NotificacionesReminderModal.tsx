import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Send,
  Briefcase,
  ExternalLink,
  ChevronRight,
  X,
  FileText,
  Activity,
  Sparkles
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';

interface ReminderSummary {
  citasVencidas: number;
  postulacionesSinSeg: number;
  ofertasSinPostulantes: number;
  psicometriaCount: number;
  notificacionesNoLeidas: number;
  totalAlertas: number;
  esAdmin?: boolean;
}

export function NotificacionesReminderModal() {
  const {
    token,
    userInfo,
    activeRole,
    setActiveRole,
    palette,
    userType,
    setConsejeroTab
  } = useAppContext();

  const isJade = palette === 'jade';
  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [resumen, setResumen] = useState<ReminderSummary | null>(null);
  const [directNotifs, setDirectNotifs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dontShowAgainSession, setDontShowAgainSession] = useState(false);

  // Determinar si el usuario es de tipo operativo/interno (consejeros, admins, call center, etc.)
  const isInternalUser = Boolean(
    token &&
    (userType === 'INTERNAL' ||
      activeRole === 'CONSEJERO' ||
      activeRole === 'ADMIN' ||
      activeRole === 'CALL_CENTER' ||
      activeRole === 'ESTADISTICA' ||
      (userInfo?.rol && userInfo.rol !== 'BUSCADOR' && userInfo.rol !== 'EMPRESA'))
  );

  const checkAndLoadNotifications = async (forceShow = false) => {
    if (!token || !isInternalUser) return;

    // Si ya se descartó en esta sesión y no se fuerza, no volver a mostrar
    const dismissed = sessionStorage.getItem('sivilab_notif_reminder_dismissed');
    if (dismissed === 'true' && !forceShow) return;

    setIsLoading(true);
    try {
      // 1. Obtener resumen de alertas globales/personales del sistema
      const res = await api.getNotificacionesResumen(token);
      
      // 2. Obtener notificaciones directas (bandeja NotificacionConsejero)
      let notifsList: any[] = [];
      try {
        const notifs = await api.getNotificacionesConsejero(token);
        notifsList = Array.isArray(notifs) ? notifs : [];
        setDirectNotifs(notifsList);
      } catch (err) {
        console.warn('[NotificacionesReminder] Error cargando notificaciones directas:', err);
      }

      const unreadDirect = notifsList.filter(n => !n.leida).length;

      const summaryData: ReminderSummary = {
        citasVencidas: res?.citasVencidas ?? 0,
        postulacionesSinSeg: res?.postulacionesSinSeg ?? 0,
        ofertasSinPostulantes: res?.ofertasSinPostulantes ?? 0,
        psicometriaCount: res?.psicometriaCount ?? 0,
        notificacionesNoLeidas: unreadDirect,
        totalAlertas: (res?.totalAlertas ?? 0) + unreadDirect,
        esAdmin: res?.esAdmin
      };

      setResumen(summaryData);

      // Mostrar el recordatorio si tiene alertas o notificaciones pendientes, o si fue forzado
      if (summaryData.totalAlertas > 0 || forceShow) {
        setIsOpen(true);
      }
    } catch (err) {
      console.error('[NotificacionesReminder] Error al obtener resumen de recordatorio:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Verificar cuando el usuario se conecta (token presente y es usuario interno)
  useEffect(() => {
    if (token && isInternalUser) {
      // Pequeño retardo de cortesía de 800ms para permitir que la vista inicial termine de renderizar
      const timer = setTimeout(() => {
        checkAndLoadNotifications(false);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [token, isInternalUser]);

  // Escuchar eventos manuales para volver a abrir el recordatorio desde cualquier parte
  useEffect(() => {
    const handleOpenModal = () => {
      checkAndLoadNotifications(true);
    };

    window.addEventListener('sivilab_open_notificaciones_reminder', handleOpenModal);
    return () => window.removeEventListener('sivilab_open_notificaciones_reminder', handleOpenModal);
  }, [token, isInternalUser]);

  const handleClose = () => {
    if (dontShowAgainSession) {
      sessionStorage.setItem('sivilab_notif_reminder_dismissed', 'true');
    }
    setIsOpen(false);
  };

  const handleAtenderAhora = () => {
    if (dontShowAgainSession) {
      sessionStorage.setItem('sivilab_notif_reminder_dismissed', 'true');
    }
    setIsOpen(false);

    if (activeRole !== 'CONSEJERO') {
      setActiveRole('CONSEJERO');
    }

    if (setConsejeroTab) {
      setConsejeroTab('seguimiento');
    }

    window.dispatchEvent(new CustomEvent('sivilab_open_notificaciones_tab'));

    navigate('/consejero?tab=notificaciones');
  };

  const handleAbrirChat = () => {
    if (dontShowAgainSession) {
      sessionStorage.setItem('sivilab_notif_reminder_dismissed', 'true');
    }
    setIsOpen(false);

    if (activeRole !== 'CONSEJERO') {
      setActiveRole('CONSEJERO');
    }

    if (setConsejeroTab) {
      setConsejeroTab('seguimiento');
    }

    window.dispatchEvent(new CustomEvent('sivilab_open_notificaciones_tab'));

    navigate('/consejero?tab=notificaciones&subtab=chat');
  };

  if (!isOpen || !isInternalUser) return null;

  const totalPendientes = resumen?.totalAlertas ?? 0;
  const nombreUsuario = userInfo?.nombre || 'Consejero(a)';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-slate-900/65 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-white/20 overflow-hidden flex flex-col transition-all duration-300">
        {/* ENCABEZADO INSTITUCIONAL CON GRADIENTE */}
        <div className={`relative px-6 py-5 text-white flex items-start justify-between gap-4 transition-all duration-300 ${
          isJade
            ? 'bg-gradient-to-r from-[#009887] via-[#008272] to-[#005e54]'
            : 'bg-gradient-to-r from-[#bc955c] via-[#a8824b] to-[#876534]'
        }`}>
          {/* Acento decorativo institucional */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#c90166] via-[#d3c2b4] to-[#c90166]" />

          <div className="flex items-center gap-3.5">
            <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-white/15 border border-white/30 shadow-inner">
              <Bell className="w-6 h-6 text-white animate-bounce" />
              {totalPendientes > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-black shadow-md border-2 border-white animate-pulse">
                  {totalPendientes > 99 ? '99+' : totalPendientes}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-black/20 text-[#d3c2b4] border border-white/20">
                  SIVILAB • Recordatorio de Conexión
                </span>
                <span className="text-[10px] font-bold text-white/80 uppercase">
                  Atención Oportuna
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5 drop-shadow-sm">
                Recordatorio de Notificaciones
              </h2>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/20 transition-all cursor-pointer"
            title="Cerrar recordatorio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTENIDO PRINCIPAL */}
        <div className="p-6 space-y-5 bg-[#fafafc] max-h-[75vh] overflow-y-auto">
          {/* Mensaje de bienvenida y advertencia institucional */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs flex items-start gap-3.5">
            <div className={`p-2.5 rounded-xl shrink-0 ${
              isJade ? 'bg-[#009887]/10 text-[#009887]' : 'bg-[#bc955c]/10 text-[#bc955c]'
            }`}>
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-slate-900">
                ¡Hola, <span className="text-[#009887]">{nombreUsuario}</span>!
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Al conectarte a la plataforma, el sistema ha detectado tareas y notificaciones prioritarias pendientes que <strong className="text-rose-600 font-bold">deben ser atendidas</strong> para garantizar el seguimiento oportuno a las personas buscadoras de empleo y empresas del Servicio Nacional de Empleo.
              </p>
            </div>
          </div>

          {/* TARJETAS DE CONTEO Y DESGLOSE DE PENDIENTES */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Resumen de Pendientes Requeridos
              </span>
              <span className="text-xs font-bold text-slate-500">
                Total: <strong className="text-rose-600 font-black">{totalPendientes}</strong> alertas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Citas Vencidas */}
              <div className="p-3.5 rounded-xl bg-white border border-rose-200/80 shadow-xs flex items-center justify-between hover:border-rose-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Citas Vencidas</h4>
                    <p className="text-[11px] text-slate-500">Sin registro de atención</p>
                  </div>
                </div>
                <span className={`text-base font-black px-2.5 py-1 rounded-lg ${
                  (resumen?.citasVencidas ?? 0) > 0 ? 'bg-rose-100 text-rose-700 font-black' : 'bg-slate-100 text-slate-500'
                }`}>
                  {resumen?.citasVencidas ?? 0}
                </span>
              </div>

              {/* Postulaciones sin seguimiento */}
              <div className="p-3.5 rounded-xl bg-white border border-amber-200/80 shadow-xs flex items-center justify-between hover:border-amber-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Postulaciones Sin Seguimiento</h4>
                    <p className="text-[11px] text-slate-500">&gt; 5 días sin resultado</p>
                  </div>
                </div>
                <span className={`text-base font-black px-2.5 py-1 rounded-lg ${
                  (resumen?.postulacionesSinSeg ?? 0) > 0 ? 'bg-amber-100 text-amber-700 font-black' : 'bg-slate-100 text-slate-500'
                }`}>
                  {resumen?.postulacionesSinSeg ?? 0}
                </span>
              </div>

              {/* Ofertas sin postulantes */}
              <div className="p-3.5 rounded-xl bg-white border border-blue-200/80 shadow-xs flex items-center justify-between hover:border-blue-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Ofertas Sin Postulantes</h4>
                    <p className="text-[11px] text-slate-500">Vacantes activas por vincular</p>
                  </div>
                </div>
                <span className={`text-base font-black px-2.5 py-1 rounded-lg ${
                  (resumen?.ofertasSinPostulantes ?? 0) > 0 ? 'bg-blue-100 text-blue-700 font-black' : 'bg-slate-100 text-slate-500'
                }`}>
                  {resumen?.ofertasSinPostulantes ?? 0}
                </span>
              </div>

              {/* Notificaciones directas */}
              <div className="p-3.5 rounded-xl bg-white border border-indigo-200/80 shadow-xs flex items-center justify-between hover:border-indigo-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Avisos Directos</h4>
                    <p className="text-[11px] text-slate-500">Postulaciones y mensajes nuevos</p>
                  </div>
                </div>
                <span className={`text-base font-black px-2.5 py-1 rounded-lg ${
                  (resumen?.notificacionesNoLeidas ?? 0) > 0 ? 'bg-indigo-100 text-indigo-700 font-black' : 'bg-slate-100 text-slate-500'
                }`}>
                  {resumen?.notificacionesNoLeidas ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* LISTA DE NOTIFICACIONES DIRECTAS RECIENTES (SI EXISTEN) */}
          {directNotifs.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
                  Últimos Avisos Registrados
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  {directNotifs.slice(0, 3).length} más recientes
                </span>
              </div>

              <div className="divide-y divide-slate-100 max-h-36 overflow-y-auto">
                {directNotifs.slice(0, 3).map((notif: any) => (
                  <div key={notif.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="text-slate-800 font-medium line-clamp-2">
                        {notif.mensaje}
                      </p>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {notif.fecha ? new Date(notif.fecha).toLocaleString() : ''}
                      </span>
                    </div>
                    {!notif.leida && (
                      <span className="shrink-0 px-1.5 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-bold rounded">
                        Nuevo
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Checkbox de sesión */}
          <div className="flex items-center gap-2 pt-1 text-xs text-slate-600">
            <input
              type="checkbox"
              id="dontShowSession"
              checked={dontShowAgainSession}
              onChange={(e) => setDontShowAgainSession(e.target.checked)}
              className="w-4 h-4 rounded text-[#009887] focus:ring-[#009887] border-slate-300 cursor-pointer"
            />
            <label htmlFor="dontShowSession" className="cursor-pointer select-none">
              No volver a mostrar este recordatorio durante la sesión actual
            </label>
          </div>
        </div>

        {/* BOTONES DE ACCIÓN */}
        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:text-slate-800 hover:bg-slate-100 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Más tarde
            </button>
            <button
              type="button"
              onClick={handleAbrirChat}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>💬 Chat Consejeros</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleAtenderAhora}
            className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-white font-extrabold text-xs uppercase tracking-wider shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
              isJade
                ? 'bg-gradient-to-r from-[#009887] via-[#008272] to-[#c90166] hover:scale-[1.02] shadow-[#009887]/25'
                : 'bg-gradient-to-r from-[#bc955c] via-[#a8824b] to-[#c90166] hover:scale-[1.02] shadow-[#bc955c]/25'
            }`}
          >
            <span>Atender Notificaciones Ahora</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
