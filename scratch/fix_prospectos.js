const fs = require('fs');
const filePath = 'd:\\2026\\VisualCode\\SivilabWeb\\frontend\\src\\views\\ConsejeroView.tsx';

let content = fs.readFileSync(filePath, 'utf-8');
const targetStr = ") : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? (";

if (content.includes(targetStr) && !content.includes('<CallCenterProspectosTab')) {
    const replacement = `) : consejeroTab === 'prospectos' && (activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER')) ? (
              <CallCenterProspectosTab token={token} userInfo={userInfo} />
            ` + targetStr;
            
    content = content.replace("          " + targetStr, "          " + replacement);
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log("Fixed via node");
} else {
    console.log("Already fixed or target string not found");
}
