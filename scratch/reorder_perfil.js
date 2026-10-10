const fs = require('fs');
const path = 'd:\\2026\\VisualCode\\SivilabWeb\\frontend\\src\\views\\ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const tab1StartMarker = `{/* TAB 1: PERFIL */}
                    {buscadorProxyTab === 'perfil' && (
                      <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-3 gap-8">`;
                      
const tab1EndMarker = `                      </div>
                    )}

                    {/* TAB 2: OFERTAS Y MATCH */}`;

const startIndex = content.indexOf(tab1StartMarker);
const endIndex = content.indexOf(tab1EndMarker);

if (startIndex === -1 || endIndex === -1) {
  console.error("Markers not found");
  process.exit(1);
}

const newTab1 = `{/* TAB 1: PERFIL */}
                    {buscadorProxyTab === 'perfil' && (
                      <div className="animate-fade-in space-y-8">
                        {/* Seccion 1: Botones de Accion */}
                        <div>
                          <h4 className="text-sm font-bold text-[#13322e] uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">Acciones de Perfil</h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <button
                              onClick={async () => {
                                try {
                                  const fullProfile = await api.getBuscadorProfileById(token, proxyBuscador.id);
                                  setEditBuscadorForm({ ...proxyBuscador, ...fullProfile });
                                } catch {
                                  setEditBuscadorForm({ ...proxyBuscador });
                                }
                                setShowEditBuscadorModal(true);
                              }}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 group-hover:bg-[#6f1827] group-hover:text-white flex items-center justify-center transition-colors">
                                <Edit2 size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Editar Perfil</span>
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => setShowExpedienteModal(true)}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-purple-50 hover:border-purple-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <FileText size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Ver Expediente</span>
                            </button>

                            <button
                              onClick={async () => {
                                const seekerId = proxyBuscador.id || proxyBuscador.cveSolicitante;
                                try {
                                  const fullProfile = await api.getBuscadorProfileById(token, seekerId);
                                  setEditBuscadorForm({ ...proxyBuscador, ...fullProfile });
                                } catch {
                                  setEditBuscadorForm({ ...proxyBuscador });
                                }
                                try {
                                  const solicitudes = await api.getSolicitudes(token, seekerId);
                                  const activeSol = solicitudes.find((s: any) => s.estatus === 1) || solicitudes[0] || null;
                                  setCvActiveSolicitud(activeSol);
                                } catch {
                                  setCvActiveSolicitud(null);
                                }
                                try {
                                  const esc = await api.getEscuelas(token);
                                  const car = await api.getCarreras(token);
                                  setCvCatEscuelas(esc || []);
                                  setCvCatCarreras(car || []);
                                } catch {}
                                setShowGenerarCvModal(true);
                              }}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <Printer size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Generar CV BT</span>
                            </button>
                            
                            <button
                              onClick={() => {
                                setCitaForm({
                                  buscadorId: proxyBuscador?.id || 0,
                                  cveHorario: 1,
                                  fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                                  cveOrigen: 1,
                                  cveUserConsejero: userInfo?.id || 0,
                                  cveUnOperativa: centrosAtencion[0]?.id || 1,
                                  cveTipoCita: programasCitas[0]?.id || 1,
                                  chkEvento: 0,
                                  cveEvento: 0,
                                  cveEstatus: 1,
                                  observaciones: ''
                                });
                                handleSearchBuscadores(\`\${proxyBuscador.nombre} \${proxyBuscador.paterno || ''} \${proxyBuscador.materno || ''}\`);
                                setShowNewCitaModal(true);
                              }}
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 group-hover:bg-rose-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <CalendarPlus size={20} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Agendar Cita</span>
                            </button>
                          </div>
                        </div>

                        {/* Seccion 2: Datos del Perfil (Debajo de los botones) */}
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6f1827]/10 to-[#6f1827]/5 text-[#6f1827] flex items-center justify-center border border-[#6f1827]/10 shadow-inner">
                              <User size={18} strokeWidth={1.5} />
                            </div>
                            <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">Perfil del Candidato</h4>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-medium">
                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Briefcase size={12} /> Puesto de Interés
                              </span>
                              <span className="text-slate-800 font-bold text-sm">
                                {(() => {
                                  const activeSol = seekerSolicitudes?.find(s => s?.estatus === 1 || s?.Estatus === 1);
                                  const pSol = activeSol?.puestoSol || activeSol?.PuestoSol || activeSol?.PUESTO_SOL;
                                  const ocu = activeSol?.ocupacionDesc || activeSol?.OcupacionDesc || proxyBuscador?.ocupacionPrincipal?.descripcion || proxyBuscador?.ocupacion || 'Sin Ocupación Registrada';
                                  return pSol ? (
                                    <>{pSol} <span className="text-slate-400 font-normal text-xs block mt-0.5">{ocu}</span></>
                                  ) : (
                                    <>{ocu}</>
                                  );
                                })()}
                              </span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <GraduationCap size={12} /> Escolaridad
                              </span>
                              <span className="text-slate-700 font-bold text-sm">{proxyBuscador.escolaridad?.descripcion || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <MapPin size={12} /> Municipio
                              </span>
                              <span className="text-slate-700 font-bold text-sm">{proxyBuscador.municipio?.nombre || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Mail size={12} /> Email
                              </span>
                              <span className="text-slate-700 font-bold text-sm truncate" title={proxyBuscador.email}>{proxyBuscador.email || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Phone size={12} /> Teléfono
                              </span>
                              <span className="text-slate-700 font-bold text-sm">{proxyBuscador.telefono || '—'}</span>
                            </div>

                            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                              <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <Award size={12} /> Habilidades
                              </span>
                              <span className="text-slate-700 font-bold text-sm truncate" title={proxyBuscador.habilidades}>{proxyBuscador.habilidades || '—'}</span>
                            </div>
                          </div>
                        </div>
`;

const newContent = content.substring(0, startIndex) + newTab1 + content.substring(endIndex);
fs.writeFileSync(path, newContent, 'utf8');
console.log("Success");
