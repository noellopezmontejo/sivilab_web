const fs = require('fs');
let content = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

const contentStr = `
            ) : consejeroTab === 'prospectos' && (activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER')) ? (
              <CallCenterProspectosTab token={token} userInfo={userInfo} />
`;
if (!content.includes('<CallCenterProspectosTab')) {
  content = content.replace("            ) : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? (", contentStr + "            ) : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? (");
}

content = content.replace("{userInfo?.rol?.includes('CALL CENTER') && (", "{(activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER')) && (");

fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', content);
console.log('Fixed ConsejeroView');
