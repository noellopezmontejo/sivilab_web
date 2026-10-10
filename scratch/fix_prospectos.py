import os
file_path = 'd:\\2026\\VisualCode\\SivilabWeb\\frontend\\src\\views\\ConsejeroView.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target_str = ") : consejeroTab === 'seguimiento' && hasPermission('SEGUIMIENTO_CANDIDATOS') ? ("

if target_str in content and '<CallCenterProspectosTab' not in content:
    replacement = """) : consejeroTab === 'prospectos' && (activeRole === 'CALL_CENTER' || userInfo?.rol?.includes('CALL CENTER')) ? (
          <CallCenterProspectosTab token={token} userInfo={userInfo} />
        """ + target_str
    
    # We replace using just the target string to ignore spacing issues before it
    content = content.replace("          " + target_str, "          " + replacement)
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Fixed via python")
else:
    print("Already fixed or target string not found")
