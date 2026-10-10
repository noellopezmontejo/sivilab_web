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

const startPattern = `<div className="flex-1 flex overflow-hidden">`;
const endPattern = `{/* TAB 3: EVENTOS */}`;

const startIndex = content.indexOf(startPattern);
const endIndex = content.indexOf(endPattern);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = `<div className="flex-1 flex overflow-hidden">
                                {(() => {
                                  const uniqueMunicipios = Array.from(new Set(proxyBuscadorJobs?.map((r: any) => r.vacante?.municipio?.nombre).filter(Boolean))) as string[];
                                  const uniqueUnidades = Array.from(new Set(proxyBuscadorJobs?.map((r: any) => r.vacante?.unidadOperativa?.nombre || r.vacante?.empresa?.unidadOperativa?.nombre).filter(Boolean))) as string[];
                                  
                                  const filteredProxyJobs = proxyBuscadorJobs?.filter((rec: any) => {
                                    const v = rec.vacante;
                                    const mUnidad = matchUnidadFilter ? (v?.unidadOperativa?.nombre === matchUnidadFilter || v?.empresa?.unidadOperativa?.nombre === matchUnidadFilter) : true;
                                    const mMunicipio = matchMunicipioFilter ? v?.municipio?.nombre === matchMunicipioFilter : true;
                                    return mUnidad && mMunicipio;
                                  }) || [];

                                  return (
                                    <>
                                      {/* Lista de Empleos (Master) */}
                                      <div className="w-[420px] border-r border-slate-200 bg-[#f8fafc] flex flex-col overflow-y-auto shrink-0 shadow-[inset_-2px_0_10px_rgba(0,0,0,0.02)] relative z-0">
                                        
                                        <div className="p-4 border-b border-slate-200 bg-white sticky top-0 z-10 shadow-sm space-y-2">
                                          <div className="relative">
                                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <select 
                                              value={matchUnidadFilter}
                                              onChange={(e) => { setMatchUnidadFilter(e.target.value); setSelectedProxyJobIndex(0); }}
                                              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all font-medium"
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
                                              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-[#003B5C] focus:border-[#003B5C] transition-all font-medium"
                                            >
                                              <option value="">Todos los Municipios</option>
                                              {uniqueMunicipios.map((m, i) => <option key={i} value={m}>{m}</option>)}
                                            </select>
                                          </div>
                                          
                                          {(matchUnidadFilter || matchMunicipioFilter) && (
                                            <div className="flex justify-between items-center pt-1">
                                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                                {filteredProxyJobs.length} resultados
                                              </span>
                                              <button 
                                                onClick={() => { setMatchUnidadFilter(''); setMatchMunicipioFilter(''); }}
                                                className="text-[10px] font-bold text-[#611232] hover:underline uppercase tracking-wider"
                                              >
                                                Limpiar
                                              </button>
                                            </div>
                                          )}
                                        </div>

                                        {filteredProxyJobs.length > 0 ? (
                                          <div className="flex flex-col gap-3 p-4">
                                            {filteredProxyJobs.map((rec: any, idx: number) => {
                                              const vacante = rec.vacante;
                                              const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                              const isSelected = selectedProxyJobIndex === idx;
                                              const matchBg = scoreTotal >= 85 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-white border-emerald-600' : scoreTotal >= 70 ? 'bg-gradient-to-r from-blue-500 to-blue-400 text-white border-blue-600' : 'bg-gradient-to-r from-amber-500 to-amber-400 text-white border-amber-600';
                                              
                                              return (
                                                <div 
                                                  key={vacante?.id || idx} 
                                                  onClick={() => setSelectedProxyJobIndex(idx)}
                                                  className={\`p-5 rounded-2xl border transition-all duration-200 cursor-pointer relative overflow-hidden \${isSelected ? 'border-[#003B5C] shadow-lg ring-2 ring-[#003B5C]/20 bg-white scale-[1.02]' : 'border-slate-200 hover:border-slate-300 hover:shadow-md bg-white hover:bg-slate-50'}\`}
                                                >
                                                  {isSelected && <div className="absolute top-0 left-0 w-1.5 h-full bg-[#bc955c]"></div>}
                                                  
                                                  <div className="flex justify-between items-start mb-2">
                                                    <span className={\`px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-lg border shadow-sm \${matchBg}\`}>
                                                      ⚡ {scoreTotal}% Match
                                                    </span>
                                                    <button className="text-slate-400 hover:text-slate-600 transition-colors">
                                                      <MoreVertical className="w-5 h-5" />
                                                    </button>
                                                  </div>
                                                  
                                                  <h4 className="text-lg font-black text-slate-800 leading-tight mb-1.5 tracking-tight">{vacante?.puestoOfrecido}</h4>
                                                  <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-3">
                                                    <CheckCircle2 className="w-4 h-4 text-[#bc955c]" />
                                                    <span className="font-bold truncate uppercase tracking-wider" title={vacante?.empresa?.nombre}>{vacante?.empresa?.nombre}</span>
                                                  </div>
                                                  
                                                  <div className="flex flex-col gap-2 text-xs text-slate-500">
                                                    <div className="flex items-center gap-2">
                                                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                                      <span className="truncate">{vacante?.municipio?.nombre}, {vacante?.entidadFederativa?.nombre}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                      <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                                                      <span className="font-bold text-slate-700 text-sm">\${vacante?.salario?.toLocaleString()} <span className="font-normal text-slate-400 text-xs">Mensual</span></span>
                                                    </div>
                                                  </div>
                                                  
                                                  <div className="mt-4 flex justify-between items-center text-[10px] text-slate-400 pt-3 border-t border-slate-100">
                                                    <span className="flex items-center gap-1 font-medium"><Clock className="w-3 h-3"/> Hace {Math.floor(Math.random() * 24) + 1} hrs</span>
                                                    {isSelected && <span className="bg-[#003B5C]/10 text-[#003B5C] px-2.5 py-1 rounded-md font-bold uppercase">Seleccionado</span>}
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        ) : (
                                          <div className="flex flex-col items-center justify-center h-full text-center p-8 text-slate-500">
                                            <Zap className="w-16 h-16 text-slate-200 mb-4" />
                                            <p className="text-sm font-bold uppercase tracking-wider mb-2">Sin resultados</p>
                                            <p className="text-xs">Ajusta los filtros para ver más opciones.</p>
                                          </div>
                                        )}
                                      </div>

                                      {/* Detalle de Oferta (Detail) */}
                                      <div className="flex-1 bg-white overflow-y-auto relative z-10 scroll-smooth">
                                        {filteredProxyJobs.length > 0 && filteredProxyJobs[selectedProxyJobIndex] ? (() => {
                                          const rec = filteredProxyJobs[selectedProxyJobIndex];
                                          const vacante = rec.vacante;
                                          const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                          
                                          return (
                                            <div className="animate-fade-in relative pb-16">
                                              {/* Header Cover / Sticky Header */}
                                              <div className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-200 z-20 px-8 py-5 shadow-sm">
                                                <div className="flex justify-between items-start gap-4">
                                                  <div>
                                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-2">{vacante?.puestoOfrecido}</h2>
                                                    <div className="flex items-center gap-3 text-sm text-slate-700 mb-1">
                                                      <span className="font-bold text-lg uppercase tracking-wider text-[#bc955c]">{vacante?.empresa?.nombre}</span>
                                                      <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-slate-200 flex items-center gap-1">
                                                        <CheckCircle2 className="w-3 h-3 text-[#4a90e2]" />
                                                        Verificada
                                                      </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-slate-500 text-sm font-medium">
                                                      <MapPin className="w-4 h-4 text-slate-400" />
                                                      <span>{vacante?.municipio?.nombre}, {vacante?.entidadFederativa?.nombre}</span>
                                                    </div>
                                                  </div>
                                                  <div className="flex flex-col items-end gap-2">
                                                    <span className="bg-[#003B5C] text-white px-4 py-2 rounded-xl font-black text-lg flex items-center gap-2 shadow-md">
                                                      <Zap className="w-5 h-5 text-amber-300" />
                                                      {scoreTotal}% MATCH
                                                    </span>
                                                    <p className="text-xs text-slate-400 font-medium">Recomendación SIVILAB</p>
                                                  </div>
                                                </div>
                                                
                                                <div className="flex flex-wrap items-center gap-3 mt-6">
                                                  <button 
                                                    onClick={() => {
                                                      api.canalizarManual(token, proxyBuscador.id, vacante?.id).then((res) => { if (res.envioId) setPrintEnvioId(res.envioId);
                                                        toast.success(\`Canalización registrada para: \${vacante?.puestoOfrecido}\`);
                                                      }).catch((err) => toast.error(err.message || 'Ocurrió un error al canalizar al buscador.'));
                                                    }}
                                                    className="bg-[#611232] hover:bg-[#7a163e] text-white font-bold text-sm px-8 py-3 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center gap-2"
                                                  >
                                                    <User className="w-4 h-4" />
                                                    Canalizar Candidato
                                                  </button>
                                                  
                                                  <button onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })} className="bg-white border-2 border-slate-200 text-[#003B5C] hover:bg-slate-50 hover:border-[#003B5C] font-bold text-sm px-6 py-3 rounded-xl transition-all flex items-center gap-2" title="Ver desglose del Match">
                                                    <Info className="w-4 h-4" />
                                                    Ver Desglose Match
                                                  </button>
                                                  
                                                  <div className="flex-1"></div>

                                                  <div className="flex gap-2">
                                                    <button className="bg-slate-50 border border-slate-200 text-slate-500 hover:text-[#003B5C] hover:border-[#003B5C] p-3 rounded-xl transition-all" title="Guardar/Favorito">
                                                      <Star className="w-5 h-5" />
                                                    </button>
                                                    <button className="bg-slate-50 border border-slate-200 text-slate-500 hover:text-[#003B5C] hover:border-[#003B5C] p-3 rounded-xl transition-all" title="Compartir">
                                                      <Share2 className="w-5 h-5" />
                                                    </button>
                                                    <button className="bg-slate-50 border border-slate-200 text-slate-500 hover:text-[#003B5C] hover:border-[#003B5C] p-3 rounded-xl transition-all" title="Ocultar de resultados">
                                                      <EyeOff className="w-5 h-5" />
                                                    </button>
                                                    <button className="bg-slate-50 border border-slate-200 text-slate-500 hover:text-[#003B5C] hover:border-[#003B5C] p-3 rounded-xl transition-all" title="Más opciones">
                                                      <MoreHorizontal className="w-5 h-5" />
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>

                                              <div className="p-8 max-w-4xl mx-auto space-y-10">
                                                
                                                {/* Resumen Block */}
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col gap-2 shadow-sm">
                                                    <div className="bg-emerald-100 w-10 h-10 rounded-full flex items-center justify-center text-emerald-600">
                                                      <DollarSign className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sueldo Ofrecido</p>
                                                      <p className="text-sm font-black text-slate-800">\${vacante?.salario?.toLocaleString()}</p>
                                                    </div>
                                                  </div>
                                                  
                                                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col gap-2 shadow-sm">
                                                    <div className="bg-blue-100 w-10 h-10 rounded-full flex items-center justify-center text-blue-600">
                                                      <Briefcase className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tipo de Contrato</p>
                                                      <p className="text-sm font-bold text-slate-800 leading-tight">{vacante?.tipoContrato?.descripcion || 'Tiempo indeterminado'}</p>
                                                    </div>
                                                  </div>

                                                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col gap-2 shadow-sm">
                                                    <div className="bg-purple-100 w-10 h-10 rounded-full flex items-center justify-center text-purple-600">
                                                      <Clock className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Jornada</p>
                                                      <p className="text-sm font-bold text-slate-800 leading-tight">{vacante?.tipoEmpleo?.descripcion || 'Tiempo Completo'}</p>
                                                    </div>
                                                  </div>

                                                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col gap-2 shadow-sm">
                                                    <div className="bg-amber-100 w-10 h-10 rounded-full flex items-center justify-center text-amber-600">
                                                      <Building className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Modalidad</p>
                                                      <p className="text-sm font-bold text-slate-800 leading-tight">{vacante?.modalidad?.descripcion || 'Presencial'}</p>
                                                    </div>
                                                  </div>
                                                </div>

                                                {/* Descripción */}
                                                <div className="bg-white">
                                                  <h3 className="text-xl font-black text-slate-900 mb-5 flex items-center gap-2">
                                                    <FileText className="w-6 h-6 text-[#bc955c]" />
                                                    Descripción de la Oferta
                                                  </h3>
                                                  <div className="text-base text-slate-600 whitespace-pre-line leading-relaxed font-medium bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                                    {vacante?.descripcion || 'No se proporcionó descripción.'}
                                                  </div>
                                                </div>
                                                
                                                <div className="grid md:grid-cols-2 gap-8">
                                                  {/* Requisitos */}
                                                  <div>
                                                    <h3 className="text-xl font-black text-slate-900 mb-5 flex items-center gap-2">
                                                      <CheckCircle className="w-6 h-6 text-[#bc955c]" />
                                                      Requisitos del Puesto
                                                    </h3>
                                                    <div className="bg-white border-2 border-slate-100 p-6 rounded-2xl shadow-sm">
                                                      <ul className="space-y-4 text-sm text-slate-700 font-medium">
                                                        <li className="flex items-start gap-3">
                                                          <div className="bg-slate-100 p-1 rounded-full text-[#003B5C] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                          <div>
                                                            <span className="block text-xs text-slate-400 font-bold uppercase tracking-wider mb-0.5">Escolaridad Mínima</span>
                                                            {vacante?.escolaridad?.descripcion || 'No especificada'}
                                                          </div>
                                                        </li>
                                                        <li className="flex items-start gap-3">
                                                          <div className="bg-slate-100 p-1 rounded-full text-[#003B5C] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                          <div>
                                                            <span className="block text-xs text-slate-400 font-bold uppercase tracking-wider mb-0.5">Rango de Edad</span>
                                                            {vacante?.edadMinima} a {vacante?.edadMaxima} años
                                                          </div>
                                                        </li>
                                                        {vacante?.idiomas?.map((i: any, idx: number) => (
                                                          <li key={idx} className="flex items-start gap-3">
                                                            <div className="bg-slate-100 p-1 rounded-full text-[#003B5C] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                            <div>
                                                              <span className="block text-xs text-slate-400 font-bold uppercase tracking-wider mb-0.5">Idioma requerido</span>
                                                              {i.idioma?.descripcion} (Nivel {i.nivel?.descripcion})
                                                            </div>
                                                          </li>
                                                        ))}
                                                        {vacante?.disponibilidadRadicarFuera && (
                                                          <li className="flex items-start gap-3">
                                                            <div className="bg-slate-100 p-1 rounded-full text-[#003B5C] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                            <span>Disponibilidad de cambio de residencia indispensable</span>
                                                          </li>
                                                        )}
                                                        {vacante?.disponibilidadViajar && (
                                                          <li className="flex items-start gap-3">
                                                            <div className="bg-slate-100 p-1 rounded-full text-[#003B5C] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                            <span>Disponibilidad para viajar indispensable</span>
                                                          </li>
                                                        )}
                                                      </ul>
                                                      
                                                      {vacante?.conocimientosGenerales && (
                                                        <div className="mt-6 pt-5 border-t border-slate-100">
                                                          <span className="block text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Conocimientos / Competencias</span>
                                                          <p className="text-sm whitespace-pre-line text-slate-600 leading-relaxed">{vacante?.conocimientosGenerales}</p>
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>

                                                  {/* Ofrecemos */}
                                                  <div>
                                                    <h3 className="text-xl font-black text-slate-900 mb-5 flex items-center gap-2">
                                                      <Award className="w-6 h-6 text-[#bc955c]" />
                                                      Lo que Ofrecemos
                                                    </h3>
                                                    <div className="bg-white border-2 border-[#bc955c]/20 p-6 rounded-2xl shadow-sm bg-gradient-to-br from-white to-[#bc955c]/5">
                                                      <ul className="space-y-4 text-sm text-slate-700 font-medium">
                                                        <li className="flex items-start gap-3">
                                                          <div className="bg-[#bc955c]/10 p-1 rounded-full text-[#bc955c] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                          <div>
                                                            <span className="block text-xs text-[#bc955c] font-bold uppercase tracking-wider mb-0.5">Sueldo Base Mensual</span>
                                                            \${vacante?.salario?.toLocaleString()} MXN
                                                          </div>
                                                        </li>
                                                        {vacante?.prestaciones?.map((p: any, idx: number) => (
                                                          <li key={idx} className="flex items-start gap-3">
                                                            <div className="bg-[#bc955c]/10 p-1 rounded-full text-[#bc955c] mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                                                            <span>{p?.descripcion}</span>
                                                          </li>
                                                        ))}
                                                        {(!vacante?.prestaciones || vacante.prestaciones.length === 0) && (
                                                          <li className="flex items-start gap-3 text-slate-500 italic">
                                                            <div className="bg-slate-100 p-1 rounded-full text-slate-400 mt-0.5 shrink-0"><Info className="w-4 h-4" /></div>
                                                            Prestaciones conforme a la ley
                                                          </li>
                                                        )}
                                                      </ul>
                                                    </div>
                                                    
                                                    <div className="mt-8 bg-[#003B5C]/5 p-6 rounded-2xl border border-[#003B5C]/10 text-center">
                                                      <Sparkles className="w-8 h-8 text-[#003B5C] mx-auto mb-3" />
                                                      <h4 className="font-bold text-[#003B5C] mb-2">Match Destacado</h4>
                                                      <p className="text-xs text-slate-600 leading-relaxed">
                                                        Esta vacante presenta un nivel de compatibilidad del <strong>{scoreTotal}%</strong> de acuerdo a las habilidades, ubicación e intereses registrados en el perfil del candidato.
                                                      </p>
                                                    </div>
                                                  </div>
                                                </div>

                                              </div>
                                            </div>
                                          );
                                        })() : (
                                          <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-50/50">
                                            <div className="bg-white p-6 rounded-full shadow-sm mb-6 border border-slate-100">
                                              <Search className="w-12 h-12 text-slate-300" />
                                            </div>
                                            <h3 className="text-xl font-bold text-slate-700 mb-2">Selecciona una vacante</h3>
                                            <p className="text-slate-500 text-center max-w-sm">
                                              Haz clic en alguna de las vacantes compatibles de la lista izquierda para visualizar y analizar sus detalles completos.
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    </>
                                  );
                                })()}
                              </div>
                            </div>
                      )}

                      {/* TAB 3: EVENTOS */}`;

  const newContent = content.substring(0, startIndex) + newBlock + content.substring(endIndex + 22);
  fs.writeFileSync(path, newContent, 'utf8');
  console.log("Replaced block successfully!");
} else {
  console.log("Could not find block boundaries!");
}
