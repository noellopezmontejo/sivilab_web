const fs = require('fs');
let app = fs.readFileSync('frontend/src/App.tsx', 'utf8');

app = app.replace("import { NuevoBuscadorModal } from './components/NuevoBuscadorModal';", "import { NuevoBuscadorModal } from './components/NuevoBuscadorModal';\nimport { AyudaModal } from './components/AyudaModal';");

app = app.replace("const [showNuevoBuscadorModal, setShowNuevoBuscadorModal] = useState(false);\r\n  const [showPrivacyModal, setShowPrivacyModal] = useState(false);", "const [showNuevoBuscadorModal, setShowNuevoBuscadorModal] = useState(false);\r\n  const [showPrivacyModal, setShowPrivacyModal] = useState(false);\r\n  const [showAyudaModal, setShowAyudaModal] = useState(false);");
app = app.replace("const [showNuevoBuscadorModal, setShowNuevoBuscadorModal] = useState(false);\n  const [showPrivacyModal, setShowPrivacyModal] = useState(false);", "const [showNuevoBuscadorModal, setShowNuevoBuscadorModal] = useState(false);\n  const [showPrivacyModal, setShowPrivacyModal] = useState(false);\n  const [showAyudaModal, setShowAyudaModal] = useState(false);");

app = app.replace(
  /<div className="flex items-center gap-1\.5 hover:text-white\/80 cursor-pointer transition-colors">\s*<span>/g,
  '<div onClick={() => setShowAyudaModal(true)} className="flex items-center gap-1.5 hover:text-white/80 cursor-pointer transition-colors">\n              <span>'
);

fs.writeFileSync('frontend/src/App.tsx', app);
console.log('App.tsx updated');
