const fs = require('fs');

const path = 'd:\\2026\\VisualCode\\SivilabWeb\\frontend\\src\\views\\ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const regex = /<div className="flex flex-wrap items-center gap-3">[\s\S]*?(?={consejeroSubView === 'empresa' && proxyEmpresa && \()/;
const match = content.match(regex);

if (!match) {
  console.log("Could not match the big regex.");
  process.exit(1);
}

console.log("Match found! Length: ", match[0].length);

const replacement = `<div className="flex flex-wrap items-center gap-3 ml-auto">
                      <button
                        onClick={() => { setConsejeroSubView('menu'); }}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 transition-colors bg-white shadow-sm"
                        title="Volver al Menú Principal"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* TABS NAVEGACIÓN BUSCADOR */}
                  <div className="flex border-b border-gob-border gap-2 pb-px bg-[#f5f5f7] p-2 rounded-t border-t border-x border-gob-border text-left overflow-x-auto custom-scrollbar">
                    <button
                      onClick={() => setBuscadorProxyTab('perfil')}
                      className={\`px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all rounded-t-md cursor-pointer relative whitespace-nowrap \${
                        buscadorProxyTab === 'perfil'
                          ? 'bg-[#6f1827] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                      }\`}
                    >
                      <User size={14} className="inline-block mr-1.5 -mt-0.5" />
                      Perfil
                    </button>
                    <button
                      onClick={() => setBuscadorProxyTab('ofertas')}
                      className={\`px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all rounded-t-md cursor-pointer relative whitespace-nowrap \${
                        buscadorProxyTab === 'ofertas'
                          ? 'bg-[#6f1827] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                      }\`}
                    >
                      <Zap size={14} className="inline-block mr-1.5 -mt-0.5" />
                      Ofertas (Match)
                    </button>
                    <button
                      onClick={() => setBuscadorProxyTab('eventos')}
                      className={\`px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all rounded-t-md cursor-pointer relative whitespace-nowrap \${
                        buscadorProxyTab === 'eventos'
                          ? 'bg-[#6f1827] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                      }\`}
                    >
                      <Calendar size={14} className="inline-block mr-1.5 -mt-0.5" />
                      Eventos
                    </button>
                    <button
                      onClick={() => setBuscadorProxyTab('solicitud')}
                      className={\`px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all rounded-t-md cursor-pointer relative whitespace-nowrap \${
                        buscadorProxyTab === 'solicitud'
                          ? 'bg-[#6f1827] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                      }\`}
                    >
                      <FileText size={14} className="inline-block mr-1.5 -mt-0.5" />
                      Solicitud Activa
                    </button>
                    <button
                      onClick={() => setBuscadorProxyTab('evaluaciones')}
                      className={\`px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all rounded-t-md cursor-pointer relative whitespace-nowrap \${
                        buscadorProxyTab === 'evaluaciones'
                          ? 'bg-[#6f1827] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-800'
                      }\`}
                    >
                      <Shield size={14} className="inline-block mr-1.5 -mt-0.5" />
                      Evaluaciones Psicométricas
                    </button>
                  </div>

                  {/* CONTENIDO TABS */}
                  <div className="bg-white p-6 border-b border-x border-gob-border rounded-b-xl shadow-sm min-h-[400px]">
                    {/* TAB 1: PERFIL */}
                    {buscadorProxyTab === 'perfil' && (
                      <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 space-y-6">
                          <div>
                            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6f1827]/10 to-[#6f1827]/5 text-[#6f1827] flex items-center justify-center border border-[#6f1827]/10 shadow-inner">
                                <User size={18} strokeWidth={1.5} />
                              </div>
                              <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">Perfil del Candidato</h4>
                            </div>
                            <div className="space-y-3 text-xs font-medium">
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5"><Briefcase size={10} /> Puesto de Interés</span>
                                <span className="text-slate-800 font-bold">
                                  {(() => {
                                    const activeSol = seekerSolicitudes?.find(s => s?.estatus === 1 || s?.Estatus === 1);
                                    const pSol = activeSol?.puestoSol || activeSol?.PuestoSol || activeSol?.PUESTO_SOL;
                                    const ocu = activeSol?.ocupacionDesc || activeSol?.OcupacionDesc || proxyBuscador?.ocupacionPrincipal?.descripcion || proxyBuscador?.ocupacion || 'Sin Ocupación Registrada';
                                    return pSol ? (
                                      <>{pSol} <span className="text-slate-500 font-normal">| {ocu}</span></>
                                    ) : (
                                      <>{ocu}</>
                                    );
                                  })()}
                                </span>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5"><GraduationCap size={10} /> Escolaridad</span>
                                <span className="text-slate-700 font-bold">{proxyBuscador.escolaridad?.descripcion || '—'}</span>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5"><MapPin size={10} /> Municipio</span>
                                <span className="text-slate-700 font-bold">{proxyBuscador.municipio?.nombre || '—'}</span>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5"><Mail size={10} /> Email</span>
                                <span className="text-slate-700 font-bold">{proxyBuscador.email || '—'}</span>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5"><Phone size={10} /> Teléfono</span>
                                <span className="text-slate-700 font-bold">{proxyBuscador.telefono || '—'}</span>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[#bc955c] block text-[9px] font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5"><Award size={10} /> Habilidades</span>
                                <span className="text-slate-700 font-bold">{proxyBuscador.habilidades || '—'}</span>
                              </div>
                            </div>
                          </div>
                          
                          {/* Citas Programadas del Candidato */}
                          <div className="pt-4 border-t border-gob-border">
                            <h4 className="text-sm font-bold text-[#13322e] uppercase tracking-wider mb-4">Citas Programadas</h4>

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
                              className="mt-3 bg-[#6f1827] hover:bg-[#58131e] text-white text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded cursor-pointer transition-colors w-full text-center shadow-sm"
                            >
                              Agendar Nueva Cita
                            </button>
                          </div>
                        </div>

                        <div className="lg:col-span-2 space-y-8">
                          <div>
                            <h4 className="text-sm font-bold text-[#13322e] uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">Acciones de Perfil</h4>
                            <div className="flex flex-wrap gap-4">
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
                                className="flex-1 min-w-[140px] flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 hover:shadow-md transition-all group"
                              >
                                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 group-hover:bg-[#6f1827] group-hover:text-white flex items-center justify-center transition-colors">
                                  <Edit2 size={20} />
                                </div>
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">Editar Perfil</span>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => setShowExpedienteModal(true)}
                                className="flex-1 min-w-[140px] flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-purple-50 hover:border-purple-200 hover:shadow-md transition-all group"
                              >
                                <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition-colors">
                                  <FileText size={20} />
                                </div>
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">Ver Expediente</span>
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
                                className="flex-1 min-w-[140px] flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:shadow-md transition-all group"
                              >
                                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                                  <Printer size={20} />
                                </div>
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">Generar CV BT</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: OFERTAS Y MATCH */}
                    {buscadorProxyTab === 'ofertas' && (
                      <div className="animate-fade-in space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gob-border pb-3 mb-4 gap-3">
                          <h4 className="text-[10px] font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">
                            Vacantes Recomendadas por el Sistema ({proxyBuscadorJobs.length})
                          </h4>
                          
                          <div className="flex items-center gap-3">
                            <div className="flex-1 flex items-center max-w-sm relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
                              <input
                                type="text"
                                placeholder="Buscar vacante por Folio o ID (ej. VAC-123)"
                                className="w-full text-xs border border-slate-300 rounded-l py-1.5 pl-8 pr-3 outline-none focus:border-gob-rojo transition-colors"
                                value={vacancyFolioSearch}
                                onChange={(e) => setVacancyFolioSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearchSpecificVacancy()}
                              />
                              <button
                                onClick={handleSearchSpecificVacancy}
                                disabled={isSearchingFolio || !vacancyFolioSearch.trim()}
                                className="bg-gob-rojo hover:bg-gob-rojo-dark text-white px-3 py-1.5 rounded-r text-[10px] font-bold uppercase transition-colors disabled:opacity-50"
                              >
                                {isSearchingFolio ? '...' : 'Buscar'}
                              </button>
                            </div>
                            
                            <button
                              onClick={() => setMatchingBuscadorModal(true)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-colors shadow-sm flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <Zap size={14} />
                              Match Global
                            </button>
                          </div>
                        </div>
                        
                        {proxyBuscadorJobs.length > 0 ? (
                          <div className="overflow-hidden rounded border border-gob-border bg-white shadow-sm max-h-64 overflow-y-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead className="sticky top-0 z-10 bg-slate-50">
                                <tr className="text-slate-500 border-b border-gob-border font-bold uppercase tracking-wider text-[9px]">
                                  <th className="p-3">Vacante / Empresa</th>
                                  <th className="p-3">Detalles</th>
                                  <th className="p-3">Match</th>
                                  <th className="p-3 text-right">Acciones</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {proxyBuscadorJobs.map((rec: any, i: number) => {
                                  const scoreTotal = rec.match?.scoreTotal ?? rec.score ?? 0;
                                  const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';
                                  
                                  return (
                                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                                      <td className="p-3">
                                        <p className="font-bold text-slate-800">{rec.vacante?.puestoOfrecido}</p>
                                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">{rec.vacante?.empresa?.nombre}</p>
                                      </td>
                                      <td className="p-3 font-mono text-[9px] text-slate-500">
                                        <div>\${rec.vacante?.salario?.toLocaleString()}</div>
                                        <div className="mt-0.5">{rec.vacante?.municipio?.nombre}</div>
                                      </td>
                                      <td className="p-3">
                                        <span className={\`px-2 py-0.5 rounded text-[10px] font-extrabold font-mono border \${matchBg}\`}>
                                          ⚡ {scoreTotal}% MATCH
                                        </span>
                                      </td>
                                      <td className="p-3 text-right space-x-1.5 flex justify-end">
                                        <button
                                          onClick={() => setViewingMatchDetails({ ...rec, buscador: proxyBuscador })}
                                          className="text-[9px] font-bold uppercase bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1.5 rounded cursor-pointer transition-colors shadow-sm inline-flex items-center gap-1"
                                          title="Ver desglose completo de compatibilidad"
                                        >
                                          <Info className="w-3 h-3" />
                                          Desglose
                                        </button>
                                        <button
                                          onClick={() => handleOpenVacancyDetails({ id: rec.cveVacante || rec.vacante?.cveVacante || rec.vacante?.id })}
                                          className="text-[9px] bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold uppercase px-2 py-1.5 rounded transition-colors inline-flex items-center gap-1 shadow-sm"
                                          title="Ver detalles de la vacante"
                                        >
                                          <FileText className="w-3 h-3 text-slate-500" />
                                          Detalles
                                        </button>
                                        <button
                                          onClick={() => {
                                            api.canalizarManual(token, proxyBuscador.id, rec.vacante?.id).then((res) => {
                                              toast.success(\`Canalización registrada: \${rec.vacante?.puestoOfrecido}\`);
                                              if (res.envioId) {
                                                setPrintEnvioId(res.envioId);
                                              }
                                            }).catch((err) => toast.error(err.message || 'Ocurrió un error al canalizar al buscador.'));
                                          }}
                                          className="text-[9px] font-bold uppercase bg-[#6f1827] hover:bg-[#53111d] text-white px-3 py-1.5 rounded cursor-pointer transition-colors shadow-sm"
                                        >
                                          Postular
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic text-center py-6">Sin recomendaciones disponibles para este candidato.</p>
                        )}

                        <div className="pt-2">
                          <h4 className="text-[10px] font-bold text-slate-600 uppercase tracking-wider border-b border-gob-border pb-2 mb-3">
                            Historial de Postulaciones ({proxyBuscadorApplications.length})
                          </h4>
                          {proxyBuscadorApplications.length > 0 ? (
                            <div className="overflow-hidden rounded border border-gob-border bg-white shadow-sm max-h-64 overflow-y-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead className="sticky top-0 z-10 bg-slate-50">
                                  <tr className="text-slate-500 border-b border-gob-border font-bold uppercase tracking-wider text-[9px]">
                                    <th className="p-3">Vacante / Empresa</th>
                                    <th className="p-3">Fecha</th>
                                    <th className="p-3">Estatus</th>
                                    <th className="p-3 text-right">Acciones</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {proxyBuscadorApplications.map((app: any, i: number) => (
                                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                                      <td className="p-3">
                                        <p className="font-bold text-slate-800">{app.vacante?.puestoOfrecido || app.noVacante}</p>
                                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">{app.vacante?.empresa?.nombre || '—'}</p>
                                      </td>
                                      <td className="p-3 font-mono text-[9px] text-slate-500">
                                        <div>Envío: {app.fechaEnvio}</div>
                                        {(app.colocado === 'S' || app.status === 4) && app.FechaCol && (
                                          <div className="text-green-600 mt-0.5">Colocación: {app.FechaCol}</div>
                                        )}
                                        {app.FechaRechazo && (
                                          <div className="text-red-600 mt-0.5">Rechazo: {app.FechaRechazo}</div>
                                        )}
                                      </td>
                                      <td className="p-3">
                                        <span className={\`px-2 py-0.5 rounded text-[9px] font-bold \${app.colocado === 'S' || app.status === 4 ? 'bg-green-100 text-green-700 border border-green-200' : app.status === 5 ? 'bg-red-100 text-red-700 border border-red-200' : (app.status === 3 || app.FechaRechazo) ? 'bg-orange-100 text-orange-700 border border-orange-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}\`}>
                                          {app.colocado === 'S' || app.status === 4 ? 'Colocado' : app.status === 5 ? 'Cancelado' : (app.status === 3 || app.FechaRechazo) ? 'Rechazado' : 'En Proceso'}
                                        </span>
                                      </td>
                                      <td className="p-3 text-right space-x-1">
                                          <button
                                            onClick={() => handleOpenVacancyDetails({ id: app.cveVacante || app.vacante?.cveVacante || app.vacante?.id })}
                                            className="text-[9px] bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 shadow-sm"
                                            title="Ver detalles de la vacante"
                                          >
                                            Detalles
                                          </button>
                                          <button
                                            onClick={() => {
                                              setPrintEnvioId(app.id || app.cveEnvio || app.CveEnvio);
                                            }}
                                            className="text-[9px] bg-[#611232] border border-[#611232] hover:bg-[#4a0d25] text-white font-bold uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 shadow-sm"
                                            title="Imprimir Carta de Envío"
                                          >
                                            Imprimir
                                          </button>
                                        <button 
                                          type="button"
                                          onClick={() => handleOpenSeguimiento(app)}
                                          className="bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-[9px] uppercase px-2 py-1 rounded transition-colors border border-slate-200 cursor-pointer"
                                        >
                                          Seguimiento
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 italic text-center py-6">Sin postulaciones registradas.</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB 3: EVENTOS */}
                    {buscadorProxyTab === 'eventos' && (
                      <div className="animate-fade-in text-center py-16 space-y-4">
                        <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-100 shadow-sm">
                          <Calendar size={36} />
                        </div>
                        <h4 className="text-xl font-bold text-slate-800">Eventos de Empleo</h4>
                        <p className="text-slate-500 text-sm max-w-md mx-auto">Inscribe al candidato en ferias de empleo, talleres o eventos de reclutamiento programados.</p>
                        <button
                          type="button"
                          onClick={() => setShowInscribirEventoModal(true)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-lg cursor-pointer transition-colors shadow-md inline-flex items-center gap-2 mt-4"
                        >
                          <Calendar size={18} />
                          Inscribir a Evento
                        </button>
                      </div>
                    )}

                    {/* TAB 4: SOLICITUD ACTIVA */}
                    {buscadorProxyTab === 'solicitud' && (
                      <div className="animate-fade-in text-center py-16 space-y-4">
                        <div className={\`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 border shadow-sm \${hasActiveSolicitud ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}\`}>
                          <FileText size={36} />
                        </div>
                        <h4 className="text-xl font-bold text-slate-800">Solicitud de Empleo</h4>
                        <p className="text-slate-500 text-sm max-w-md mx-auto">
                          {hasActiveSolicitud ? "El candidato cuenta con una solicitud activa y está listo para ser postulado a nuevas oportunidades." : "Es necesario registrar una solicitud de empleo activa para poder postular al candidato a las vacantes disponibles."}
                        </p>
                        
                        <div className="mt-6 pt-4">
                          <button
                            onClick={() => setShowSolicitudModal(true)}
                            className={\`font-bold text-xs uppercase tracking-wider px-8 py-3.5 rounded-xl cursor-pointer transition-all shadow-md inline-flex items-center gap-2.5 border \${
                              hasActiveSolicitud
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                                : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600'
                            }\`}
                          >
                            {hasActiveSolicitud ? (
                              <>
                                <span className="w-3 h-3 rounded-full bg-emerald-300 animate-pulse shadow-[0_0_6px_rgba(110,231,183,0.8)]"></span>
                                Gestionar Solicitud Activa
                              </>
                            ) : (
                              <>
                                <span className="w-3 h-3 rounded-full bg-amber-200"></span>
                                Crear Nueva Solicitud
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TAB 5: EVALUACIONES PSICOMÉTRICAS */}
                    {buscadorProxyTab === 'evaluaciones' && (
                      <div className="animate-fade-in">
                        <PsicometriaManager token={token} seekerId={proxyBuscador.id || proxyBuscador.cveSolicitante} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── SUB-VISTA EMPRESA (proxy) ── */}`;

const newContent = content.replace(regex, replacement);

fs.writeFileSync(path, newContent, 'utf8');
console.log('Replacement complete.');
