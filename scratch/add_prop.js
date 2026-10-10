const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = "<SeguimientoCandidato token={token} buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante} buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''}`.trim() || 'Candidato'} />";
const replacement = "<SeguimientoCandidato token={token} buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante} buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''}`.trim() || 'Candidato'} onOpenSeguimiento={handleOpenSeguimiento} />";

content = content.replace(target, replacement);

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
