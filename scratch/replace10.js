const fs = require('fs');
let lines = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8').split('\n');

const idx = lines.findIndex(l => l.includes('showSolicitudModal && proxyBuscador && ('));
if (idx !== -1) {
    // Need to find where the block ends.
    // Assuming it's 11 lines long based on the output
    lines.splice(idx - 1, 12); // also remove the comment
}

fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', lines.join('\n'));
