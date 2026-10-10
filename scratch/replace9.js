const fs = require('fs');
let c = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

const target = `                    {/* TAB 4: SOLICITUD ACTIVA */}
                      {buscadorProxyTab === 'solicitud' && (
                        <div className="animate-fade-in flex flex-col items-center justify-center py-10">
                           <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                             <FileText size={28} />
                           </div>
                           <h4 className="text-lg font-bold text-slate-700 mb-2">Solicitudes de Empleo</h4>
                           <p className="text-slate-500 text-sm text-center max-w-md mb-6">Gestiona las solicitudes de empleo activas e inactivas del candidato.</p>
                           <button
                              onClick={() => setShowSolicitudModal(true)}
                              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-lg shadow-md transition-all flex items-center gap-2"
                            >
                              <FileText size={16} />
                              Gestionar Solicitudes
                            </button>
                        </div>
                      )}`;

const replacement = `                    {/* TAB 4: SOLICITUD ACTIVA */}
                      {buscadorProxyTab === 'solicitud' && proxyBuscador && (
                        <div className="animate-fade-in w-full">
                          <BuscadorSolicitudModal
                            isOpen={true}
                            isInline={true}
                            onClose={() => {}}
                            token={token || ''}
                            seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante}
                            seekerName={\`\${proxyBuscador.nombre || ''} \${proxyBuscador.paterno || ''} \${proxyBuscador.materno || ''}\`}
                            onSolicitudUpdated={refreshSeekerSolicitudes}
                          />
                        </div>
                      )}`;

c = c.replace(target, replacement);

fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', c);
