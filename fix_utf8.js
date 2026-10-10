const fs = require('fs');

function fixMojibake(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    content = content.replace(/Ã¡/g, 'á');
    content = content.replace(/Ã©/g, 'é');
    content = content.replace(/Ã­/g, 'í');
    content = content.replace(/Ã³/g, 'ó');
    content = content.replace(/Ãº/g, 'ú');
    content = content.replace(/Ã±/g, 'ñ');
    content = content.replace(/Ã\*/g, 'í'); // In case of Ã*
    content = content.replace(/Ã“/g, 'Ó');
    content = content.replace(/Ã /g, 'Á');
    content = content.replace(/Ã‰/g, 'É');
    content = content.replace(/Ã /g, 'Í');
    content = content.replace(/Â¡/g, '¡');
    content = content.replace(/Â¿/g, '¿');
    content = content.replace(/â€”/g, '—');
    content = content.replace(/âœ‰ï¸/g, '✉️');
    content = content.replace(/âš ï¸/g, '⚠️');
    content = content.replace(/âš¡/g, '⚡');
    content = content.replace(/âœ¨/g, '✨');
    content = content.replace(/â†»/g, '↻');
    content = content.replace(/â† /g, '←');
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Fixed', filePath);
}

fixMojibake('D:/2026/VisualCode/SivilabWeb/frontend/src/views/ConsejeroView.tsx');
fixMojibake('D:/2026/VisualCode/SivilabWeb/frontend/src/views/BuscadorView.tsx');
