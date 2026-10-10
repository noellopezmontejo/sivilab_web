const fs = require('fs');
const file = 'D:/2026/VisualCode/SivilabWeb/frontend/src/views/BuscadorView.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetStr = <table className="w-full text-left border-collapse text-xs">;
const endStr = </table>;

const startIndex = content.indexOf(targetStr);
const endIndex = content.indexOf(endStr, startIndex) + endStr.length;

if (startIndex !== -1 && endIndex !== -1) {
  const newContent = 
                <div className="grid grid-cols-1 gap-4">
                  {seekerJobs.map((rec: any, i: number) => {
                    const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                    const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';
                    
                    return (
                      <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#175247]/50 transition-all flex flex-col relative overflow-hidden group">
                        
                        <div className="flex flex-col sm:flex-row justify-between items-start mb-4 border-b border-slate-100 pb-4 gap-4">
                          <div className="pr-4 flex-1">
                            <span className={\px-2.5 py-1 text-[11px] font-extrabold font-mono rounded border shadow-sm inline-flex items-center gap-1 mb-2 \\}>
                              ⚡ {scoreTotal}% MATCH
                            </span>
                            <h4 className="text-base font-black text-slate-800 uppercase leading-tight group-hover:text-[#175247] transition-colors">{rec.vacante?.puestoOfrecido}</h4>
                            <p className="text-xs text-slate-500 font-bold mt-1 uppercase tracking-wide">{rec.vacante?.empresa?.nombre}</p>
                          </div>

                          <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
                            <button 
                                onClick={() => setPostulacionConfirm({ vacancy: rec.vacante, compatibilityScore: scoreTotal })}
                                className="w-full sm:w-auto justify-center text-[10px] font-bold uppercase bg-[#175247] hover:bg-[#0f3830] text-white border border-[#175247] px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1.5">
                              <Zap className="w-3.5 h-3.5 text-emerald-300" />
                              Postularme
                            </button>
                            <button
                              onClick={() => setViewingMatchDetails(rec)}
                              className="w-full sm:w-auto justify-center text-[10px] font-bold uppercase bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1.5"
                              title="Ver desglose de compatibilidad">
                              <Info className="w-3.5 h-3.5" />
                              Desglose
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Salario Neto</p>
                            <p className="font-bold text-emerald-700 text-sm font-mono">\</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Ubicación</p>
                            <p className="font-bold text-slate-700 text-xs truncate" title={rec.vacante?.municipio?.nombre}>{rec.vacante?.municipio?.nombre}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Plazas</p>
                            <p className="font-bold text-slate-700 text-xs">{rec.vacante?.plazas || 1}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>;
  
  content = content.substring(0, startIndex) + newContent + content.substring(endIndex);
  
  content = content.replace(<div className="overflow-hidden rounded border border-gob-border bg-white shadow-sm max-h-64 overflow-y-auto">, <div className="overflow-hidden rounded border border-gob-border bg-slate-50 shadow-sm max-h-96 overflow-y-auto p-4">);

  fs.writeFileSync(file, content, 'utf8');
  console.log('Success replacing BuscadorView table');
} else {
  console.log('Target string not found in BuscadorView');
}
