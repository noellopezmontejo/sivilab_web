import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { FileText, Plus, Phone, CheckCircle, Download, X, Save, Edit } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export const CallCenterAtencionCiudadana = () => {
  const { 
    token, 
    userInfo,
    setShowNewCitaModal,
    setCitaForm,
    handleSearchBuscadores 
  } = useAppContext();
  
  const [memorandums, setMemorandums] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMemo, setSelectedMemo] = useState<any>(null);
  const [atenciones, setAtenciones] = useState<any[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const [showMemoModal, setShowMemoModal] = useState(false);
  const [memoForm, setMemoForm] = useState({ folio: '', fechaRecepcion: '', remitente: '', asunto: '' });

  const [showAtencionModal, setShowAtencionModal] = useState(false);
  const [atencionForm, setAtencionForm] = useState({ 
    id: null as number | null,
    nombre: '', 
    telefono: '', 
    contesto: false, 
    interesado: false, 
    citaAgendada: false, 
    citaAgendada: false, 
    cveAtencionCita: null as number | null,
    cveSolicitante: null as number | null,
    observaciones: '' 
  });
  const [pendingAtencionId, setPendingAtencionId] = useState<number | null>(null);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length >= 3) {
        setIsSearching(true);
        try {
          const results = await api.searchBuscadores(token, searchQuery);
          setSearchResults(results || []);
        } catch (e) {
          console.error(e);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, token]);

  const handleSelectCandidate = (candidate: any) => {
    setAtencionForm({
      ...atencionForm,
      nombre: `${candidate.nombre || ''} ${candidate.paterno || ''} ${candidate.materno || ''}`.trim(),
      cveSolicitante: candidate.id
    });
    setSearchQuery('');
    setSearchResults([]);
  };

  const loadMemorandums = async () => {
    setLoading(true);
    try {
      const data = await api.getMemorandums(token);
      const mapped = data.map((d: any) => ({
        id: d.Id || d.id,
        folio: d.Folio || d.folio,
        fechaRecepcion: d.FechaRecepcion || d.fechaRecepcion,
        remitente: d.Remitente || d.remitente,
        asunto: d.Asunto || d.asunto,
        estatus: d.Estatus || d.estatus,
        totalRegistros: d.TotalRegistros ?? d.totalRegistros ?? 0
      }));
      setMemorandums(mapped);
    } catch (err: any) {
      toast.error(err.message || 'Error al cargar memorándums');
    } finally {
      setLoading(false);
    }
  };

  const loadAtenciones = async (memoId: number) => {
    try {
      const data = await api.getAtencionesByMemo(token, memoId);
      const mapped = data.map((a: any) => ({
        id: a.Id || a.id,
        nombre: a.Nombre || a.nombre,
        telefono: a.Telefono || a.telefono,
        contesto: a.Contesto || a.contesto,
        interesado: a.Interesado || a.interesado,
        citaAgendada: a.CitaAgendada || a.citaAgendada,
        cveAtencionCita: a.CveAtencionCita || a.cveAtencionCita || null,
        cveSolicitante: a.CveSolicitante || a.cveSolicitante || null,
        curpSolicitante: a.CurpSolicitante || a.curpSolicitante || null,
        observaciones: a.Observaciones || a.observaciones,
        createdAt: a.CreatedAt || a.createdAt
      }));
      setAtenciones(mapped);
    } catch (err: any) {
      toast.error(err.message || 'Error al cargar atenciones');
    }
  };

  useEffect(() => {
    loadMemorandums();
  }, []);

  useEffect(() => {
    const handleCitaCreated = async (e: any) => {
      const citaId = e.detail;
      if (pendingAtencionId && selectedMemo) {
        try {
          const currentAtencion = atenciones.find(a => a.id === pendingAtencionId);
          if (currentAtencion) {
            await api.saveAtencionCiudadana(token, {
              ...currentAtencion,
              memorandumId: selectedMemo.id || selectedMemo.Id,
              cveAtencionCita: citaId
            });
            loadAtenciones(selectedMemo.id || selectedMemo.Id);
          }
        } catch (error) {
          console.error("Error linking cita to atencion:", error);
        }
      }
    };

    window.addEventListener('on_cita_created', handleCitaCreated);
    return () => window.removeEventListener('on_cita_created', handleCitaCreated);
  }, [pendingAtencionId, atenciones, selectedMemo, token]);

  const handleSaveMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createMemorandum(token, memoForm);
      toast.success('Memorándum registrado correctamente');
      setShowMemoModal(false);
      setMemoForm({ folio: '', fechaRecepcion: '', remitente: '', asunto: '' });
      loadMemorandums();
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar');
    }
  };

  const handleSaveAtencion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const memoId = selectedMemo.id || selectedMemo.Id;
      const res = await api.saveAtencionCiudadana(token, { ...atencionForm, memorandumId: memoId });
      toast.success('Registro guardado');
      setShowAtencionModal(false);
      loadAtenciones(memoId);
      loadMemorandums(); // Refresh stats

      if (res && res.id) {
        setPendingAtencionId(res.id);
      }

      if (atencionForm.citaAgendada) {
        handleSearchBuscadores(atencionForm.nombre);
        setCitaForm(prev => ({
          ...prev,
          buscadorId: atencionForm.cveSolicitante || 0,
          fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          cveUserConsejero: 0,
          cveUnOperativa: userInfo?.cveUnOperativa || 1,
          observaciones: atencionForm.observaciones || ''
        }));
        setShowNewCitaModal(true);
      }
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar');
    }
  };

  const handleConcluirMemo = async (memo: any) => {
    const id = memo.id || memo.Id;
    if (window.confirm("¿Seguro que deseas concluir este memorándum? Ya no se podrán agregar llamadas.")) {
      try {
        await api.updateMemorandumStatus(token, id, 2);
        toast.success('Memorándum concluido');
        loadMemorandums();
      } catch (err: any) {
        toast.error(err.message || 'Error al actualizar estado');
      }
    }
  };

  const handleDownloadPdf = (id: number) => {
    window.open(api.downloadMemorandumPdfUrl(id), '_blank');
  };

  return (
    <div className="space-y-6">
      {!selectedMemo ? (
        <div className="bg-white p-6 rounded-lg border border-gob-border shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-bold text-[#235b4e]">Memorándums de Atención Ciudadana</h2>
              <p className="text-sm text-slate-500">Gestión de expedientes derivados de solicitudes externas</p>
            </div>
            <button 
              onClick={() => setShowMemoModal(true)}
              className="flex items-center gap-2 bg-[#235b4e] text-white px-4 py-2 rounded font-bold hover:bg-[#10312b] transition-colors"
            >
              <Plus className="w-4 h-4" /> Nuevo Memorándum
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-700">
              <thead className="bg-[#f5f5f7] text-xs uppercase font-bold text-slate-600">
                <tr>
                  <th className="p-3">Folio</th>
                  <th className="p-3">Remitente</th>
                  <th className="p-3">Asunto</th>
                  <th className="p-3">Fecha Recepción</th>
                  <th className="p-3 text-center">Registros</th>
                  <th className="p-3 text-center">Estatus</th>
                  <th className="p-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {memorandums.map((m) => (
                  <tr key={m.id} className="border-b border-gob-border hover:bg-slate-50">
                    <td className="p-3 font-medium">{m.folio}</td>
                    <td className="p-3">{m.remitente}</td>
                    <td className="p-3">{m.asunto}</td>
                    <td className="p-3">{new Date(m.fechaRecepcion).toLocaleDateString()}</td>
                    <td className="p-3 text-center">
                      <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-0.5 rounded">
                        {m.totalRegistros}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${m.estatus === 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {m.estatus === 1 ? 'ACTIVO' : 'CONCLUIDO'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => {
                          setSelectedMemo(m);
                          loadAtenciones(m.id || m.Id);
                          setPendingAtencionId(null);
                        }}
                        className="text-[#235b4e] hover:underline font-semibold"
                      >
                        Gestionar
                      </button>
                    </td>
                  </tr>
                ))}
                {memorandums.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">No hay memorándums registrados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg border border-gob-border shadow-sm flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => setSelectedMemo(null)} className="text-slate-400 hover:text-slate-600 font-bold text-sm uppercase">← Volver</button>
                <h2 className="text-xl font-bold text-[#235b4e]">Folio: {selectedMemo.folio}</h2>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded ${selectedMemo.estatus === 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                  {selectedMemo.estatus === 1 ? 'ACTIVO' : 'CONCLUIDO'}
                </span>
              </div>
              <p className="text-sm text-slate-600"><strong>Remitente:</strong> {selectedMemo.remitente}</p>
              <p className="text-sm text-slate-600"><strong>Asunto:</strong> {selectedMemo.asunto}</p>
            </div>
            <div className="flex gap-2">
              {selectedMemo.estatus === 1 && (
                <>
                  <button 
                    onClick={() => {
                      setAtencionForm({ id: null, nombre: '', telefono: '', contesto: false, interesado: false, citaAgendada: false, cveAtencionCita: null, cveSolicitante: null, observaciones: '' });
                      setSearchQuery('');
                      setShowAtencionModal(true);
                      setPendingAtencionId(null);
                    }}
                    disabled={selectedMemo.estatus === 2}
                    className="flex items-center gap-2 bg-[#235b4e] text-white px-4 py-2 rounded font-bold hover:bg-[#52111d] transition-colors disabled:opacity-50"
                  >
                    <Phone className="w-4 h-4" /> Registrar Llamada
                  </button>
                  <button 
                    onClick={() => handleConcluirMemo(selectedMemo)}
                    className="flex items-center gap-2 bg-slate-200 text-slate-800 px-4 py-2 rounded font-bold hover:bg-slate-300 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" /> Concluir Memo
                  </button>
                </>
              )}
              <button 
                onClick={() => handleDownloadPdf(selectedMemo.id || selectedMemo.Id)}
                className="flex items-center gap-2 bg-[#bc955c] text-white px-4 py-2 rounded font-bold hover:bg-[#a67c42] transition-colors"
              >
                <Download className="w-4 h-4" /> Exportar PDF
              </button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-gob-border shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Registro de Atenciones</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-700">
                <thead className="bg-[#f5f5f7] text-xs uppercase font-bold text-slate-600">
                  <tr>
                    <th className="p-3">Candidato</th>
                    <th className="p-3">Teléfono</th>
                    <th className="p-3 text-center">Contestó</th>
                    <th className="p-3 text-center">Interesado</th>
                    <th className="p-3 text-center">Cita Agendada</th>
                    <th className="p-3 text-center">Vínculo</th>
                    <th className="p-3">Observaciones</th>
                    <th className="p-3">Fecha</th>
                    <th className="p-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {atenciones.map((a) => (
                    <tr key={a.id} className="border-b border-gob-border">
                      <td className="p-3 font-medium">{a.nombre}</td>
                      <td className="p-3">{a.telefono}</td>
                      <td className="p-3 text-center">{a.contesto ? 'Sí' : 'No'}</td>
                      <td className="p-3 text-center">{a.interesado ? 'Sí' : 'No'}</td>
                      <td className="p-3 text-center">{a.citaAgendada ? 'Sí' : 'No'}</td>
                      <td className="p-3 text-center">
                        {a.cveSolicitante ? (
                          <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-1 rounded" title={a.curpSolicitante}>
                            INSCRITO
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-1 rounded">
                            EXTERNO
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-xs">{a.observaciones}</td>
                      <td className="p-3 text-xs">{new Date(a.createdAt).toLocaleString()}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => {
                            setAtencionForm({
                              id: a.id,
                              nombre: a.nombre,
                              telefono: a.telefono,
                              contesto: a.contesto,
                              interesado: a.interesado,
                              citaAgendada: a.citaAgendada,
                              cveAtencionCita: a.cveAtencionCita,
                              cveSolicitante: a.cveSolicitante,
                              observaciones: a.observaciones
                            });
                            setSearchQuery('');
                            setShowAtencionModal(true);
                          }}
                          className="text-slate-500 hover:text-slate-800"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4 mx-auto" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {atenciones.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500">No hay llamadas registradas en este memorándum.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nuevo Memo */}
      {showMemoModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg overflow-hidden animate-scale-up">
            <div className="flex justify-between items-center p-4 border-b border-gob-border bg-[#f5f5f7]">
              <h3 className="font-bold text-[#235b4e] flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#bc955c]" />
                Registrar Memorándum
              </h3>
              <button onClick={() => setShowMemoModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveMemo} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Folio del Documento</label>
                <input required type="text" value={memoForm.folio} onChange={e => setMemoForm({...memoForm, folio: e.target.value})} className="w-full border p-2 rounded text-sm" placeholder="Ej. MEMO-2026-001" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Fecha de Recepción</label>
                <input required type="date" value={memoForm.fechaRecepcion} onChange={e => setMemoForm({...memoForm, fechaRecepcion: e.target.value})} className="w-full border p-2 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Remitente</label>
                <input required type="text" value={memoForm.remitente} onChange={e => setMemoForm({...memoForm, remitente: e.target.value})} className="w-full border p-2 rounded text-sm" placeholder="Nombre o dependencia que envía" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Asunto</label>
                <textarea required value={memoForm.asunto} onChange={e => setMemoForm({...memoForm, asunto: e.target.value})} className="w-full border p-2 rounded text-sm" rows={3}></textarea>
              </div>
              <div className="flex justify-end pt-4">
                <button type="submit" className="bg-[#235b4e] text-white px-6 py-2 rounded font-bold hover:bg-[#10312b]">Guardar Registro</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nueva Llamada */}
      {showAtencionModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg overflow-hidden animate-scale-up">
            <div className="flex justify-between items-center p-4 border-b border-gob-border bg-[#f5f5f7]">
              <h3 className="font-bold text-[#235b4e] flex items-center gap-2">
                <Phone className="w-5 h-5 text-[#bc955c]" />
                Registrar Llamada
              </h3>
              <button onClick={() => setShowAtencionModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveAtencion} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 relative">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Buscar Candidato (Opcional)</label>
                  <input 
                    type="text" 
                    value={searchQuery} 
                    onChange={e => setSearchQuery(e.target.value)} 
                    className="w-full border p-2 rounded text-sm bg-slate-50" 
                    placeholder="Buscar por CURP o Nombre..."
                  />
                  {isSearching && <div className="absolute right-3 top-9 text-xs text-slate-400">Buscando...</div>}
                  {searchResults.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gob-border rounded shadow-lg max-h-48 overflow-y-auto">
                      {searchResults.map((res: any) => (
                        <div 
                          key={res.id} 
                          onClick={() => handleSelectCandidate(res)}
                          className="p-2 border-b border-gob-border hover:bg-slate-50 cursor-pointer"
                        >
                          <div className="font-bold text-sm text-[#235b4e]">{res.nombre} {res.paterno} {res.materno}</div>
                          <div className="text-xs text-slate-500">{res.curp}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nombre del Candidato</label>
                  <div className="flex gap-2">
                    <input 
                      required 
                      type="text" 
                      value={atencionForm.nombre} 
                      onChange={e => setAtencionForm({...atencionForm, nombre: e.target.value})} 
                      className={`w-full border p-2 rounded text-sm ${atencionForm.cveSolicitante ? 'bg-green-50 border-green-200' : ''}`}
                    />
                    {atencionForm.cveSolicitante && (
                      <button 
                        type="button"
                        onClick={() => setAtencionForm({...atencionForm, cveSolicitante: null})}
                        className="bg-slate-200 text-slate-600 px-3 rounded text-xs font-bold hover:bg-slate-300"
                      >
                        Desvincular
                      </button>
                    )}
                  </div>
                  {atencionForm.cveSolicitante && <p className="text-[10px] text-green-700 mt-1 font-bold">Candidato vinculado correctamente.</p>}
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Teléfono</label>
                  <input type="text" value={atencionForm.telefono} onChange={e => setAtencionForm({...atencionForm, telefono: e.target.value})} className="w-full border p-2 rounded text-sm" />
                </div>
                
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="contesto" checked={atencionForm.contesto} onChange={e => setAtencionForm({...atencionForm, contesto: e.target.checked})} className="w-4 h-4 text-[#235b4e]" />
                  <label htmlFor="contesto" className="text-sm font-bold text-slate-700">¿Contestó llamada?</label>
                </div>
                
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="interesado" checked={atencionForm.interesado} onChange={e => setAtencionForm({...atencionForm, interesado: e.target.checked})} disabled={!atencionForm.contesto} className="w-4 h-4 text-[#235b4e] disabled:opacity-50" />
                  <label htmlFor="interesado" className={`text-sm font-bold ${atencionForm.contesto ? 'text-slate-700' : 'text-slate-400'}`}>¿Está Interesado?</label>
                </div>
                
                <div className="flex items-center gap-2 col-span-2">
                  <input type="checkbox" id="cita" checked={atencionForm.citaAgendada} onChange={e => setAtencionForm({...atencionForm, citaAgendada: e.target.checked})} disabled={!atencionForm.interesado} className="w-4 h-4 text-[#235b4e] disabled:opacity-50" />
                  <label htmlFor="cita" className={`text-sm font-bold ${atencionForm.interesado ? 'text-slate-700' : 'text-slate-400'}`}>¿Se le Agendó Cita formal en el sistema?</label>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Observaciones / Resultado</label>
                  <textarea required value={atencionForm.observaciones} onChange={e => setAtencionForm({...atencionForm, observaciones: e.target.value})} className="w-full border p-2 rounded text-sm" rows={2} placeholder="Detalles de la atención"></textarea>
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button type="submit" className="bg-[#235b4e] text-white px-6 py-2 rounded font-bold hover:bg-[#10312b]">Guardar Llamada</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
