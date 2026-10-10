const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');
const target = "<SeguimientoCandidato token={token} seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante} />";
const replacement = "<SeguimientoCandidato token={token} buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante} buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''}`.trim() || 'Candidato'} />";
content = content.replace(target, replacement);
fs.writeFileSync(path, content, 'utf8');
console.log("Done");
