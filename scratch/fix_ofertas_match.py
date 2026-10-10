import re
import sys

path = 'frontend/src/views/ConsejeroView.tsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

pattern = r"(\{\/\*\s*TAB 2: OFERTAS MATCH\s*\*\/\}\s*\{buscadorProxyTab === 'ofertas' && \().*?(\)\}\s*\{\/\*\s*TAB 3: EVENTOS\s*\*\/\})"

replacement = r"""{/* TAB 2: OFERTAS MATCH */}
                      {buscadorProxyTab === 'ofertas' && (
                        <div className="animate-fade-in space-y-6 pt-2">
                           <div className="flex items-center justify-between border-b border-gob-border pb-3">
                              <h4 className="text-sm font-bold text-[#611232] uppercase flex items-center gap-2">
                                <Zap className="w-4 h-4 text-emerald-500" />
                                Recomendaciones del SNE Match Engine
                              </h4>
                              <span className="text-[10px] text-slate-500 font-bold uppercase">
                                Mostrando {proxyBuscadorJobs?.length || 0} Vacantes Compatibles
                              </span>
                           </div>

                           <div className="grid grid-cols-1 gap-4">
                            {proxyBuscadorJobs && proxyBuscadorJobs.length > 0 ? (
                              proxyBuscadorJobs.map((rec: any, idx: number) => {
                                const vacante = rec.vacante;
                                const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';
            
                                return (
                                  <div key={vacante?.id || idx} className="bg-white p-5 rounded-lg border border-slate-200 hover:border-[#6f1827] shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row gap-5 relative group items-start">
                                    <div className="flex-1 min-w-0 w-full">
                                      <div className="flex justify-between items-start mb-2">
                                        <div>
                                          <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider truncate" title={vacante?.puestoOfrecido}>{vacante?.puestoOfrecido}</h4>
                                          <p className="text-xs text-[#bc955c] font-bold mt-0.5 uppercase tracking-wide">{vacante?.empresa?.nombre}</p>
                                        </div>
                                        <span className={`px-3 py-1.5 text-[10px] font-extrabold font-mono rounded-md border shadow-sm shrink-0 ml-3 ${matchBg}`}>
                                          ⚡ {scoreTotal}% MATCH
                                        </span>
                                      </div>
            
                                      <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] mt-4">
                                        <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2 py-1 rounded">
                                          <span className="font-bold text-slate-400">SUELDO:</span>
                                          <span className="font-bold font-mono text-slate-700">${vacante?.salario?.toLocaleString()}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2 py-1 rounded">
                                          <span className="font-bold text-slate-400">MUNICIPIO:</span>
                                          <span className="font-bold text-slate-700">{vacante?.municipio?.nombre}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2 py-1 rounded">
                                          <span className="font-bold text-slate-400">ESCOLARIDAD:</span>
                                          <span className="font-bold text-slate-700 max-w-[150px] truncate" title={vacante?.escolaridad?.descripcion}>
                                            {vacante?.escolaridad?.descripcion}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
            
                                    <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto mt-4 sm:mt-0">
                                      <button
                                        onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })}
                                        className="bg-white hover:bg-slate-50 text-slate-600 font-bold text-[10px] uppercase tracking-wider py-2 px-5 rounded transition-all cursor-pointer border border-slate-300 inline-flex justify-center items-center gap-1.5 shadow-sm"
                                        title="Ver desglose completo de compatibilidad"
                                      >
                                        <Info className="w-3.5 h-3.5" />
                                        Desglose
                                      </button>
                                      
                                      <button
                                        onClick={() => {
                                          api.canalizarManual(token, proxyBuscador.id, vacante?.id).then((res) => { if (res.envioId) setPrintEnvioId(res.envioId);
                                            toast.success(`Canalización registrada para: ${vacante?.puestoOfrecido}`);
                                          }).catch((err) => toast.error(err.message || 'Ocurrió un error al canalizar al buscador.'));
                                        }}
                                        className="bg-gradient-to-r from-[#6f1827] to-[#8c1c40] hover:from-[#5a1320] hover:to-[#731633] text-white font-bold text-[10px] uppercase tracking-wider py-2 px-5 rounded transition-all cursor-pointer shadow-md inline-flex justify-center items-center gap-1.5"
                                        title="Canalizar / Vincular directamente a esta vacante"
                                      >
                                        Canalizar
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="flex flex-col items-center justify-center py-16 text-center px-4 bg-white rounded-xl border border-dashed border-slate-300">
                                <Zap className="w-12 h-12 text-slate-200 mb-4" />
                                <p className="text-slate-500 font-bold text-sm uppercase tracking-wider">Sin recomendaciones disponibles</p>
                                <p className="text-slate-400 text-xs mt-2 max-w-sm">Verifica que el candidato tenga registrado correctamente su perfil con ocupación y escolaridad.</p>
                              </div>
                            )}
                           </div>
                        </div>
                      )}

                      {/* TAB 3: EVENTOS */}"""

if re.search(pattern, content, re.DOTALL):
    new_content = re.sub(pattern, replacement, content, flags=re.DOTALL)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("Replaced successfully!")
else:
    print("Pattern not found!")
