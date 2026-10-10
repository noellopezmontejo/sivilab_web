import re
import sys

path = r'd:\2026\VisualCode\SivilabWeb\frontend\src\views\ConsejeroView.tsx'

with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

target = "<SeguimientoCandidato token={token} seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante} />"
replacement = "<SeguimientoCandidato token={token} buscadorId={proxyBuscador.id || proxyBuscador.cveSolicitante} buscadorNombre={`${proxyBuscador.nombre || ''} ${proxyBuscador.paterno || ''}`.trim() || 'Candidato'} />"

content = content.replace(target, replacement)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")
