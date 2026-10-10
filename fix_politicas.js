const fs = require('fs');
let app = fs.readFileSync('frontend/src/App.tsx', 'utf8');

app = app.replace(
  /<a href="#" className="hover:text-white\/80 hover:underline transition-all">\s*(PolÃ­ticas|Políticas) y condiciones\s*<\/a>/,
  '<button onClick={(e) => { e.preventDefault(); setShowPoliticasModal(true); }} className="hover:text-white/80 hover:underline transition-all outline-none">\n              Políticas y condiciones\n            </button>'
);

fs.writeFileSync('frontend/src/App.tsx', app);
console.log('Políticas link fixed');
