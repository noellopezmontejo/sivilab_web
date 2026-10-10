const fs = require('fs');
let lines = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8').split('\n');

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

lines.splice(2663, 17, replacement); // 0-indexed, so 2664 is 2663
fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', lines.join('\n'));
