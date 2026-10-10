const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace uniqueUnidades calculation and filter logic
content = content.replace(
  /const uniqueUnidades = Array\.from\(new Set\(proxyBuscadorJobs\?\.map\(\(r: any\) => r\.vacante\?\.unidadOperativa\?\.nombre \|\| r\.vacante\?\.empresa\?\.unidadOperativa\?\.nombre\)\.filter\(Boolean\)\)\) as string\[\];/,
  `// uniqueUnidades will be driven by centrosAtencion`
);

content = content.replace(
  /const mUnidad = matchUnidadFilter \? \(v\?\.unidadOperativa\?\.nombre === matchUnidadFilter \|\| v\?\.empresa\?\.unidadOperativa\?\.nombre === matchUnidadFilter\) : true;/,
  `// Attempt to match by name if the property exists, otherwise match by ID if matchUnidadFilter is an ID, or skip if neither exists.
                                    const mUnidad = matchUnidadFilter ? 
                                      (v?.unidadOperativa?.nombre === matchUnidadFilter || 
                                       v?.empresa?.unidadOperativa?.nombre === matchUnidadFilter || 
                                       String(v?.cveUnOperativa) === matchUnidadFilter ||
                                       String(v?.empresa?.cveUnOperativa) === matchUnidadFilter) : true;`
);

// Replace the Unidades select
content = content.replace(
  /\{uniqueUnidades\.map\(\(u, i\) => <option key=\{i\} value=\{u\}>\{u\}<\/option>\)\}/,
  `{centrosAtencion?.map((c: any) => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}`
);

fs.writeFileSync(path, content, 'utf8');
console.log("Updated Unidades Operativas select to use centrosAtencion.");
