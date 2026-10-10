const fs = require('fs');
let app = fs.readFileSync('frontend/src/App.tsx', 'utf8');
const replacement = '<button onClick={(e) => { e.preventDefault(); setShowPrivacyModal(true); }} className="hover:text-white/80 hover:underline transition-all outline-none">\\n              Aviso de privacidad\\n            </button>';
app = app.replace(/<a href="#" className="hover:text-white\/80 hover:underline transition-all">\s*Aviso de privacidad\s*<\/a>/, replacement);
fs.writeFileSync('frontend/src/App.tsx', app);
