const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const startMarker = '<div className="relative group">';
const endMarker = '</div>\n                    )}'; // This is the end of the Tarjeta Buscador block

const i1 = content.indexOf(startMarker);
const i2 = content.indexOf(endMarker, i1);

if (i1 !== -1 && i2 !== -1) {
  const newBuscadorSearch = `<div className="pt-2">
                          <BuscadorSearchSelector
                            placeholder="Buscar candidato por nombre, apellidos, CURP o folio."
                            showRecent={true}
                            onSelect={(b) => handleSelectProxyBuscador(b)}
                          />
                        </div>
                      `;
                      
  content = content.substring(0, i1) + newBuscadorSearch + content.substring(i2);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Success");
} else {
  console.log("Could not find markers.");
}
