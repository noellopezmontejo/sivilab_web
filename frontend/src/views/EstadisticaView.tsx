import { useAppContext } from '../context/AppContext';

export default function EstadisticaView() {
  const { reportsData, handleDownloadReport, userInfo } = useAppContext();

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1) return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  if (!hasPermission('VER_DASHBOARD')) {
    return (
      <div className="p-8 text-center text-rose-700 bg-rose-50 border border-rose-200 rounded-md font-bold">
        Acceso denegado. No tiene permisos para ver las estadísticas y el dashboard.
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in gob-card p-8 bg-white text-left">
      <div className="pb-6 border-b border-gob-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#545454]">Estadísticas y Reportes PAE</h2>
          <p className="text-xs text-slate-500 mt-1">Avance de Metas y Tasas de Colocación de Oficinas Regionales</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleDownloadReport('excel')}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer flex items-center gap-1.5"
          >
            Descargar Excel
          </button>
          <button
            onClick={() => handleDownloadReport('pdf')}
            className="bg-[#9f2241] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer flex items-center gap-1.5"
          >
            Descargar PDF
          </button>
        </div>
      </div>

      {!reportsData ? (
        <div className="py-12 text-center text-xs text-slate-400 italic font-mono">
          Cargando tableros e indicadores federales...
        </div>
      ) : (
        <div className="space-y-8">
          {/* 1. Cumplimiento Anual Comparativo (Metas vs Reales acumuladas) */}
          {(() => {
            const totalMeta = reportsData.metasVsReales?.reduce((acc: number, curr: any) => acc + curr.meta, 0) || 1200;
            const totalReal = reportsData.metasVsReales?.reduce((acc: number, curr: any) => acc + curr.real, 0) || 842;
            const avancePorcentaje = parseFloat(((totalReal / totalMeta) * 100).toFixed(1));

            return (
              <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-1">Cumplimiento Acumulado del Año (Meta vs Real)</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded border border-gob-border text-center space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Meta Planificada Anual</span>
                    <h4 className="text-2xl font-extrabold text-slate-800 font-mono">{totalMeta.toLocaleString()}</h4>
                    <span className="text-[10px] text-slate-400 font-medium">Colocaciones programadas</span>
                  </div>

                  <div className="bg-white p-6 rounded border border-gob-border text-center space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Colocados Certificados Reales</span>
                    <h4 className="text-2xl font-extrabold text-[#9f2241] font-mono">{totalReal.toLocaleString()}</h4>
                    <span className="text-[10px] text-emerald-600 font-bold font-mono">+{reportsData.metasVsReales?.[reportsData.metasVsReales.length - 1]?.real || 0} este mes</span>
                  </div>

                  <div className="bg-white p-6 rounded border border-gob-border text-center space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Porcentaje de Avance General</span>
                    <h4 className="text-2xl font-extrabold text-[#8a7249] font-mono">{avancePorcentaje}%</h4>
                    <span className="text-xs text-emerald-600 font-bold font-mono">Meta de efectividad: 60%</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 2. Gráficos Comparativos Mensuales y Desglose de Género/Oficina */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Gráfica de barras mensual (Meta vs Real) */}
            <div className="lg:col-span-2 bg-white p-6 rounded border border-gob-border space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-2">Cumplimiento Mensual (Colocaciones)</h3>
              
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2">
                {reportsData.metasVsReales?.map((m: any, idx: number) => {
                  const pct = Math.min(100, Math.round((m.real / m.meta) * 100));
                  return (
                    <div key={idx} className="space-y-1.5 text-xs font-sans">
                      <div className="flex justify-between items-center text-[11px] font-semibold text-slate-600">
                        <span className="font-bold text-slate-800">{m.mes}</span>
                        <span className="font-mono">Real: <strong className="text-[#9f2241]">{m.real}</strong> / Meta: {m.meta} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-3 rounded overflow-hidden flex border border-slate-200">
                        <div 
                          className="bg-[#9f2241] h-full rounded-l transition-all duration-500" 
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Género y Oficina Regional */}
            <div className="space-y-6">
              {/* Colocados por Género */}
              <div className="bg-white p-6 rounded border border-gob-border space-y-4">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-2">Distribución por Género</h3>
                <div className="flex justify-around items-center py-2 text-center">
                  {reportsData.porGenero?.map((g: any, idx: number) => (
                    <div key={idx} className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{g.name}</span>
                      <span className="text-2xl font-black text-[#545454] font-mono">{g.value}%</span>
                      <div className={`w-16 h-1.5 mx-auto rounded-full ${g.name === 'Femenino' ? 'bg-[#ddc9a3]' : 'bg-[#98989a]'}`} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Colocados por Oficina Regional */}
              <div className="bg-white p-6 rounded border border-gob-border space-y-4">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-2">Colocaciones por Oficina Regional</h3>
                <div className="space-y-3 font-sans">
                  {reportsData.porOficina?.map((o: any, idx: number) => {
                    const maxColocados = Math.max(...reportsData.porOficina.map((x: any) => x.colocados), 1);
                    const relativeWidth = (o.colocados / maxColocados) * 100;
                    return (
                      <div key={idx} className="space-y-1 text-xs">
                        <div className="flex justify-between items-center text-[10px] font-semibold text-slate-600">
                          <span>{o.oficina}</span>
                          <span className="font-bold font-mono text-[#545454]">{o.colocados} colocados</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-[#ddc9a3] to-[#98989a] h-full"
                            style={{ width: `${relativeWidth}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
