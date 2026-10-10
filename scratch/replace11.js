const fs = require('fs');
let lines = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8').split('\n');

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

lines.splice(2674, 17, replacement); // 2674 is line 2675
fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', lines.join('\n'));
