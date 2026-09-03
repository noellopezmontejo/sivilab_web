import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Users, Briefcase, CheckCircle, TrendingUp } from 'lucide-react';

export const ConsejeroDashboard: React.FC = () => {
  const [kpis, setKpis] = useState({
    totalBuscadores: 0,
    totalVacantesActivas: 0,
    totalColocados: 0,
    tasaColocacion: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        const data = await api.getKPIs();
        if (data) {
          setKpis({
            totalBuscadores: data.totalBuscadores || 0,
            totalVacantesActivas: data.totalVacantesActivas || 0,
            totalColocados: data.totalColocados || 0,
            tasaColocacion: data.tasaColocacion || 0
          });
        }
      } catch (err) {
        console.error('Error fetching KPIs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchKPIs();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400">
        <div className="animate-pulse flex flex-col items-center gap-2">
          <div className="h-8 w-8 rounded-full border-4 border-slate-200 border-t-[#6f1827] animate-spin"></div>
          <span className="text-sm font-bold uppercase tracking-wider">Cargando Estadísticas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in p-6 bg-white/50 rounded-xl">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1 */}
        <div className="bg-white p-6 rounded shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Users size={120} className="text-[#6f1827]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Buscadores Registrados</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <Users size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#611232] tracking-tighter mb-1 relative z-10">
            {kpis.totalBuscadores.toLocaleString('en-US')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            +12% este mes
          </span>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-6 rounded shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Briefcase size={120} className="text-[#6f1827]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Vacantes Activas</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <Briefcase size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#611232] tracking-tighter mb-1 relative z-10">
            {kpis.totalVacantesActivas.toLocaleString('en-US')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            150 publicadas hoy
          </span>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-6 rounded shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <CheckCircle size={120} className="text-[#6f1827]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Colocaciones Certificadas</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <CheckCircle size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#611232] tracking-tighter mb-1 relative z-10">
            {kpis.totalColocados.toLocaleString('en-US')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            84.2% efectividad SNE
          </span>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-6 rounded shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp size={120} className="text-[#6f1827]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Tasa de Colocación PAE</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <TrendingUp size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#611232] tracking-tighter mb-1 relative z-10">
            {kpis.tasaColocacion}%
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            Meta del programa: 60%
          </span>
        </div>

      </div>
    </div>
  );
};
