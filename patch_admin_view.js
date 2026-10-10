const fs = require('fs');
let content = fs.readFileSync('frontend/src/views/AdminView.tsx', 'utf8');

// Inject import
content = content.replace("import { AdminGamificacionModal } from '../components/AdminGamificacionModal';", "import { AdminGamificacionModal } from '../components/AdminGamificacionModal';\nimport { AdminPoliticasModal } from '../components/AdminPoliticasModal';");

// Inject state
content = content.replace("const [showAdminGamificacionModal, setShowAdminGamificacionModal] = useState(false);", "const [showAdminGamificacionModal, setShowAdminGamificacionModal] = useState(false);\n  const [showAdminPoliticasModal, setShowAdminPoliticasModal] = useState(false);");

// Inject button
const btnBlock = `
            <button 
              onClick={() => setShowAdminPoliticasModal(true)}
              className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer col-span-2 sm:col-span-1"
            >
              📝 Editar Políticas (HTML)
            </button>
`;

// Looking for ⚙️ Config. del Portal
content = content.replace('⚙️ Config. del Portal\n            </button>', '⚙️ Config. del Portal\n            </button>' + btnBlock);
content = content.replace('âš™ï¸  Config. del Portal\n            </button>', 'âš™ï¸  Config. del Portal\n            </button>' + btnBlock);
content = content.replace('âš™ï¸  Config. del Portal\r\n            </button>', 'âš™ï¸  Config. del Portal\r\n            </button>' + btnBlock);

// Inject modal
const modalBlock = `
      {showAdminPoliticasModal && (
        <AdminPoliticasModal onClose={() => setShowAdminPoliticasModal(false)} />
      )}
`;

content = content.replace('</div>\n  );\n}\n', modalBlock + '\n</div>\n  );\n}\n');
content = content.replace('</div>\r\n  );\r\n}\r\n', modalBlock + '\r\n</div>\r\n  );\r\n}\r\n');
content = content.replace('</div>\r\n  );\r\n}', modalBlock + '\r\n</div>\r\n  );\r\n}');
content = content.replace('</div>\n  );\n}', modalBlock + '\n</div>\n  );\n}');

fs.writeFileSync('frontend/src/views/AdminView.tsx', content);
console.log('AdminView.tsx patched');
