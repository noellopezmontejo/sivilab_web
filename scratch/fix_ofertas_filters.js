const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// Inject the states
if (!content.includes('const [matchUnidadFilter')) {
  content = content.replace(
    /const \[selectedProxyJobIndex, setSelectedProxyJobIndex\] = useState<number>\(0\);/,
    `const [selectedProxyJobIndex, setSelectedProxyJobIndex] = useState<number>(0);\n    const [matchUnidadFilter, setMatchUnidadFilter] = useState<string>('');\n    const [matchMunicipioFilter, setMatchMunicipioFilter] = useState<string>('');`
  );
}

// Extract proxy jobs filtering logic
const filterLogic = `
                                  const uniqueMunicipios = Array.from(new Set(proxyBuscadorJobs?.map((r: any) => r.vacante?.municipio?.nombre).filter(Boolean))) as string[];
                                  const uniqueUnidades = Array.from(new Set(proxyBuscadorJobs?.map((r: any) => r.vacante?.unidadOperativa?.nombre || r.vacante?.empresa?.unidadOperativa?.nombre).filter(Boolean))) as string[];
                                  
                                  const filteredProxyJobs = proxyBuscadorJobs?.filter((rec: any) => {
                                    const v = rec.vacante;
                                    const mUnidad = matchUnidadFilter ? (v?.unidadOperativa?.nombre === matchUnidadFilter || v?.empresa?.unidadOperativa?.nombre === matchUnidadFilter) : true;
                                    const mMunicipio = matchMunicipioFilter ? v?.municipio?.nombre === matchMunicipioFilter : true;
                                    return mUnidad && mMunicipio;
                                  }) || [];
`;

// Insert the filters in the UI
const pattern = /\{\/\*\s*Lista de Empleos \(Master\)\s*\*\/\}\s*<div className="w-\[420px\] border-r border-slate-200 bg-\[#f8fafc\] flex flex-col overflow-y-auto shrink-0 shadow-\[inset_-2px_0_10px_rgba\(0,0,0,0\.02\)\] relative z-0">\s*\{proxyBuscadorJobs && proxyBuscadorJobs\.length > 0 \? \(\s*<div className="flex flex-col gap-3 p-4">/s;

const replacement = `{/* Lista de Empleos (Master) */}
                              <div className="w-[420px] border-r border-slate-200 bg-[#f8fafc] flex flex-col overflow-y-auto shrink-0 shadow-[inset_-2px_0_10px_rgba(0,0,0,0.02)] relative z-0">
                                {(() => {
                                  ${filterLogic}
                                  
                                  return (
                                    <>
                                      <div className="p-4 border-b border-slate-200 bg-slate-100/50 sticky top-0 z-10 backdrop-blur-sm">
                                        <div className="flex flex-col gap-2">
                                          <div className="relative">
                                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <select 
                                              value={matchUnidadFilter}
                                              onChange={(e) => { setMatchUnidadFilter(e.target.value); setSelectedProxyJobIndex(0); }}
                                              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all"
                                            >
                                              <option value="">Todas las Unidades Operativas</option>
                                              {uniqueUnidades.map((u, i) => <option key={i} value={u}>{u}</option>)}
                                            </select>
                                          </div>
                                          <div className="relative">
                                            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <select 
                                              value={matchMunicipioFilter}
                                              onChange={(e) => { setMatchMunicipioFilter(e.target.value); setSelectedProxyJobIndex(0); }}
                                              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all"
                                            >
                                              <option value="">Todos los Municipios</option>
                                              {uniqueMunicipios.map((m, i) => <option key={i} value={m}>{m}</option>)}
                                            </select>
                                          </div>
                                        </div>
                                        <div className="mt-3 text-xs text-slate-500 font-medium px-1 flex justify-between">
                                          <span>Resultados filtrados:</span>
                                          <span className="font-bold text-[#003B5C]">{filteredProxyJobs.length}</span>
                                        </div>
                                      </div>

                                      {filteredProxyJobs.length > 0 ? (
                                        <div className="flex flex-col gap-3 p-4">
                                          {filteredProxyJobs.map((rec: any, idx: number) => {`;

if (pattern.test(content)) {
  let newContent = content.replace(pattern, replacement);
  
  // Now replace the end of the map logic
  const mapEndPattern = /\{isSelected && <span className="bg-\[#003B5C\]\/10 text-\[#003B5C\] px-2\.5 py-1 rounded-md font-bold uppercase">Seleccionado<\/span>\}\s*<\/div>\s*\);\s*\}\)\}\s*<\/div>\s*\)\s*:\s*\(\s*<div/s;
  
  const mapEndReplacement = `{isSelected && <span className="bg-[#003B5C]/10 text-[#003B5C] px-2.5 py-1 rounded-md font-bold uppercase">Seleccionado</span>}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center justify-center py-12 text-center px-6 text-slate-500">
                                    <Search className="w-12 h-12 text-slate-300 mb-3" />
                                    <p className="text-sm font-bold uppercase tracking-wider mb-1">Sin resultados</p>
                                    <p className="text-xs">No hay vacantes que coincidan con los filtros seleccionados.</p>
                                    <button 
                                      onClick={() => { setMatchUnidadFilter(''); setMatchMunicipioFilter(''); }}
                                      className="mt-4 text-xs font-bold text-[#4a90e2] hover:underline"
                                    >
                                      Limpiar filtros
                                    </button>
                                  </div>
                                )}
                                </>)
                                })()}
                              </div>`;
                              
  // Wait, I need to make sure I also modify the Detail view to use `filteredProxyJobs` instead of `proxyBuscadorJobs`
  // Actually, I can't easily access `filteredProxyJobs` in the Detail view because I scoped it inside the Master view's IIFE `(() => { ... })()`.
  
  // It's better to calculate `filteredProxyJobs` outside, or just use the whole IIFE to wrap BOTH columns.
  console.log("Will rewrite the strategy to wrap both columns");
}

let strategy2Pattern = /(\{\/\*\s*Lista de Empleos \(Master\)\s*\*\/\}\s*<div className="w-\[420px\] border-r border-slate-200 bg-\[#f8fafc\] flex flex-col overflow-y-auto shrink-0 shadow-\[inset_-2px_0_10px_rgba\(0,0,0,0\.02\)\] relative z-0">).*?(\)\(\)\s*:\s*\(\s*<div className="h-full flex flex-col items-center justify-center p-8 bg-slate-50\/50">\s*<div className="bg-white p-6 rounded-full shadow-sm mb-6 border border-slate-100">\s*<Search className="w-12 h-12 text-slate-300" \/>\s*<\/div>\s*<h3 className="text-xl font-bold text-slate-700 mb-2">Selecciona una vacante<\/h3>\s*<p className="text-slate-500 text-center max-w-sm">\s*Haz clic en alguna de las vacantes compatibles de la lista izquierda para visualizar y analizar sus detalles completos\.\s*<\/p>\s*<\/div>\s*\)\}\s*<\/div>\s*<\/div>)/s;

let newContent2 = content.replace(strategy2Pattern, (match) => {
  // We need a better replacement strategy. I'll just replace the whole `<div className="flex-1 flex overflow-hidden">` block.
  return match;
});

fs.writeFileSync(path, content, 'utf8');
