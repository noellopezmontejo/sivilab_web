const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const startMarker = "{/* Tab Navigation for Counselor */}";
const endMarker = "          {/* TAB CONTENT */}";

const i1 = content.indexOf(startMarker);
const i2 = content.indexOf(endMarker, i1);

if (i1 !== -1 && i2 !== -1) {
  // We need to replace everything from `i1` up to `i2` (but stopping right before i2)
  // Let's grab the slice up to the last `</div>` before i2.
  const slice = content.substring(i1, i2);
  const lastDivEnd = slice.lastIndexOf("</div>");
  
  if (lastDivEnd !== -1) {
    const newTabs = `{/* Menú de Pestañas Superiores (Tabstrip Premium) */}
          <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-2 items-center justify-start">
            <button
              onClick={() => {
                setConsejeroTab('agenda');
                setCitaForm({
                  buscadorId: 0,
                  cveHorario: 1,
                  fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                  cveOrigen: 1,
                  cveUserConsejero: 0,
                  cveUnOperativa: 1,
                  cveTipoCita: 1,
                  chkEvento: 0,
                  cveEvento: 0,
                  cveEstatus: 1,
                  observaciones: ''
                });
                handleSearchBuscadores('');
              }}
              className={\`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 \${
                consejeroTab === 'agenda'
                  ? 'bg-gradient-to-r from-[#6f1827] to-[#8c1c40] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#6f1827]'
              }\`}
            >
              <Calendar className={\`w-4 h-4 \${consejeroTab === 'agenda' ? 'text-white' : 'text-slate-400'}\`} />
              Bandeja de Citas
            </button>
            
            <button
              onClick={() => {
                setConsejeroTab('asignar');
                setCitaForm({
                  buscadorId: 0,
                  cveHorario: 1,
                  fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                  cveOrigen: 1,
                  cveUserConsejero: 0,
                  cveUnOperativa: 1,
                  cveTipoCita: 1,
                  chkEvento: 0,
                  cveEvento: 0,
                  cveEstatus: 1,
                  observaciones: ''
                });
                handleSearchBuscadores('');
              }}
              className={\`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 \${
                consejeroTab === 'asignar'
                  ? 'bg-gradient-to-r from-[#6f1827] to-[#8c1c40] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#6f1827]'
              }\`}
            >
              <CalendarPlus className={\`w-4 h-4 \${consejeroTab === 'asignar' ? 'text-white' : 'text-slate-400'}\`} />
              Asignación de Citas
            </button>
            
            <button
              onClick={() => {
                setConsejeroTab('gestion');
                setConsejeroSubView('menu');
                handleSearchBuscadores('');
                handleSearchEmpresas('');
              }}
              className={\`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 \${
                consejeroTab === 'gestion'
                  ? 'bg-gradient-to-r from-[#4a90e2] to-[#357abd] text-white shadow-md transform scale-[1.02]'
                  : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#4a90e2]'
              }\`}
            >
              <FolderOpen className={\`w-4 h-4 \${consejeroTab === 'gestion' ? 'text-white' : 'text-slate-400'}\`} />
              Gestión de Expedientes
            </button>
            
            {hasPermission('SEGUIMIENTO_CANDIDATOS') && (
              <button
                onClick={() => {
                  setConsejeroTab('seguimiento');
                }}
                className={\`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 \${
                  consejeroTab === 'seguimiento'
                    ? 'bg-gradient-to-r from-[#8c1c40] to-[#b02350] text-white shadow-md transform scale-[1.02]'
                    : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#8c1c40]'
                }\`}
              >
                <Activity className={\`w-4 h-4 \${consejeroTab === 'seguimiento' ? 'text-white' : 'text-slate-400'}\`} />
                Seguimiento
              </button>
            )}
          </div>\n`;

    content = content.substring(0, i1) + newTabs + "\n\n" + content.substring(i2);
    fs.writeFileSync(path, content, 'utf8');
    console.log("Success");
  } else {
    console.log("Could not find closing div for Tab Navigation");
  }
} else {
  console.log("Could not find start or end markers for Main Tabs");
}
