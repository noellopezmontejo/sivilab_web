const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add buscadorProxyTab state
if (!content.includes("buscadorProxyTab")) {
  content = content.replace(
    "const [cvCatCarreras, setCvCatCarreras] = useState<any[]>([]);",
    "const [cvCatCarreras, setCvCatCarreras] = useState<any[]>([]);\n  const [buscadorProxyTab, setBuscadorProxyTab] = useState<'perfil' | 'ofertas' | 'eventos' | 'solicitud' | 'evaluaciones' | 'seguimiento'>('perfil');"
  );
}

// 2. Add SeguimientoCandidato import if missing
if (!content.includes("import { SeguimientoCandidato }")) {
  content = content.replace(
    "import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';",
    "import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';\nimport { SeguimientoCandidato } from '../components/SeguimientoCandidato';"
  );
}

// 3. Rebuild the proxy buscador view (Header + Navigation + Tabs)
const startMatch = "SUB-VISTA BUSCADOR";
const endMatch = "SUB-VISTA EMPRESA";

const i1 = content.lastIndexOf("{/*", content.indexOf(startMatch));
const i2 = content.lastIndexOf("{/*", content.indexOf(endMatch));

if (i1 !== -1 && i2 !== -1) {
  const newProxyView = `              {/* <!-- SUB-VISTA BUSCADOR (proxy) --> */}
              {consejeroSubView === 'buscador' && proxyBuscador && (
                <div className="space-y-6 animate-fade-in text-slate-800">
                    {/* Header Minimalista (Botón Regresar) */}
                    <div className="flex justify-between items-center bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <div>
                        <span className="px-2 py-0.5 text-[9px] font-bold bg-[#bc955c]/10 text-[#a57f2c] rounded border border-[#bc955c]/20 uppercase tracking-wider font-mono">
                          Modo Gestión Consejero
                        </span>
                        <h3 className="text-lg font-bold text-[#611232] mt-1">
                          {proxyBuscador.nombre} {proxyBuscador.paterno || ''} {proxyBuscador.materno || ''}
                        </h3>
                        <p className="text-[10px] text-slate-500 font-mono">
                          CURP: {proxyBuscador.curp || '-'} | Folio: {proxyBuscador.folio || proxyBuscador.cveSolicitante || proxyBuscador.id || '-'}
                        </p>
                      </div>
                      <button
                        onClick={() => { setConsejeroSubView('menu'); }}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1 border border-slate-300"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        Regresar
                      </button>
                    </div>

                    {/* Navegación Tabstrip */}
                    <div className="flex items-center gap-1 bg-white p-1.5 rounded-lg border border-slate-200 overflow-x-auto shadow-sm">
                      {[
                        { id: 'perfil', label: 'Perfil', icon: User },
                        { id: 'ofertas', label: 'Ofertas (Match)', icon: Zap },
                        { id: 'eventos', label: 'Eventos', icon: Calendar },
                        { id: 'solicitud', label: 'Solicitud Activa', icon: FileText },
                        { id: 'evaluaciones', label: 'Psicometría', icon: Shield },
                        { id: 'seguimiento', label: 'Seguimiento', icon: BarChart2 }
                      ].map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => setBuscadorProxyTab(tab.id as any)}
                          className={\`flex items-center gap-2 px-4 py-2.5 rounded-md font-bold text-[11px] uppercase tracking-wider transition-all whitespace-nowrap \${
                            buscadorProxyTab === tab.id
                              ? 'bg-[#6f1827] text-white shadow-md transform scale-[1.02]'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-[#6f1827]'
                          }\`}
                        >
                          <tab.icon size={14} className={buscadorProxyTab === tab.id ? 'text-white' : 'text-slate-400'} />
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* CONTENIDO TABS */}
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[500px]">
                    
                    {/* TAB 1: PERFIL (Acciones + Grid de Datos) */}
                    {buscadorProxyTab === 'perfil' && (
                      <div className="animate-fade-in space-y-6">
                        {/* Seccion 1: Botones de Acción Superiores */}
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#bc955c]/10 to-[#bc955c]/5 text-[#bc955c] flex items-center justify-center border border-[#bc955c]/20 shadow-inner">
                              <Sparkles size={18} strokeWidth={1.5} />
                            </div>
                            <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">Acciones de Gestión</h4>
                          </div>
                          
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
                              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 hover:shadow-md transition-all group"
                            >
                              <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                                <User size={20} />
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
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide text-center">Expediente</span>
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
                      </div>
                    )}
                    
                    {/* TAB 2: OFERTAS MATCH */}
                    {buscadorProxyTab === 'ofertas' && (
                      <div className="animate-fade-in flex flex-col items-center justify-center py-10">
                         <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                           <Zap size={28} />
                         </div>
                         <h4 className="text-lg font-bold text-slate-700 mb-2">Motor de Emparejamiento</h4>
                         <p className="text-slate-500 text-sm text-center max-w-md mb-6">Encuentra las mejores vacantes compatibles con el perfil de este candidato.</p>
                         <button
                            onClick={() => setMatchingBuscadorModal(true)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-lg shadow-md transition-all flex items-center gap-2"
                          >
                            <Zap size={16} />
                            Ejecutar Match con Vacantes
                          </button>
                      </div>
                    )}

                    {/* TAB 3: EVENTOS */}
                    {buscadorProxyTab === 'eventos' && (
                      <div className="animate-fade-in flex flex-col items-center justify-center py-10">
                         <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                           <Calendar size={28} />
                         </div>
                         <h4 className="text-lg font-bold text-slate-700 mb-2">Eventos de Empleo</h4>
                         <p className="text-slate-500 text-sm text-center max-w-md mb-6">Inscribe al candidato en ferias de empleo o talleres presenciales/virtuales.</p>
                         <button
                            onClick={() => setShowInscribirEventoModal(true)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-lg shadow-md transition-all flex items-center gap-2"
                          >
                            <Calendar size={16} />
                            Inscribir a Evento
                          </button>
                      </div>
                    )}

                    {/* TAB 4: SOLICITUD ACTIVA */}
                    {buscadorProxyTab === 'solicitud' && (
                      <div className="animate-fade-in flex flex-col items-center justify-center py-10">
                         <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                           <FileText size={28} />
                         </div>
                         <h4 className="text-lg font-bold text-slate-700 mb-2">Solicitudes de Empleo</h4>
                         <p className="text-slate-500 text-sm text-center max-w-md mb-6">Gestiona las solicitudes de empleo activas e inactivas del candidato.</p>
                         <button
                            onClick={() => setShowSolicitudModal(true)}
                            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-lg shadow-md transition-all flex items-center gap-2"
                          >
                            <FileText size={16} />
                            Gestionar Solicitudes
                          </button>
                      </div>
                    )}

                    {/* TAB 5: EVALUACIONES PSICOMÉTRICAS */}
                    {buscadorProxyTab === 'evaluaciones' && (
                      <div className="animate-fade-in">
                        <PsicometriaManager token={token} seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante} />
                      </div>
                    )}
                    
                    {/* TAB 6: SEGUIMIENTO */}
                    {buscadorProxyTab === 'seguimiento' && (
                      <div className="animate-fade-in">
                        <SeguimientoCandidato token={token} seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante} />
                      </div>
                    )}
                    </div>
                </div>
              )}
\n`;

  content = content.substring(0, i1) + newProxyView + content.substring(i2);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Success");
} else {
  console.log("Could not find markers internally");
}
