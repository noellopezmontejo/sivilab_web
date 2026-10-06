import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Search } from 'lucide-react';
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
  const getCurrentMonth = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };
  const [filtroFecha, setFiltroFecha] = useState<string>(getCurrentMonth());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [data, unds] = await Promise.all([
          api.getEventos(token, true), // true = soloVigentes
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
    return match;
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden w-full animate-fade-in">
      <div className="p-6 bg-slate-50 border-b border-slate-200">
        <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#bc955c]" />
          Eventos de Empleo (Vigentes)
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
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Oficina / Unidad Operativa
            </label>
            <select
              value={filtroOficina}
              onChange={(e) => setFiltroOficina(e.target.value)}
              className="w-full text-sm border-slate-200 rounded-lg focus:ring-[#611232] focus:border-[#611232]"
            >
              <option value="">Todas las Oficinas</option>
              {unidades.map(u => (
                <option key={u.id} value={u.id}>{u.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Mes del Evento
            </label>
            <div className="relative">
              <input
                type="month"
                value={filtroFecha}
                onChange={(e) => setFiltroFecha(e.target.value)}
                className="w-full text-sm border-slate-200 rounded-lg focus:ring-[#611232] focus:border-[#611232] pr-8"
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
        </div>

        {loading ? (
          <div className="flex justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
          </div>
        ) : filteredEventos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEventos.map(evento => (
              <div key={evento.cveEvento} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-[#bc955c] transition-colors shadow-sm gap-4">
                <div className="flex items-start gap-4">
                  <div className="bg-[#fdf8f2] text-[#bc955c] p-3 rounded-xl shrink-0">
                    <Calendar size={28} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-700 leading-tight mb-1">{evento.descripcion}</h3>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Fecha: {new Date(evento.fechaEvento).toLocaleDateString('es-MX')}
                    </p>
                    {evento.cveUnOperativa && unidades.find(u => u.id === evento.cveUnOperativa) && (
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                        <MapPin size={10} />
                        {unidades.find(u => u.id === evento.cveUnOperativa)?.nombre}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleInscribir(evento)}
                  className="w-full mt-2 px-4 py-2.5 bg-[#bc955c] hover:bg-[#a6824e] text-white rounded-lg text-xs uppercase tracking-wider font-bold transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Inscribir Candidato
                </button>
              </div>
            ))}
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
