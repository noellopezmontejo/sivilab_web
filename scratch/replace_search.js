const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const startMarker = "{/* Tarjeta Buscador */}";
const endMarker = "{/* Tarjeta Empresa */}";

const i1 = content.indexOf(startMarker);
const i2 = content.indexOf(endMarker, i1);

if (i1 !== -1 && i2 !== -1) {
  const newBuscadorBlock = `{/* Tarjeta Buscador */}
                    {hasPermission('ADMIN_BUSCADORES') && (
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-5">
                        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#6f1827]/10 to-[#6f1827]/5 text-[#6f1827] border border-[#6f1827]/20 shadow-inner">
                            <User size={18} strokeWidth={1.5} />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">Gestionar Candidato</h3>
                            <p className="text-[10px] text-slate-500 mt-0.5">Búsqueda rápida y registro de nuevos perfiles</p>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => {
                              setNewBuscadorForm({
                                nombre: '',
                                paterno: '',
                                materno: '',
                                rfc: '',
                                curp: '',
                                email: '',
                                telefono: '',
                                password: '',
                                cveEstados: 30,
                                cveMunicipios: 1,
                                cveLocalidad: 1,
                                direccion: '',
                                numExterior: '',
                                codigoPostal: '',
                                cveEstadoCivil: 1,
                                cveEscolaridad: 1,
                                folio: ''
                              });
                              setShowNewBuscadorModal(true);
                            }}
                            className="bg-gradient-to-r from-[#6f1827] to-[#8c1c40] hover:from-[#5a1320] hover:to-[#731633] text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-md hover:shadow-lg transition-all ml-auto shrink-0 transform hover:scale-[1.02]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Nuevo Candidato
                          </button>
                        </div>
                        
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-slate-400 group-focus-within:text-[#6f1827] transition-colors" />
                          </div>
                          <input
                            type="text"
                            placeholder="Buscar rápidamente por nombre, CURP o folio..."
                            value={buscadorSearch}
                            onChange={(e) => handleSearchBuscadores(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#6f1827]/20 focus:border-[#6f1827] focus:bg-white transition-all text-slate-800 placeholder:text-slate-400 shadow-sm"
                          />
                          {buscadorSearchResults.length > 0 && (
                            <ul className="absolute z-20 w-full bg-white border border-slate-200 rounded-xl shadow-2xl mt-2 divide-y divide-slate-100 max-h-60 overflow-y-auto overflow-x-hidden transform origin-top transition-all">
                              {buscadorSearchResults.map((b: any) => (
                                <li
                                  key={b.id}
                                  className="px-4 py-3 cursor-pointer hover:bg-slate-50 transition-colors flex justify-between items-center group/item"
                                  onClick={() => handleSelectProxyBuscador(b)}
                                >
                                  <div>
                                    <p className="text-xs font-bold text-slate-800 group-hover/item:text-[#6f1827] transition-colors">{b.nombre} {b.paterno} {b.materno}</p>
                                    <p className="text-[10px] text-slate-500 font-mono mt-1">
                                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 mr-2">CURP: {b.curp}</span>
                                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">Folio: {b.folio || b.cveSolicitante || b.id}</span>
                                    </p>
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover/item:text-[#6f1827] group-hover/item:translate-x-1 transition-all" />
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 italic flex items-center gap-1"><Info className="w-3 h-3" /> Escribe al menos 2 caracteres para visualizar resultados</p>
                        
                        {recentBuscadores.length > 0 && (
                          <div className="pt-4 border-t border-slate-100 mt-2">
                            <p className="text-[9px] font-extrabold text-[#6f1827] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                              <Clock className="w-3 h-3" /> Últimos perfiles consultados
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {recentBuscadores.map((b: any) => (
                                <button
                                  key={b.id}
                                  onClick={() => handleSelectProxyBuscador(b)}
                                  className="bg-white border border-[#6f1827]/20 rounded-lg px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-[#6f1827] hover:text-white hover:border-[#6f1827] transition-all flex items-center gap-1.5 shadow-sm transform hover:-translate-y-0.5"
                                  title={\`\${b.nombre} \${b.paterno} \${b.materno || ''}\`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#6f1827] inline-block"></span>
                                  {b.nombre} {b.paterno}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    `;
                    
  content = content.substring(0, i1) + newBuscadorBlock + content.substring(i2);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Success");
} else {
  console.log("Could not find start or end markers for Buscador Block");
}
