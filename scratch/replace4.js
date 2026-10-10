const fs = require('fs');
let c = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

const target = `                      {/* TAB 3: EVENTOS */}
                      {buscadorProxyTab === 'eventos' && (
                        <div className="animate-fade-in flex flex-col items-center justify-center py-10">
                           <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                             <Calendar size={28} />
                           </div>
                           <h4 className="text-lg font-bold text-slate-700 mb-2">Eventos de Empleo</h4>
                           <p className="text-slate-500 text-sm text-center max-w-md mb-6">Inscribe al candidato en ferias de empleo o talleres presenciales/virtuales.</p>
                           <button
                              onClick={() => setShowInscribirEventoModal(true)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-lg shadow-md transition-all flex items-center gap-2"
                            >
                              <Calendar size={16} />
                              Inscribir a Evento
                            </button>
                        </div>
                      )}`;

const replacement = `                      {/* TAB 3: EVENTOS */}
                      {buscadorProxyTab === 'eventos' && (
                        <div className="animate-fade-in w-full">
                          <InscribirEventoModal
                            token={token || ''}
                            buscadorId={proxyBuscador.id}
                            hasActiveSession={!!currentSession && currentSession.buscadorId === proxyBuscador.id}
                          />
                        </div>
                      )}`;

c = c.replace(target, replacement);
fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', c);
