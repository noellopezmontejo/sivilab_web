const fs = require('fs');
let app = fs.readFileSync('frontend/src/App.tsx', 'utf8');
app = app.replace(/\\n              Aviso de privacidad\\n            <\/button>/g, '');
app = app.replace('className="hover:text-white/80 hover:underline transition-all outline-none">', 'className="hover:text-white/80 hover:underline transition-all outline-none">\n              Aviso de privacidad\n            </button>');
fs.writeFileSync('frontend/src/App.tsx', app);
