const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const startMarker = `<div className="relative">
                            <input
                              type="text"
                              placeholder="Buscar por nombre o RFC…"`;

const i1 = content.indexOf(startMarker);
if(i1 !== -1) {
  // Find the exact end marker we want to keep
  const keepMarker = `</div>
                      )}
                    </div>
                  </div>
                )}

                {/* <!-- SUB-VISTA EMPRESA (proxy) --> */}`;
  const i2 = content.indexOf(keepMarker, i1);
  if(i2 !== -1) {
    const replacement = `<div className="pt-2">
                            <EmpresaSearchSelector
                              placeholder="Buscar empresa por Razón Social, Nombre Comercial o RFC..."
                              showRecent={true}
                              onSelect={(emp) => handleSelectProxyEmpresa(emp)}
                            />
                          </div>
                        `;
    content = content.substring(0, i1) + replacement + content.substring(i2);
  }
}

fs.writeFileSync(path, content, 'utf8');
console.log("Success");
