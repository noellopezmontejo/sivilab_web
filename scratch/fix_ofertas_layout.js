const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('const [selectedProxyJobIndex')) {
  content = content.replace(
    /const \[matchingVacancyModal, setMatchingVacancyModal\] = useState<any>\(null\);/,
    `const [matchingVacancyModal, setMatchingVacancyModal] = useState<any>(null);\n    const [selectedProxyJobIndex, setSelectedProxyJobIndex] = useState<number>(0);`
  );
}

const pattern = /(\{\/\*\s*TAB 2: OFERTAS MATCH\s*\*\/\}\s*\{buscadorProxyTab === 'ofertas' && \().*?(\)\}\s*\{\/\*\s*TAB 3: EVENTOS\s*\*\/\})/s;

const replacement = `{/* TAB 2: OFERTAS MATCH */}
                      {buscadorProxyTab === 'ofertas' && (
                        <div className="animate-fade-in flex flex-col h-[700px] border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                           <div className="flex items-center justify-between border-b border-gob-border pb-3 bg-white px-5 pt-4 shrink-0">
                              <h4 className="text-sm font-bold text-[#611232] uppercase flex items-center gap-2">
                                <Zap className="w-5 h-5 text-emerald-500" />
                                Recomendaciones del SNE Match Engine
                              </h4>
                              <span className="text-[10px] text-slate-500 font-bold uppercase">
                                {proxyBuscadorJobs?.length || 0} Vacantes Compatibles en SIVILAB
                              </span>
                           </div>

                           <div className="flex-1 flex overflow-hidden">
                              {/* Lista de Empleos (Master) */}
                              <div className="w-[350px] border-r border-slate-200 bg-white flex flex-col overflow-y-auto">
                                {proxyBuscadorJobs && proxyBuscadorJobs.length > 0 ? (
                                  <div className="flex flex-col gap-3 p-3">
                                    {proxyBuscadorJobs.map((rec: any, idx: number) => {
                                      const vacante = rec.vacante;
                                      const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                      const isSelected = selectedProxyJobIndex === idx;
                                      const matchLabel = scoreTotal >= 85 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : scoreTotal >= 70 ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-amber-700 bg-amber-50 border-amber-200';
                                      
                                      return (
                                        <div 
                                          key={vacante?.id || idx} 
                                          onClick={() => setSelectedProxyJobIndex(idx)}
                                          className={\`p-4 rounded-xl border transition-all cursor-pointer \${isSelected ? 'border-[#4a90e2] shadow-md ring-1 ring-[#4a90e2]' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm bg-white'}\`}
                                        >
                                          <div className="flex justify-between items-start mb-1">
                                            <span className={\`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded border \${matchLabel}\`}>
                                              ⚡ {scoreTotal}% Match
                                            </span>
                                            <button className="text-slate-400 hover:text-slate-600 transition-colors">
                                              <MoreVertical className="w-4 h-4" />
                                            </button>
                                          </div>
                                          
                                          <h4 className="text-base font-bold text-slate-800 leading-tight mb-1">{vacante?.puestoOfrecido}</h4>
                                          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 mb-2">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-[#4a90e2]" />
                                            <span className="font-bold truncate" title={vacante?.empresa?.nombre}>{vacante?.empresa?.nombre}</span>
                                          </div>
                                          
                                          <div className="flex flex-col gap-1.5 text-[11px] text-slate-500">
                                            <div className="flex items-center gap-1.5">
                                              <MapPin className="w-3 h-3" />
                                              <span className="truncate">{vacante?.municipio?.nombre}, {vacante?.entidadFederativa?.nombre}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                              <DollarSign className="w-3 h-3" />
                                              <span className="font-bold text-slate-700">\${vacante?.salario?.toLocaleString()} <span className="font-normal text-slate-400">(Mensual)</span></span>
                                            </div>
                                          </div>
                                          
                                          <div className="mt-3 flex justify-between items-center text-[10px] text-slate-400">
                                            <span>{vacante?.fechaPublicacion ? new Date(vacante.fechaPublicacion).toLocaleDateString() : 'Activo'}</span>
                                            <span className="bg-slate-100 px-2 py-1 rounded-full text-slate-500 font-medium border border-slate-200">Vista</span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-500">
                                    <Zap className="w-10 h-10 text-slate-200 mb-3" />
                                    <p className="text-xs font-bold uppercase tracking-wider mb-1">Sin recomendaciones</p>
                                    <p className="text-[10px]">Verifica el perfil de ocupación.</p>
                                  </div>
                                )}
                              </div>

                              {/* Detalle de Oferta (Detail) */}
                              <div className="flex-1 bg-white overflow-y-auto p-6">
                                {proxyBuscadorJobs && proxyBuscadorJobs.length > 0 && proxyBuscadorJobs[selectedProxyJobIndex] ? (() => {
                                  const rec = proxyBuscadorJobs[selectedProxyJobIndex];
                                  const vacante = rec.vacante;
                                  const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                  
                                  return (
                                    <div className="animate-fade-in max-w-2xl mx-auto">
                                      <div className="mb-6">
                                        <h2 className="text-2xl font-extrabold text-slate-800 mb-1">{vacante?.puestoOfrecido}</h2>
                                        <p className="text-sm font-bold text-[#bc955c] uppercase mb-4">{vacante?.escolaridad?.descripcion || 'Sin experiencia requerida'}</p>
                                        
                                        <div className="flex items-center gap-2 mb-2 text-sm text-slate-700">
                                          <div className="flex items-center bg-slate-100 rounded px-1.5 py-0.5 border border-slate-200">
                                            <span className="font-bold text-slate-800 text-xs mr-1">{scoreTotal}%</span>
                                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                          </div>
                                          <span className="font-bold">{vacante?.empresa?.nombre}</span>
                                          <span className="text-slate-400 text-xs">Empresa verificada SIVILAB</span>
                                        </div>
                                        
                                        <div className="flex items-center gap-1.5 text-slate-500 text-sm mb-6">
                                          <CheckCircle2 className="w-4 h-4 text-[#4a90e2]" />
                                          <span>{vacante?.municipio?.nombre}, {vacante?.entidadFederativa?.nombre}</span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 pb-6 mb-6">
                                          <button 
                                            onClick={() => {
                                              api.canalizarManual(token, proxyBuscador.id, vacante?.id).then((res) => { if (res.envioId) setPrintEnvioId(res.envioId);
                                                toast.success(\`Canalización registrada para: \${vacante?.puestoOfrecido}\`);
                                              }).catch((err) => toast.error(err.message || 'Ocurrió un error al canalizar al buscador.'));
                                            }}
                                            className="bg-[#003B5C] hover:bg-[#002D47] text-white font-bold text-sm px-6 py-2.5 rounded-full transition-all shadow-md"
                                          >
                                            Canalizar Candidato
                                          </button>
                                          
                                          <button onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })} className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 p-2.5 rounded-full transition-all" title="Ver desglose del Match">
                                            <Info className="w-5 h-5" />
                                          </button>
                                          
                                          <button className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 p-2.5 rounded-full transition-all" title="Compartir vacante">
                                            <Share2 className="w-5 h-5" />
                                          </button>

                                          <button className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 p-2.5 rounded-full transition-all" title="Ocultar de resultados">
                                            <EyeOff className="w-5 h-5" />
                                          </button>
                                          
                                          <button className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 p-2.5 rounded-full transition-all" title="Más opciones">
                                            <MoreHorizontal className="w-5 h-5" />
                                          </button>
                                        </div>
                                      </div>

                                      <div className="mb-8">
                                        <h3 className="text-lg font-bold text-slate-800 mb-4">Resumen de la oferta</h3>
                                        <div className="space-y-3 text-sm text-slate-700">
                                          <div className="flex items-start gap-3">
                                            <DollarSign className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                                            <span><strong className="font-semibold">\${vacante?.salario?.toLocaleString()} (Mensual)</strong> + Prestaciones</span>
                                          </div>
                                          <div className="flex items-start gap-3">
                                            <Briefcase className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                                            <span>{vacante?.tipoContrato?.descripcion || 'Contrato por tiempo indeterminado'}</span>
                                          </div>
                                          <div className="flex items-start gap-3">
                                            <Clock className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                                            <span>{vacante?.tipoEmpleo?.descripcion || 'Tiempo Completo'}</span>
                                          </div>
                                          <div className="flex items-start gap-3">
                                            <Building className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                                            <span>{vacante?.modalidad?.descripcion || 'Presencial'}</span>
                                          </div>
                                        </div>
                                      </div>

                                      <div>
                                        <h3 className="text-lg font-bold text-slate-800 mb-4">Descripción de la oferta</h3>
                                        <div className="text-sm text-slate-600 whitespace-pre-line leading-relaxed mb-6">
                                          {vacante?.descripcion || 'No se proporcionó descripción.'}
                                        </div>
                                        
                                        {vacante?.conocimientosGenerales && (
                                          <div className="mb-6">
                                            <h4 className="text-base font-bold text-slate-800 mb-2">Conocimientos</h4>
                                            <div className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                                              {vacante?.conocimientosGenerales}
                                            </div>
                                          </div>
                                        )}
                                        
                                        <div className="mb-6">
                                          <h4 className="text-base font-bold text-slate-800 mb-2">Requisitos</h4>
                                          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1">
                                            <li>Escolaridad: {vacante?.escolaridad?.descripcion}</li>
                                            {vacante?.idiomas?.map((i: any, idx: number) => (
                                              <li key={idx}>Idioma: {i.idioma?.descripcion} (Nivel: {i.nivel?.descripcion})</li>
                                            ))}
                                            <li>Disponibilidad de cambio de residencia: {vacante?.disponibilidadRadicarFuera ? 'Sí' : 'No'}</li>
                                            <li>Disponibilidad para viajar: {vacante?.disponibilidadViajar ? 'Sí' : 'No'}</li>
                                            <li>Rango de edad: {vacante?.edadMinima} a {vacante?.edadMaxima} años</li>
                                          </ul>
                                        </div>

                                        <div className="mb-6">
                                          <h4 className="text-base font-bold text-slate-800 mb-2">Te ofrecemos</h4>
                                          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1">
                                            <li>Sueldo base de \${vacante?.salario?.toLocaleString()} al mes</li>
                                            {vacante?.prestaciones?.map((p: any, idx: number) => (
                                              <li key={idx}>{p?.descripcion}</li>
                                            ))}
                                          </ul>
                                        </div>

                                      </div>
                                    </div>
                                  );
                                })() : (
                                  <div className="h-full flex items-center justify-center">
                                    <p className="text-slate-400">Selecciona una vacante de la lista para ver sus detalles</p>
                                  </div>
                                )}
                              </div>
                           </div>
                        </div>
                      )}

                      {/* TAB 3: EVENTOS */}`;

if (pattern.test(content)) {
  const newContent = content.replace(pattern, replacement);
  fs.writeFileSync(path, newContent, 'utf8');
  console.log("Regex replaced successfully!");
} else {
  console.log("Pattern NOT found in file.");
}
