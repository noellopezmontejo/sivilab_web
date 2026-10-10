const fs = require('fs');
let lines = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8').split('\n');

const idx = lines.findIndex(l => l.includes('showInscribirEventoModal && proxyBuscador && ('));
if (idx !== -1) {
    lines.splice(idx, 8); // Remove the 8 lines of the modal block
}

fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', lines.join('\n'));
