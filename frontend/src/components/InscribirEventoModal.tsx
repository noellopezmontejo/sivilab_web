import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Search, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../services/api';
import Swal from 'sweetalert2';

interface InscribirEventoInlineProps {
  token: string;
  buscadorId: number;
  hasActiveSession: boolean;
}

export default function InscribirEventoInline({ token, buscadorId, hasActiveSession }: InscribirEventoInlineProps) {
  const [eventos, setEventos] = useState<any[]>([]);
  const [unidades, setUnidades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filtroOficina, setFiltroOficina] = useState<string>('');
  const [filtroEstatus, setFiltroEstatus] = useState<'todos' | 'vigentes' | 'concluidos'>('todos');
  const getCurrentMonth = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };
  const [filtroFecha, setFiltroFecha] = useState<string>(getCurrentMonth());

  const getEventoImgUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('blob:')) return url;
    if (url.includes('localhost:5128')) {
      return url.replace('http://localhost:5128', api.assetsUrl);
    }
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${api.assetsUrl}${cleanPath}`;
  };

  const isEventoVigente = (fechaEventoStr?: string) => {
    if (!fechaEventoStr) return false;
    const evtDate = new Date(fechaEventoStr);
    evtDate.setHours(23, 59, 59, 999);
    return evtDate.getTime() >= Date.now();
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [data, unds] = await Promise.all([
          api.getEventos(token, false), // false para obtener todos (vigentes y concluidos)
          api.getUnidadesOperativas(token).catch(() => [])
        ]);
        setEventos(data || []);
        setUnidades(unds || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  const handleInscribir = async (evento: any) => {
    try {
      await api.inscribirBuscadorEvento(token, evento.cveEvento, buscadorId);
      Swal.fire({
        title: '¡Inscripción Exitosa!',
        text: `El candidato ha sido inscrito a ${evento.descripcion}.`,
        icon: 'success',
        confirmButtonColor: '#10b981'
      });
    } catch (err: any) {
      Swal.fire('Atención', err.message || 'Error al inscribir al candidato.', 'warning');
    }
  };

  const filteredEventos = eventos.filter(e => {
    let match = true;
    if (filtroOficina) {
      if (e.cveUnOperativa?.toString() !== filtroOficina) match = false;
    }
    if (filtroFecha) {
      const eDate = e.fechaEvento ? e.fechaEvento.split('T')[0] : '';
      if (!eDate.startsWith(filtroFecha)) match = false;
    }
    if (filtroEstatus === 'vigentes' && !isEventoVigente(e.fechaEvento)) {
      match = false;
    }
    if (filtroEstatus === 'concluidos' && isEventoVigente(e.fechaEvento)) {
      match = false;
    }
    return match;
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden w-full animate-fade-in">
      <div className="p-6 bg-slate-50 border-b border-slate-200">
        <h3 className="text-lg font-bold text-[#235b4e] uppercase tracking-wider flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#bc955c]" />
          Eventos y Ferias de Empleo
        </h3>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Inscribe al candidato en ferias de empleo o talleres presenciales/virtuales.
        </p>
      </div>

      <div className="p-6 bg-white">
        {!hasActiveSession && (
          <div className="mb-6 p-4 bg-amber-50 text-amber-800 rounded-lg text-sm border border-amber-200 font-semibold flex items-start gap-2 shadow-sm">
            <span className="text-xl">⚠️</span> 
            <span>El candidato no cuenta con una sesión de atención activa (cita). Si la inscripción falla, asegúrate de registrar su cita primero.</span>
          </div>
        )}

        {/* Filtros */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#bc955c]" /> Oficina / Unidad Operativa
            </label>
            <select
              value={filtroOficina}
              onChange={(e) => setFiltroOficina(e.target.value)}
              className="w-full text-sm border-slate-200 rounded-lg focus:ring-[#235b4e] focus:border-[#235b4e] bg-white"
            >
              <option value="">Todas las Oficinas</option>
              {unidades.map(u => (
                <option key={u.id} value={u.id}>{u.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#bc955c]" /> Mes del Evento
            </label>
            <div className="relative">
              <input
                type="month"
                value={filtroFecha}
                onChange={(e) => setFiltroFecha(e.target.value)}
                className="w-full text-sm border-slate-200 rounded-lg focus:ring-[#235b4e] focus:border-[#235b4e] pr-8 bg-white"
              />
              {filtroFecha && (
                <button 
                  onClick={() => setFiltroFecha('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                  title="Limpiar mes"
                >
                  X
                </button>
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-[#bc955c]" /> Estado del Evento
            </label>
            <select
              value={filtroEstatus}
              onChange={(e) => setFiltroEstatus(e.target.value as any)}
              className="w-full text-sm border-slate-200 rounded-lg focus:ring-[#235b4e] focus:border-[#235b4e] bg-white"
            >
              <option value="todos">Todos los Estados</option>
              <option value="vigentes">Solo Vigentes</option>
              <option value="concluidos">Solo Concluidos</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
          </div>
        ) : filteredEventos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEventos.map(evento => {
              const vigente = isEventoVigente(evento.fechaEvento);
              const imgUrl = getEventoImgUrl(evento.imagenUrl);
              const unidad = unidades.find(u => u.id === evento.cveUnOperativa);

              return (
                <div 
                  key={evento.cveEvento} 
                  className="bg-white border border-slate-200 hover:border-[#bc955c]/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-md group"
                >
                  <div>
                    {/* Banner de Imagen ocupando todo el espacio */}
                    <div className="relative h-56 sm:h-64 w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                      {imgUrl ? (
                        <img 
                          src={imgUrl} 
                          alt={evento.descripcion} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 p-4">
                          <div className="w-12 h-12 rounded-xl bg-white shadow-xs flex items-center justify-center text-[#bc955c] mb-1.5 border border-slate-100">
                            <Calendar size={24} />
                          </div>
                          <span className="text-xs font-semibold text-slate-400">Sin imagen promocional</span>
                        </div>
                      )}

                      {/* Badge de Estatus Vigente / Concluido */}
                      <div className="absolute top-2.5 left-2.5 z-10">
                        {vigente ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/95 backdrop-blur-xs text-emerald-700 border border-emerald-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            Vigente
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/95 backdrop-blur-xs text-slate-600 border border-slate-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                            Concluido
                          </span>
                        )}
                      </div>

                      {/* Badge de Fecha en la esquina superior derecha */}
                      <div className="absolute top-2.5 right-2.5 z-10 bg-white/95 backdrop-blur-xs px-2.5 py-0.5 rounded-full text-[11px] font-bold text-slate-700 border border-[#d3c2b4]/60 shadow-2xs flex items-center gap-1">
                        <Clock size={11} className="text-[#bc955c]" />
                        {new Date(evento.fechaEvento).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </div>

                    {/* Información y Descripción del Evento */}
                    <div className="p-4 sm:p-5">
                      <h3 className="font-bold text-slate-800 text-sm sm:text-base leading-snug mb-2 line-clamp-2 group-hover:text-[#235b4e] transition-colors">
                        {evento.descripcion}
                      </h3>

                      {/* Observaciones / Descripción detallada */}
                      {evento.observaciones ? (
                        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          {evento.observaciones}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-400 italic mb-3">
                          Sin observaciones adicionales registradas.
                        </p>
                      )}

                      {/* Metadatos (Oficina / Ubicación) */}
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 pt-2 border-t border-slate-100">
                        {unidad && (
                          <div className="flex items-center gap-1 text-slate-600 font-medium">
                            <MapPin size={12} className="text-[#bc955c] shrink-0" />
                            <span className="truncate">{unidad.nombre}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-slate-500">
                          <span className="font-semibold text-slate-700">Fecha:</span>
                          <span>{new Date(evento.fechaEvento).toLocaleDateString('es-MX')}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Botón de Inscripción */}
                  <div className="p-4 sm:p-5 pt-0">
                    <button
                      onClick={() => handleInscribir(evento)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all shadow-sm flex items-center justify-center gap-2 ${
                        vigente 
                          ? 'bg-[#bc955c] hover:bg-[#a6824e] text-white hover:shadow-md' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200'
                      }`}
                    >
                      <span>{vigente ? 'Inscribir Candidato' : 'Inscribir (Evento Concluido)'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="bg-slate-50 p-4 rounded-full text-slate-400 mb-4 shadow-inner border border-slate-100">
              <Search size={32} />
            </div>
            <h4 className="font-bold text-slate-600 mb-1">No se encontraron eventos</h4>
            <p className="text-sm text-slate-500">Intenta cambiar o limpiar los filtros de búsqueda.</p>
          </div>
        )}
      </div>
    </div>
  );
}
