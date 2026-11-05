import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  Users,
  User,
  Sparkles,
  RefreshCw,
  Search,
  Check,
  CheckCheck,
  Clock,
  AlertTriangle,
  Lightbulb,
  Award,
  Briefcase,
  HelpCircle,
  Hash,
  ChevronRight,
  Filter,
  Smile,
  Reply,
  X
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { toast } from 'sonner';

interface MensajeChat {
  id: number;
  remitenteId: number;
  remitenteNombre: string;
  remitenteUserName: string;
  remitenteRol?: string;
  destinatarioId?: number | null;
  destinatarioNombre?: string;
  asunto?: string;
  mensaje: string;
  leido: boolean;
  fechaRegistro: string;
  esMio?: boolean;
}

interface ConsejeroItem {
  cveUser: number;
  nombre: string;
  userName: string;
  email?: string;
  rol?: string;
  cveUnOperativa?: number;
  mensajesNoLeidos?: number;
}

export function ChatInternoConsejeros() {
  const { token, userInfo, palette } = useAppContext();
  const isJade = palette === 'jade';

  const [activeChatType, setActiveChatType] = useState<'GENERAL' | 'DIRECTO'>('GENERAL');
  const [selectedConsejero, setSelectedConsejero] = useState<ConsejeroItem | null>(null);
  const [consejerosList, setConsejerosList] = useState<ConsejeroItem[]>([]);
  const [searchConsejero, setSearchConsejero] = useState('');

  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);
  const [isLoadingMensajes, setIsLoadingMensajes] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [inputMensaje, setInputMensaje] = useState('');
  const [asuntoSeleccionado, setAsuntoSeleccionado] = useState<string>('GENERAL');
  const [filtroCanalAsunto, setFiltroCanalAsunto] = useState<string>('ALL');
  const [replyToMensaje, setReplyToMensaje] = useState<MensajeChat | null>(null);

  const [totalNoLeidos, setTotalNoLeidos] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const pollingIntervalRef = useRef<any>(null);

  const myUserId = userInfo?.id || userInfo?.cveUser || 0;

  // Cargar lista de consejeros para el directorio
  const loadConsejeros = async () => {
    if (!token) return;
    try {
      const data = await api.getChatConsejeros(token);
      if (Array.isArray(data)) {
        setConsejerosList(data);
        const unreadSum = data.reduce((acc, curr) => acc + (curr.mensajesNoLeidos || 0), 0);
        setTotalNoLeidos(unreadSum);
      }
    } catch (err) {
      console.warn('[ChatInterno] Error al listar consejeros:', err);
    }
  };

  // Cargar mensajes según el canal seleccionado
  const loadMensajes = async (silencioso = false) => {
    if (!token) return;
    if (!silencioso) setIsLoadingMensajes(true);
    try {
      const destId = activeChatType === 'DIRECTO' && selectedConsejero ? selectedConsejero.cveUser : undefined;
      const canalParam = activeChatType === 'GENERAL' && filtroCanalAsunto !== 'ALL' ? filtroCanalAsunto : undefined;

      const data = await api.getChatMensajes(token, {
        destinatarioId: destId,
        canal: canalParam,
        top: 150
      });

      if (Array.isArray(data)) {
        setMensajes(data);

        // Si es chat directo, marcar como leídos los mensajes que recibí
        if (activeChatType === 'DIRECTO' && selectedConsejero) {
          api.markChatConversacionLeida(token, selectedConsejero.cveUser).catch(() => {});
          // Actualizar contador local del consejero seleccionado
          setConsejerosList(prev => prev.map(c => 
            c.cveUser === selectedConsejero.cveUser ? { ...c, mensajesNoLeidos: 0 } : c
          ));
        }
      }
    } catch (err) {
      console.error('[ChatInterno] Error al cargar mensajes:', err);
    } finally {
      if (!silencioso) setIsLoadingMensajes(false);
    }
  };

  // Efecto inicial y al cambiar de chat
  useEffect(() => {
    loadConsejeros();
    loadMensajes();
    // Al acceder al chat, marcar las notificaciones de chat acumuladas como leídas
    if (token) {
      api.markTodasNotificacionesLeidas(token).catch(() => {});
    }
  }, [activeChatType, selectedConsejero, filtroCanalAsunto]);

  // Polling automático cada 6 segundos para tiempo real / desfasado
  useEffect(() => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);

    pollingIntervalRef.current = setInterval(() => {
      loadMensajes(true);
      loadConsejeros();
    }, 6000);

    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [activeChatType, selectedConsejero, filtroCanalAsunto]);

  // Scroll automático al último mensaje
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes]);

  // Enviar un mensaje
  const handleEnviarMensaje = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMensaje.trim() || isSending) return;

    let textoFinal = inputMensaje.trim();
    if (replyToMensaje) {
      textoFinal = `💬 [En respuesta a ${replyToMensaje.remitenteNombre}]: "${replyToMensaje.mensaje.slice(0, 80)}${replyToMensaje.mensaje.length > 80 ? '...' : ''}"\n\n${textoFinal}`;
    }

    setIsSending(true);
    try {
      const destId = activeChatType === 'DIRECTO' && selectedConsejero ? selectedConsejero.cveUser : undefined;

      const nuevoMsg = await api.sendChatMensaje(token, {
        destinatarioId: destId,
        asunto: asuntoSeleccionado,
        mensaje: textoFinal
      });

      setInputMensaje('');
      setReplyToMensaje(null);
      if (nuevoMsg) {
        setMensajes(prev => [...prev, nuevoMsg]);
      } else {
        loadMensajes(true);
      }
      loadConsejeros();
    } catch (err: any) {
      console.error('[ChatInterno] Error enviando mensaje:', err);
      toast.error(err?.message || 'Error al enviar el mensaje.');
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleEnviarMensaje();
    }
  };

  const addQuickEmoji = (emoji: string) => {
    setInputMensaje(prev => prev + emoji);
  };

  const filteredConsejeros = consejerosList.filter(c => 
    c.nombre.toLowerCase().includes(searchConsejero.toLowerCase()) ||
    c.userName.toLowerCase().includes(searchConsejero.toLowerCase()) ||
    (c.rol && c.rol.toLowerCase().includes(searchConsejero.toLowerCase()))
  );

  const getAsuntoBadge = (asunto?: string) => {
    switch (asunto) {
      case 'SISTEMA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200">💡 Sistema</span>;
      case 'CASOS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">🤝 Caso Candidato</span>;
      case 'URGENTE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">🚨 Urgente</span>;
      case 'METAS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-200">🎯 Desempeño</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">💬 General</span>;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row h-[720px] transition-all">
      {/* 1. BARRA LATERAL: CANALES Y CONSEJEROS */}
      <div className="w-full md:w-80 border-r border-slate-200 bg-slate-50/60 flex flex-col shrink-0">
        {/* Cabecera de la barra lateral */}
        <div className="p-4 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-xl text-white shadow-xs ${isJade ? 'bg-[#009887]' : 'bg-[#bc955c]'}`}>
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">
                  Chat de Consejeros
                </h3>
                <p className="text-[10px] text-slate-500">Comunicación y Retroalimentación</p>
              </div>
            </div>
            {totalNoLeidos > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse">
                {totalNoLeidos} nuevos
              </span>
            )}
          </div>

          {/* Selector de Canal General vs Directo */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setActiveChatType('GENERAL');
                setSelectedConsejero(null);
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeChatType === 'GENERAL'
                  ? 'bg-white text-slate-900 shadow-xs scale-[1.01]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Canal General</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveChatType('DIRECTO');
                if (!selectedConsejero && consejerosList.length > 0) {
                  setSelectedConsejero(consejerosList[0]);
                }
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeChatType === 'DIRECTO'
                  ? 'bg-white text-slate-900 shadow-xs scale-[1.01]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Mensajes 1 a 1</span>
            </button>
          </div>
        </div>

        {/* Contenido según el tipo de chat */}
        {activeChatType === 'GENERAL' ? (
          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-2">
              <span className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-[#009887]" />
                Canal General Institucional
              </span>
              <p className="text-xs text-slate-600 leading-relaxed">
                Espacio colaborativo compartido por todos los consejeros y supervisores para compartir avisos, solicitar apoyo en vacantes y reportar retroalimentación del sistema.
              </p>
            </div>

            {/* Filtros por Categoría */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                Filtrar por Tema / Asunto:
              </span>
              <div className="flex flex-col gap-1">
                {[
                  { id: 'ALL', label: 'Todos los Temas', icon: MessageSquare },
                  { id: 'SISTEMA', label: '💡 Retroalimentación del Sistema', icon: Lightbulb },
                  { id: 'CASOS', label: '🤝 Apoyo en Candidatos y Citas', icon: Briefcase },
                  { id: 'URGENTE', label: '🚨 Avisos Urgentes', icon: AlertTriangle },
                  { id: 'METAS', label: '🎯 Metas y Desempeño', icon: Award }
                ].map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFiltroCanalAsunto(cat.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                      filtroCanalAsunto === cat.id
                        ? isJade ? 'bg-[#009887]/15 text-[#009887] font-black' : 'bg-[#bc955c]/15 text-[#bc955c] font-black'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <span>{cat.label}</span>
                    {filtroCanalAsunto === cat.id && <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Buscador de consejeros */}
            <div className="p-3 border-b border-slate-200">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar consejero..."
                  value={searchConsejero}
                  onChange={(e) => setSearchConsejero(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#009887]"
                />
              </div>
            </div>

            {/* Directorio de contactos */}
            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {filteredConsejeros.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-medium">
                  No se encontraron consejeros activos.
                </div>
              ) : (
                filteredConsejeros.map(c => {
                  const isSelected = selectedConsejero?.cveUser === c.cveUser;
                  return (
                    <button
                      key={c.cveUser}
                      type="button"
                      onClick={() => setSelectedConsejero(c)}
                      className={`w-full p-3 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? isJade ? 'bg-[#009887]/10 border-l-4 border-[#009887]' : 'bg-[#bc955c]/10 border-l-4 border-[#bc955c]'
                          : 'hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0 ${
                          isSelected
                            ? isJade ? 'bg-[#009887]' : 'bg-[#bc955c]'
                            : 'bg-slate-400'
                        }`}>
                          {c.nombre.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{c.nombre}</p>
                          <p className="text-[10px] text-slate-500 truncate">{c.rol || 'Consejero'}</p>
                        </div>
                      </div>

                      {(c.mensajesNoLeidos ?? 0) > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black shrink-0 animate-pulse">
                          {c.mensajesNoLeidos}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. ÁREA PRINCIPAL: CONVERSACIÓN Y MENSAJES */}
      <div className="flex-1 flex flex-col bg-slate-100/50 overflow-hidden">
        {/* Cabecera del Chat */}
        <div className="p-4 border-b border-slate-200 bg-white flex items-center justify-between gap-4 shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-black shadow-xs ${
              isJade ? 'bg-[#009887]' : 'bg-[#bc955c]'
            }`}>
              {activeChatType === 'GENERAL' ? <Users className="w-5 h-5" /> : <User className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-extrabold text-slate-900 leading-tight">
                  {activeChatType === 'GENERAL'
                    ? 'Canal General de Consejeros'
                    : selectedConsejero?.nombre || 'Seleccione un Consejero'}
                </h4>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  En Vivo
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {activeChatType === 'GENERAL'
                  ? 'Coordinación y retroalimentación colectiva SIVILAB'
                  : `${selectedConsejero?.rol || 'Consejero SNE'} • ${selectedConsejero?.email || 'Mensaje Privado'}`}
              </p>
            </div>
          </div>

          {/* Botón de refrescar */}
          <button
            type="button"
            onClick={() => loadMensajes(false)}
            disabled={isLoadingMensajes}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            title="Actualizar mensajes"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingMensajes ? 'animate-spin text-[#009887]' : ''}`} />
          </button>
        </div>

        {/* Flujo de Mensajes */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
          {isLoadingMensajes && mensajes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#009887]" />
              <p className="text-xs font-semibold">Cargando conversación...</p>
            </div>
          ) : mensajes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center p-6 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-200/60 flex items-center justify-center text-slate-500">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h5 className="text-sm font-bold text-slate-700">No hay mensajes todavía</h5>
              <p className="text-xs max-w-sm text-slate-500">
                Sé el primero en dejar un mensaje, sugerencia o aviso para los demás consejeros.
              </p>
            </div>
          ) : (
            mensajes.map((m) => {
              const esMio = m.esMio || m.remitenteId === myUserId;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${esMio ? 'items-end' : 'items-start'} space-y-1 animate-fade-in`}
                >
                  {/* Encabezado del remitente (si no es mío) */}
                  {!esMio && (
                    <div className="flex items-center gap-1.5 px-1 text-[11px] text-slate-500 font-bold">
                      <span className="text-slate-800">{m.remitenteNombre}</span>
                      <span className="text-[10px] text-slate-400">({m.remitenteRol || 'Consejero'})</span>
                    </div>
                  )}

                  {/* Burbuja del mensaje */}
                  <div
                    className={`relative max-w-[85%] sm:max-w-[70%] p-3.5 rounded-2xl shadow-xs transition-all group ${
                      esMio
                        ? isJade
                          ? 'bg-[#009887] text-white rounded-br-none'
                          : 'bg-[#bc955c] text-white rounded-br-none'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                    }`}
                  >
                    {/* Badge de Asunto / Tema */}
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      {getAsuntoBadge(m.asunto)}
                      <span className={`text-[10px] font-semibold ${esMio ? 'text-white/80' : 'text-slate-400'}`}>
                        {m.fechaRegistro ? new Date(m.fechaRegistro).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>

                    {/* Contenido del texto */}
                    <p className="text-xs leading-relaxed whitespace-pre-wrap font-medium break-words">
                      {m.mensaje}
                    </p>

                    {/* Botón flotante para citar/responder */}
                    <button
                      type="button"
                      onClick={() => setReplyToMensaje(m)}
                      className={`absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${
                        esMio ? 'hover:bg-white/20 text-white' : 'hover:bg-slate-100 text-slate-500'
                      }`}
                      title="Responder a este mensaje"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Estado de lectura y fecha abajo */}
                  <div className="flex items-center gap-1 px-1 text-[10px] text-slate-400">
                    <span>
                      {m.fechaRegistro ? new Date(m.fechaRegistro).toLocaleDateString([], { day: '2-digit', month: 'short' }) : ''}
                    </span>
                    {esMio && (
                      <span title={m.leido ? 'Leído' : 'Entregado'}>
                        {m.leido ? (
                          <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 3. INPUT Y CONTROLES DE ENVÍO */}
        <div className="p-3 sm:p-4 bg-white border-t border-slate-200 shrink-0 space-y-2">
          {/* Respuesta citada (si existe) */}
          {replyToMensaje && (
            <div className="flex items-center justify-between gap-2 p-2 bg-slate-50 rounded-lg border-l-4 border-[#009887] text-xs">
              <div className="flex items-center gap-2 truncate">
                <Reply className="w-3.5 h-3.5 text-[#009887] shrink-0" />
                <span className="font-bold text-slate-700 shrink-0">Respondiendo a {replyToMensaje.remitenteNombre}:</span>
                <span className="text-slate-500 truncate">"{replyToMensaje.mensaje}"</span>
              </div>
              <button
                type="button"
                onClick={() => setReplyToMensaje(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Barra de etiquetas y Emojis rápidos */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-[10px] font-black uppercase text-slate-400 mr-1">Etiqueta:</span>
              {[
                { id: 'GENERAL', label: 'General' },
                { id: 'SISTEMA', label: '💡 Sistema' },
                { id: 'CASOS', label: '🤝 Candidato' },
                { id: 'URGENTE', label: '🚨 Urgente' },
                { id: 'METAS', label: '🎯 Metas' }
              ].map(as => (
                <button
                  key={as.id}
                  type="button"
                  onClick={() => setAsuntoSeleccionado(as.id)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    asuntoSeleccionado === as.id
                      ? isJade ? 'bg-[#009887] text-white shadow-xs' : 'bg-[#bc955c] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {as.label}
                </button>
              ))}
            </div>

            {/* Emojis rápidos */}
            <div className="flex items-center gap-1 text-sm text-slate-500">
              {['👍', '💡', '👏', '⚠️', '✅'].map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => addQuickEmoji(emoji)}
                  className="hover:scale-125 transition-transform p-0.5 cursor-pointer"
                  title={`Insertar ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Formulario de texto y botón enviar */}
          <form onSubmit={handleEnviarMensaje} className="flex items-end gap-2">
            <textarea
              value={inputMensaje}
              onChange={(e) => setInputMensaje(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                activeChatType === 'GENERAL'
                  ? 'Escribe un mensaje o retroalimentación para los consejeros (Enter para enviar)...'
                  : `Escribe un mensaje privado para ${selectedConsejero?.nombre || 'el consejero'}...`
              }
              rows={2}
              className="flex-1 p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#009887] focus:bg-white resize-none transition-all leading-relaxed"
            />

            <button
              type="submit"
              disabled={!inputMensaje.trim() || isSending}
              className={`p-3 rounded-xl text-white font-bold transition-all shadow-md cursor-pointer flex items-center justify-center shrink-0 ${
                !inputMensaje.trim() || isSending
                  ? 'bg-slate-300 text-white cursor-not-allowed shadow-none'
                  : isJade
                    ? 'bg-[#009887] hover:bg-[#008272] hover:scale-105 shadow-[#009887]/30'
                    : 'bg-[#bc955c] hover:bg-[#a8824b] hover:scale-105 shadow-[#bc955c]/30'
              }`}
              title="Enviar mensaje (Enter)"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
