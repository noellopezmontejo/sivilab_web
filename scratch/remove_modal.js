const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// remove state
content = content.replace(/const \[matchingBuscadorModal, setMatchingBuscadorModal\] = useState<boolean>\(false\);\n/, '');

// remove modal block
const markerStart = `{/* Modal Match Vacantes (Recomendaciones para el Buscador) */}`;
const markerEnd = `{/* Modal Match Candidatos (Recomendaciones del Motor SNE) */}`;

const i1 = content.indexOf(markerStart);
const i2 = content.indexOf(markerEnd, i1);

if(i1 !== -1 && i2 !== -1) {
  content = content.substring(0, i1) + content.substring(i2);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Removed matchingBuscadorModal successfully");
} else {
  console.log("Markers not found");
}
