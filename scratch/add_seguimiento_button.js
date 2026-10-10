const fs = require('fs');
const path = 'frontend/src/components/SeguimientoCandidato.tsx';
let content = fs.readFileSync(path, 'utf8');

// Update interfaces
content = content.replace(
  'consejeroObservacion: string | null;',
  'consejeroObservacion: string | null;\n  cveAtencion?: number;\n  cveVacante?: number;'
);

content = content.replace(
  'buscadorNombre: string;',
  'buscadorNombre: string;\n  onOpenSeguimiento?: (candidato: any) => void;'
);

content = content.replace(
  'export function SeguimientoCandidato({ token, buscadorId, buscadorNombre }: SeguimientoCandidatoProps) {',
  'export function SeguimientoCandidato({ token, buscadorId, buscadorNombre, onOpenSeguimiento }: SeguimientoCandidatoProps) {'
);

// Add the button to the card
const targetButtonArea = `                    <span className={\`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border \${post.estatus === 'Rechazado' ? 'bg-red-50 text-red-700 border-red-200' : post.estatus === 'Colocado' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : post.estatus === 'Cancelado' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-amber-50 text-amber-700 border-amber-200'}\`}>
                      {post.estatus || 'En Proceso'}
                    </span>
                  </div>`;

const replacementButtonArea = `                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className={\`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border \${post.estatus === 'Rechazado' ? 'bg-red-50 text-red-700 border-red-200' : post.estatus === 'Colocado' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : post.estatus === 'Cancelado' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-amber-50 text-amber-700 border-amber-200'}\`}>
                        {post.estatus || 'En Proceso'}
                      </span>
                      {onOpenSeguimiento && post.cveVacante && (
                        <button 
                          onClick={() => onOpenSeguimiento({
                            buscador: { id: buscadorId, nombre: buscadorNombre },
                            vacante: { id: post.cveVacante },
                            cveEnvio: post.cveAtencion,
                            colocado: post.estatus === 'Colocado' ? 'S' : 'N',
                            status: post.estatus === 'Colocado' ? 4 : post.estatus === 'Rechazado' ? 3 : post.estatus === 'Cancelado' ? 5 : 2,
                            fechaRechazo: post.fechaRechazo
                          })}
                          className="bg-white border border-[#bc955c] hover:bg-[#bc955c] hover:text-white text-[#bc955c] font-bold text-[9px] uppercase px-3 py-1.5 rounded transition-colors shadow-sm"
                        >
                          Seguimiento
                        </button>
                      )}
                    </div>
                  </div>`;

content = content.replace(targetButtonArea, replacementButtonArea);

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
