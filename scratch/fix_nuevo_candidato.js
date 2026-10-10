const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add state for showNewBuscadorModal
const stateMarker = `const [showEditBuscadorModal, setShowEditBuscadorModal] = useState(false);`;
const stateReplace = `const [showEditBuscadorModal, setShowEditBuscadorModal] = useState(false);
  const [showNewBuscadorModal, setShowNewBuscadorModal] = useState(false);`;

if(content.includes(stateMarker)) {
  content = content.replace(stateMarker, stateReplace);
}

// 2. Fix the Nuevo Candidato onClick
const btnClickMarker = `onClick={() => {
                              setEditBuscadorForm({
                                nombre: '',
                                paterno: '',
                                materno: '',
                                rfc: '',
                                curp: '',
                                email: '',
                                telefono: '',
                                password: '',
                                cveEstados: 30,
                                cveMunicipios: 1,
                                cveLocalidad: 1,
                                direccion: '',
                                numExterior: '',
                                codigoPostal: '',
                                cveEstadoCivil: 1,
                                cveEscolaridad: 1,
                                folio: ''
                              });
                              setShowEditBuscadorModal(true);
                            }}
                            className="bg-gradient-to-r from-[#6f1827]`;
const btnClickReplace = `onClick={() => {
                              setShowNewBuscadorModal(true);
                            }}
                            className="bg-gradient-to-r from-[#6f1827]`;

if(content.includes(btnClickMarker)) {
  content = content.replace(btnClickMarker, btnClickReplace);
}

// 3. Render NuevoBuscadorModal
const renderModalMarker = `{showEditBuscadorModal && (`;
const renderModalReplace = `{showNewBuscadorModal && (
        <NuevoBuscadorModal 
          onClose={() => setShowNewBuscadorModal(false)}
          onSuccess={(nuevoId) => {
             setShowNewBuscadorModal(false);
             // Optionally trigger a refresh or select the new candidate here.
          }}
        />
      )}
      
      {showEditBuscadorModal && (`;

if(content.includes(renderModalMarker)) {
  content = content.replace(renderModalMarker, renderModalReplace);
}

// 4. Now about Gamificación tab. Wait! Earlier they said "nos falto la pestaña de gamificacikon".
// Does the user mean the Gamification tab in candidate management sub-tabs? Yes!
// Let's add it.

const subTabsMarker = `<button
                                  onClick={() => setProxyBuscadorTab('seguimiento')}
                                  className={\`flex items-center gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors \${
                                    proxyBuscadorTab === 'seguimiento'
                                      ? 'text-[#6f1827] border-b-2 border-[#6f1827] bg-[#6f1827]/5'
                                      : 'text-slate-500 hover:bg-slate-50 hover:text-[#6f1827]'
                                  }\`}
                                >
                                  <TrendingUp className="w-3.5 h-3.5" /> Seguimiento
                                </button>`;

const subTabsReplace = `<button
                                  onClick={() => setProxyBuscadorTab('seguimiento')}
                                  className={\`flex items-center gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors \${
                                    proxyBuscadorTab === 'seguimiento'
                                      ? 'text-[#6f1827] border-b-2 border-[#6f1827] bg-[#6f1827]/5'
                                      : 'text-slate-500 hover:bg-slate-50 hover:text-[#6f1827]'
                                  }\`}
                                >
                                  <TrendingUp className="w-3.5 h-3.5" /> Seguimiento
                                </button>
                                <button
                                  onClick={() => setProxyBuscadorTab('gamificacion')}
                                  className={\`flex items-center gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors \${
                                    proxyBuscadorTab === 'gamificacion'
                                      ? 'text-[#6f1827] border-b-2 border-[#6f1827] bg-[#6f1827]/5'
                                      : 'text-slate-500 hover:bg-slate-50 hover:text-[#6f1827]'
                                  }\`}
                                >
                                  <Award className="w-3.5 h-3.5" /> Gamificación
                                </button>`;

if(content.includes(subTabsMarker)) {
  content = content.replace(subTabsMarker, subTabsReplace);
}

// 5. Render gamification placeholder or component
const renderSubTabMarker = `{proxyBuscadorTab === 'seguimiento' && (
                                <div className="p-6">
                                  <SeguimientoCandidato />
                                </div>
                              )}`;
const renderSubTabReplace = `{proxyBuscadorTab === 'seguimiento' && (
                                <div className="p-6">
                                  <SeguimientoCandidato />
                                </div>
                              )}
                              {proxyBuscadorTab === 'gamificacion' && (
                                <div className="p-6">
                                  <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 text-center flex flex-col items-center justify-center">
                                    <div className="w-16 h-16 bg-[#bc955c]/10 rounded-full flex items-center justify-center mb-4">
                                      <Award className="w-8 h-8 text-[#bc955c]" />
                                    </div>
                                    <h3 className="text-[#611232] font-bold text-lg mb-2">Gamificación del Candidato</h3>
                                    <p className="text-slate-500 text-sm max-w-md">
                                      El módulo de gamificación para este candidato se encuentra en desarrollo. Próximamente podrá ver sus puntos, insignias y recompensas aquí.
                                    </p>
                                  </div>
                                </div>
                              )}`;
                              
if(content.includes(renderSubTabMarker)) {
  content = content.replace(renderSubTabMarker, renderSubTabReplace);
}

fs.writeFileSync(path, content, 'utf8');
console.log("Success");
