import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Bell, Check, ExternalLink } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Link } from 'react-router-dom';

export function NotificacionesWidget() {
  const { token, userType } = useAppContext();
  const [notificaciones, setNotificaciones] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (token && userType === 'INTERNAL') {
      fetchNotificaciones();
      // Poll every 30 seconds
      const interval = setInterval(fetchNotificaciones, 30000);
      return () => clearInterval(interval);
    }
  }, [token, userType]);

  const fetchNotificaciones = async () => {
    try {
      const res = await api.getNotificacionesConsejero(token);
      setNotificaciones(res || []);
    } catch (err) {
      console.error('Error fetching notificaciones:', err);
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

  if (userType !== 'INTERNAL') return null;

  const unreadCount = notificaciones.filter(n => !n.leida).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-slate-600 hover:text-[#235b4e] hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-2xl border border-slate-200 z-50 overflow-hidden">
          <div className="bg-[#235b4e] text-white p-3 flex justify-between items-center">
            <h3 className="font-bold text-sm">Notificaciones</h3>
            <span className="bg-white/20 px-2 py-0.5 rounded text-xs">{unreadCount} nuevas</span>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notificaciones.length === 0 ? (
              <p className="text-center text-slate-500 py-6 text-sm">No tienes notificaciones recientes.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notificaciones.map(notif => (
                  <div key={notif.id} className={'p-3 transition-colors hover:bg-slate-50 ' + (!notif.leida ? 'bg-indigo-50/50' : '')}>
                    <p className="text-sm text-slate-800 mb-2">{notif.mensaje}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-500 font-medium">
                        {new Date(notif.fecha).toLocaleString()}
                      </span>
                      <div className="flex gap-2">
                        {notif.enlace && (
                          <Link to={notif.enlace} className="text-[#235b4e] hover:underline text-xs flex items-center gap-1" onClick={() => setIsOpen(false)}>
                            <ExternalLink className="w-3 h-3" /> Ver
                          </Link>
                        )}
                        {!notif.leida && (
                          <button 
                            onClick={() => markAsRead(notif.id)}
                            className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 p-1 rounded transition-colors"
                            title="Marcar como leída"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

