const fs = require('fs');
let content = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

// Add import
const importStr = "import { CallCenterProspectosTab } from '../components/CallCenterProspectosTab';";
if (!content.includes(importStr)) {
  content = content.replace("import CitaExpedienteModal from '../components/CitaExpedienteModal';", "import CitaExpedienteModal from '../components/CitaExpedienteModal';\n" + importStr);
}

// Add the tab button
const btnStr = `
            {userInfo?.rol?.includes('CALL CENTER') && (
              <button
                onClick={() => setConsejeroTab('prospectos')}
                className={\`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 \${
                  consejeroTab === 'prospectos'
                    ? 'bg-gradient-to-r from-[#8c1c40] to-[#b02350] text-white shadow-md transform scale-[1.02]'
                    : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#8c1c40]'
                }\`}
              >
                <Phone className={\`w-4 h-4 \${consejeroTab === 'prospectos' ? 'text-white' : 'text-slate-400'}\`} />
                Prospectos
              </button>
            )}
`;
if (!content.includes("setConsejeroTab('prospectos')")) {
  content = content.replace("            {hasPermission('SEGUIMIENTO_CANDIDATOS') && (", btnStr + "            {hasPermission('SEGUIMIENTO_CANDIDATOS') && (");
}

// Add the tab content
const contentStr = `
            ) : consejeroTab === 'prospectos' && userInfo?.rol?.includes('CALL CENTER') ? (
              <CallCenterProspectosTab token={token} userInfo={userInfo} />
`;
if (!content.includes("consejeroTab === 'prospectos'")) {
  content = content.replace("            ) : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? (", contentStr + "            ) : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? (");
}

fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', content);
console.log('ConsejeroView patched!');
