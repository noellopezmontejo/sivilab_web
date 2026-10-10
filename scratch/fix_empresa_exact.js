const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let lines = fs.readFileSync(path, 'utf8').split('\n');

const replacement = `                        <div className="pt-2">
                          <EmpresaSearchSelector
                            placeholder="Buscar empresa por Razón Social, Nombre Comercial o RFC..."
                            showRecent={true}
                            onSelect={(emp) => handleSelectProxyEmpresa(emp)}
                          />
                        </div>`;

lines.splice(2039, 2094 - 2040 + 1, replacement);

fs.writeFileSync(path, lines.join('\n'), 'utf8');
console.log("Replaced lines successfully");
