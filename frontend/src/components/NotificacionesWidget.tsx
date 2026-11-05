import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Bell, Check, ExternalLink, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Link, useNavigate } from 'react-router-dom';

export function NotificacionesWidget() {
  const { token, userType, activeRole, setActiveRole, userInfo, palette, setConsejeroTab } = useAppContext();
  const [notificaciones, setNotificaciones] = useState<any[]>([]);
  const [resumen, setResumen] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const isJade = palette === 'jade';

  const isInternal = Boolean(
    token &&
    (userType === 'INTERNAL' ||
      activeRole === 'CONSEJERO' ||
      activeRole === 'ADMIN' ||
      activeRole === 'CALL_CENTER' ||
      activeRole === 'ESTADISTICA' ||
      (userInfo?.rol && userInfo.rol !== 'BUSCADOR' && userInfo.rol !== 'EMPRESA'))
  );

  useEffect(() => {
    if (token && isInternal) {
      fetchData();
      // Poll every 30 seconds
      const interval = setInterval(fetchData, 30000);
      return () => clearInterval(interval);
    }
  }, [token, isInternal]);

  const fetchData = async () => {
    try {
      const [notifsRes, resumenRes] = await Promise.allSettled([
        api.getNotificacionesConsejero(token),
        api.getNotificacionesResumen(token)
      ]);

      if (notifsRes.status === 'fulfilled' && Array.isArray(notifsRes.value)) {
        setNotificaciones(notifsRes.value);
      }
      if (resumenRes.status === 'fulfilled' && resumenRes.value) {
        setResumen(resumenRes.value);
      }
    } catch (err) {
      console.error('Error fetching notificaciones/resumen:', err);
    }
  };

  const markAsRead = async (id: number) => {
    try {
      await api.markNotificacionLeida(token, id);
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.markTodasNotificacionesLeidas(token);
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleOpenReminderModal = () => {
    setIsOpen(false);
    window.dispatchEvent(new CustomEvent('sivilab_open_notificaciones_reminder'));
  };

  const handleGoToNotificacionesTab = () => {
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

  const handleGoToChat = () => {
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

  if (!isInternal) return null;

  const unreadDirectCount = notificaciones.filter(n => !n.leida).length;
  const totalAlertas = (resumen?.totalAlertas ?? 0) + unreadDirectCount;

  return (
    <div className="relative">
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center"
        title="Centro de notificaciones y alertas"
      >
        <Bell className="w-5 h-5 drop-shadow-xs" />
        {totalAlertas > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-black flex items-center justify-center rounded-full shadow-md border-2 border-white animate-pulse">
            {totalAlertas > 99 ? '99+' : totalAlertas}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2.5 w-84 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-fade-in">
          {/* Header con gradiente temático */}
          <div className={`p-4 text-white flex justify-between items-center transition-colors duration-300 ${
            isJade
              ? 'bg-gradient-to-r from-[#009887] to-[#005e54]'
              : 'bg-gradient-to-r from-[#bc955c] to-[#876534]'
          }`}>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-white/20">
                <Bell className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm leading-tight">Notificaciones</h3>
                <span className="text-[10px] text-white/80 font-medium">Bandeja y alertas prioritarias</span>
              </div>
            </div>
            <span className="bg-white/25 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide border border-white/20">
              {totalAlertas} pendientes
            </span>
          </div>

          {/* Banner de Acceso al Recordatorio Completo */}
          <div className="p-3 bg-amber-50/70 border-b border-amber-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-[11px] font-bold text-amber-900 leading-tight">
                Tienes alertas del sistema por atender
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenReminderModal}
              className="text-[11px] font-extrabold text-[#009887] hover:underline hover:text-[#005e54] whitespace-nowrap cursor-pointer"
            >
              Ver Recordatorio
            </button>
          </div>
          
          {/* Lista de Notificaciones Directas */}
          {unreadDirectCount > 0 && (
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-600">
                {unreadDirectCount} {unreadDirectCount === 1 ? 'aviso no leído' : 'avisos no leídos'}
              </span>
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] font-extrabold text-[#009887] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Marcar todos como leídos
              </button>
            </div>
          )}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notificaciones.length === 0 ? (
              <div className="text-center text-slate-500 py-8 px-4">
                <p className="text-xs font-medium">No tienes notificaciones directas recientes.</p>
                <p className="text-[10px] text-slate-400 mt-1">Las postulaciones y avisos de candidatos aparecerán aquí.</p>
              </div>
            ) : (
              notificaciones.map(notif => (
                <div key={notif.id} className={'p-3.5 transition-colors hover:bg-slate-50 ' + (!notif.leida ? 'bg-indigo-50/40' : '')}>
                  <p className="text-xs text-slate-800 mb-2 leading-relaxed font-medium">{notif.mensaje}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-semibold">
                      {new Date(notif.fecha).toLocaleString()}
                    </span>
                    <div className="flex items-center gap-2">
                      {notif.enlace && (
                        <Link
                          to={notif.enlace}
                          className="text-[#009887] hover:underline text-[11px] font-bold flex items-center gap-1"
                          onClick={() => setIsOpen(false)}
                        >
                          <ExternalLink className="w-3 h-3" /> Ver
                        </Link>
                      )}
                      {!notif.leida && (
                        <button 
                          onClick={() => markAsRead(notif.id)}
                          className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Marcar como atendida"
                        >
                          <Check className="w-3 h-3" /> Leída
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer con llamada a la acción */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleGoToChat}
              className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            >
              <span>💬 Chat Consejeros</span>
            </button>
            <button
              type="button"
              onClick={handleGoToNotificacionesTab}
              className={`py-2 px-3 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                isJade
                  ? 'bg-[#009887] hover:bg-[#008272]'
                  : 'bg-[#bc955c] hover:bg-[#a8824b]'
              }`}
            >
              <span>Alertas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
