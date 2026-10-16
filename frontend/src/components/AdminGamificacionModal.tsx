import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Award, Star, Search, Shield, Target } from 'lucide-react';
import { toast } from 'sonner';

interface AdminGamificacionModalProps {
  token: string;
  onClose: () => void;
}

export const AdminGamificacionModal: React.FC<AdminGamificacionModalProps> = ({ token, onClose }) => {
  const [consejeros, setConsejeros] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterNivel, setFilterNivel] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterActivo, setFilterActivo] = useState('1');

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const data = await api.getAdminGamificacionStats(token, {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          activo: filterActivo !== 'ALL' ? filterActivo : undefined
        });
        if (data) {
          setConsejeros(Array.isArray(data) ? data : []);
        }
      } catch (err: any) {
        toast.error('Error al cargar estadísticas de gamificación.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [token, startDate, endDate, filterActivo]);

  const getNivelStyle = (nivel: string) => {
    switch(nivel?.toLowerCase()) {
      case 'platino': return 'bg-slate-800 text-slate-100 border-slate-700';
      case 'oro': return 'bg-[#b38e5d] text-white border-[#9c7a4b]';
      case 'plata': return 'bg-slate-200 text-slate-700 border-slate-300';
      default: return 'bg-[#10312b] text-white border-[#235b4e]'; // Bronce
    }
  };

  const filteredConsejeros = consejeros.filter(c => {
    const matchSearch = (c.nombre || '').toLowerCase().includes(search.toLowerCase()) || 
                        (c.oficina || '').toLowerCase().includes(search.toLowerCase());
    const matchNivel = filterNivel === 'ALL' || c.nivelActual === filterNivel;
    return matchSearch && matchNivel;
  });

  const groupedConsejeros = filteredConsejeros.reduce((acc, c) => {
    const ofi = c.oficina || 'Sin Oficina';
    if (!acc[ofi]) acc[ofi] = [];
    acc[ofi].push(c);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left">
      <div className="bg-white rounded-xl border border-gob-border max-w-6xl w-full flex flex-col shadow-2xl h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-gob-border bg-[#f8f9fa] rounded-t-xl flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-[#235b4e] flex items-center gap-2">
              <Award size={24} /> Progreso de Gamificación - Consejeros
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-1">Supervisión del rendimiento y niveles alcanzados por los consejeros de empleo.</p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-3xl font-bold cursor-pointer transition-colors"
          >
            &times;
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gob-border bg-white flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Buscar por nombre u oficina..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gob-border rounded-lg focus:outline-none focus:border-[#235b4e] text-sm text-slate-800 bg-slate-50"
              />
            </div>
            
            <div className="w-full sm:w-auto flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Estado:</span>
                <select
                  value={filterActivo}
                  onChange={(e) => setFilterActivo(e.target.value)}
                  className="p-1.5 border border-gob-border rounded-lg focus:outline-none focus:border-[#235b4e] text-xs text-slate-800 bg-slate-50 font-bold"
                >
                  <option value="ALL">Todos</option>
                  <option value="1">Activos</option>
                  <option value="0">Inactivos</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nivel:</span>
                <select
                  value={filterNivel}
                  onChange={(e) => setFilterNivel(e.target.value)}
                  className="p-1.5 border border-gob-border rounded-lg focus:outline-none focus:border-[#235b4e] text-xs text-slate-800 bg-slate-50 font-bold"
                >
                  <option value="ALL">Todos los Niveles</option>
                  <option value="Platino">Platino</option>
                  <option value="Oro">Oro</option>
                  <option value="Plata">Plata</option>
                  <option value="Bronce">Bronce</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-start bg-slate-50 p-3 rounded-lg border border-slate-100 flex-wrap">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Periodo de Evaluación:</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Desde:</span>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="p-1.5 border border-gob-border rounded-lg focus:outline-none focus:border-[#235b4e] text-xs text-slate-800 bg-white font-medium"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Hasta:</span>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="p-1.5 border border-gob-border rounded-lg focus:outline-none focus:border-[#235b4e] text-xs text-slate-800 bg-white font-medium"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
                  setStartDate(firstDay);
                  setEndDate(lastDay);
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
              >
                Mes Actual
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const startBim = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
                  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
                  setStartDate(startBim);
                  setEndDate(lastDay);
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
              >
                Bimestre (Sept - Oct)
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const startYear = `${now.getFullYear()}-01-01`;
                  const endYear = `${now.getFullYear()}-12-31`;
                  setStartDate(startYear);
                  setEndDate(endYear);
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
              >
                Año en Curso
              </button>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="px-2 py-1 text-xs font-extrabold text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Restablecer periodo por defecto"
                >
                  ✕
                </button>
              )}
            </div>
            {(!startDate || !endDate) && (
              <span className="text-[10px] text-slate-400 italic w-full sm:w-auto">*Por defecto mes actual completo</span>
            )}
          </div>
        </div>

        {/* Content (Table) */}
        <div className="flex-1 overflow-auto bg-slate-50 p-6">
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#235b4e]"></div>
            </div>
          ) : filteredConsejeros.length > 0 ? (
            <div className="flex flex-col gap-8">
              {Object.keys(groupedConsejeros).sort().map((oficina) => (
                <div key={oficina} className="flex flex-col gap-4">
                  <h3 className="text-lg font-black text-[#235b4e] border-b border-slate-200 pb-2 flex items-center gap-2">
                    <Target size={18} className="text-[#10312b]" />
                    {oficina}
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full ml-2">
                      {groupedConsejeros[oficina].length} {groupedConsejeros[oficina].length === 1 ? 'Consejero' : 'Consejeros'}
                    </span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {groupedConsejeros[oficina].map((consejero, idx) => (
                      <div key={idx} className="bg-white rounded-xl shadow-sm border border-gob-border p-5 flex flex-col gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
                        
                        {/* Decorative background icon */}
                        <div className="absolute -top-4 -right-4 opacity-[0.03] text-[#235b4e] transform rotate-12 transition-transform group-hover:scale-110">
                          <Shield size={120} />
                        </div>

                        <div className="relative z-10 flex justify-between items-start">
                          <div className="pr-4 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-slate-800 text-sm leading-tight">{consejero.nombre}</h3>
                              {consejero.activo === false && (
                                <span className="bg-red-100 text-red-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-red-200 uppercase tracking-wider">
                                  Inactivo
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-semibold text-slate-500 mt-1 uppercase truncate">{consejero.oficina}</p>
                          </div>
                          <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${getNivelStyle(consejero.nivelActual)}`}>
                            <Star size={10} fill="currentColor" /> {consejero.nivelActual}
                          </div>
                        </div>

                        <div className="relative z-10 flex justify-between items-end mt-auto pt-4 border-t border-slate-100">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Puntos</p>
                            <p className="text-xl font-black text-[#235b4e] leading-none mt-1">
                              {consejero.puntosTotales.toLocaleString()} <span className="text-xs text-slate-400">pts</span>
                            </p>
                          </div>
                          
                          <div className="flex gap-2">
                            {consejero.badgeFrancotirador && (
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#f8f9fa] border border-slate-200 text-[#b38e5d] tooltip-trigger group/tooltip relative" title="Francotirador: 5+ Colocaciones">
                                <Target size={14} />
                                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                  Francotirador
                                </span>
                              </div>
                            )}
                            {consejero.badgePerfilador && (
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#f8f9fa] border border-slate-200 text-[#10312b] tooltip-trigger group/tooltip relative" title="Perfilador Experto: 10+ Expedientes Perfectos">
                                <Shield size={14} />
                                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                  Perfilador
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Mini stats */}
                        <div className="relative z-10 grid grid-cols-4 gap-2 bg-slate-50 rounded-lg p-2 border border-slate-100 text-center">
                           <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase">Aten.</p>
                              <p className="text-xs font-bold text-slate-700">{consejero.atenciones}</p>
                           </div>
                           <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase">Vinc.</p>
                              <p className="text-xs font-bold text-slate-700">{consejero.vinculaciones}</p>
                           </div>
                           <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase">Coloc.</p>
                              <p className="text-xs font-bold text-slate-700">{consejero.colocaciones}</p>
                           </div>
                           <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase">Exp.</p>
                              <p className="text-xs font-bold text-slate-700">{consejero.expedientesPerfectos}</p>
                           </div>
                        </div>

                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <Award className="mx-auto h-12 w-12 text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">No se encontraron consejeros que coincidan con la búsqueda.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
