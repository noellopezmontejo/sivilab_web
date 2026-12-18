import React, { useState, useEffect } from 'react';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { XCircle, Edit2, CheckCircle2, FileText, Calendar, Clock, User, Building, Send, Printer, Trash2, Loader2 } from 'lucide-react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import Swal from 'sweetalert2';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { FormatoAtencionModal } from './FormatoAtencionModal';

const quillModules = {
  toolbar: [
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
    ['clean']
  ]
};

export default function CitaExpedienteModal({ cita, onClose, onUpdateObservacion, onUpdateCita, onCreateObservacion }: any) {
  const { userInfo, origenesCitas, programasCitas, estatusCitas, token, centrosAtencion } = useAppContext();
  
  const [consejeros, setConsejeros] = useState<any[]>([]);
  
  const [editObservacionId, setEditObservacionId] = useState<number | null>(null);
  const [editObservacionText, setEditObservacionText] = useState("");
  const [showFormatoAtencion, setShowFormatoAtencion] = useState(false);

  const [isAddingObservacion, setIsAddingObservacion] = useState(false);
  const [newObservacionText, setNewObservacionText] = useState("");

  const [isEditingCita, setIsEditingCita] = useState(false);
  const [editCurp, setEditCurp] = useState(cita.buscador?.curp || "");
  const [isSearchingCurp, setIsSearchingCurp] = useState(false);
  const [candidateName, setCandidateName] = useState("");

  const [isSavingCita, setIsSavingCita] = useState(false);
  const [isSavingObservacion, setIsSavingObservacion] = useState(false);
  const [isAddingObservacionLoading, setIsAddingObservacionLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const [editCitaForm, setEditCitaForm] = useState({
    fecha: cita.fecha ? cita.fecha.split('T')[0] : '',
    cveTipoCita: cita.cveTipoCita || 1,
    cveOrigenAtencion: cita.cveOrigenAtencion || 1,
    cveEstatusCita: cita.cveEstatusCita || 1,
    cveUser: cita.consejero?.id || '',
    cveUnOperativa: cita.cveUnOperativa || 1,
    cveSolicitante: cita.cveSolicitante || cita.buscador?.id || null
  });

  useEffect(() => {
    setEditCitaForm({
      fecha: cita.fecha ? cita.fecha.split('T')[0] : '',
      cveTipoCita: cita.cveTipoCita || 1,
      cveOrigenAtencion: cita.cveOrigenAtencion || 1,
      cveEstatusCita: cita.cveEstatusCita || 1,
      cveUser: cita.consejero?.id || '',
      cveUnOperativa: cita.cveUnOperativa || 1,
      cveSolicitante: cita.cveSolicitante || cita.buscador?.id || null
    });
    setEditCurp(cita.buscador?.curp || "");
    setCandidateName("");
  }, [cita]);

  useEffect(() => {
    if (editCitaForm.cveUnOperativa && token) {
      api.getConsejerosEmpleo(token, editCitaForm.cveUnOperativa).then(data => {
        setConsejeros(data);
      }).catch(err => console.error("Error fetching consejeros", err));
    }
  }, [editCitaForm.cveUnOperativa, token]);

  // Habilitado para todos los usuarios operativos y consejeros del sistema
  const canEditCita = true;

  const handleSaveObservacion = async (id: number) => {
    if (!editObservacionText.trim() || isSavingObservacion) return;
    setIsSavingObservacion(true);
    try {
      await onUpdateObservacion(id, editObservacionText);
    } finally {
      setIsSavingObservacion(false);
      setEditObservacionId(null);
    }
  };

  const handleAddObservacion = async () => {
    if (!newObservacionText.trim() || isAddingObservacionLoading) return;
    setIsAddingObservacionLoading(true);
    try {
      await onCreateObservacion(cita.id, newObservacionText);
      setIsAddingObservacion(false);
      setNewObservacionText("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsAddingObservacionLoading(false);
    }
  };

  const handleSaveCita = async () => {
    if (isSavingCita) return;
    setIsSavingCita(true);
    try {
      await onUpdateCita(cita.id, editCitaForm);
    } finally {
      setIsSavingCita(false);
      setIsEditingCita(false);
    }
  };

  const handleCancelarCitaModal = async () => {
    const { value: motivo, isConfirmed } = await Swal.fire({
      title: '¿Cancelar Cita?',
      text: 'Indique el motivo de la cancelación (opcional):',
      input: 'textarea',
      inputPlaceholder: 'Escriba aquí el motivo...',
      showCancelButton: true,
      confirmButtonText: 'Sí, Cancelar Cita',
      cancelButtonText: 'Regresar',
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      setIsActionLoading(true);
      try {
        await api.cancelarCita(token, cita.id, motivo || 'Cancelada por el usuario');
        await Swal.fire({
          icon: 'success',
          title: 'Cita Cancelada',
          text: 'La cita ha sido marcada como cancelada exitosamente.',
          confirmButtonColor: '#235b4e'
        });
        if (onClose) onClose();
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Error al cancelar',
          text: err.message || 'No se pudo cancelar la cita',
          confirmButtonColor: '#235b4e'
        });
      } finally {
        setIsActionLoading(false);
      }
    }
  };

  const handleEliminarCitaModal = async () => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Eliminar Cita?',
      text: 'Esta acción dará de baja la cita del sistema. ¿Desea continuar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      setIsActionLoading(true);
      try {
        await api.eliminarCita(token, cita.id, 'Eliminada por el usuario');
        await Swal.fire({
          icon: 'success',
          title: 'Cita Eliminada',
          text: 'La cita ha sido eliminada correctamente.',
          confirmButtonColor: '#235b4e'
        });
        if (onClose) onClose();
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Error al eliminar',
          text: err.message || 'No se pudo eliminar la cita',
          confirmButtonColor: '#235b4e'
        });
      } finally {
        setIsActionLoading(false);
      }
    }
  };

  const handleSearchCandidate = async () => {
    if (editCurp.length !== 18) return;
    setIsSearchingCurp(true);
    setCandidateName("");
    try {
      const data = await api.searchBuscadores(token, editCurp);
      if (data && data.length > 0) {
        const found = data[0];
        setEditCitaForm({...editCitaForm, cveSolicitante: found.id || found.cveSolicitante});
        setCandidateName(`${found.nombre} ${found.paterno} ${found.materno || ''}`);
      } else {
        setCandidateName("CURP no encontrada.");
      }
    } catch (err) {
      setCandidateName("Error al buscar.");
    } finally {
      setIsSearchingCurp(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col relative border border-slate-200">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-full transition-colors z-10"
        >
          <XCircle size={24} />
        </button>
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#bc955c] to-[#a07c4c] p-6 text-white shrink-0">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <div className="bg-white/20 p-2 rounded-lg">
              <Calendar className="text-white" size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold font-sans">Expediente de Cita #{cita.id}</h2>
              <p className="text-sm text-white/90">
                {cita.buscador?.nombre} {cita.buscador?.paterno} {cita.buscador?.materno}
              </p>
            </div>
            <div className="flex items-center gap-2 ml-auto mr-8 flex-wrap">
              <button
                type="button"
                onClick={() => setShowFormatoAtencion(true)}
                className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <Printer size={16} />
                <span>Formato de Atención</span>
              </button>

              {cita.estatus !== 'Cancelado' && cita.estatus !== 'Cancelada' && cita.estatus !== 'Eliminada' && (
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={handleCancelarCitaModal}
                  className="bg-rose-600/80 hover:bg-rose-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  title="Cancelar esta cita"
                >
                  <XCircle size={16} />
                  <span>Cancelar Cita</span>
                </button>
              )}

              {cita.estatus !== 'Eliminada' && (
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={handleEliminarCitaModal}
                  className="bg-red-900/70 hover:bg-red-900 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  title="Eliminar esta cita del sistema"
                >
                  <Trash2 size={16} />
                  <span>Eliminar</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Detalles de la Cita */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 relative">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <FileText size={18} className="text-[#bc955c]" />
                  Detalles de la Cita
                </h3>
                {canEditCita && !isEditingCita && (
                  <button 
                    onClick={() => setIsEditingCita(true)}
                    className="text-slate-400 hover:text-[#bc955c] transition-colors p-1"
                    title="Editar Cita"
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>

              {isEditingCita ? (
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Fecha Cita</label>
                    <input type="date" value={editCitaForm.fecha} onChange={(e) => setEditCitaForm({...editCitaForm, fecha: e.target.value})} className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Programa</label>
                    <select value={editCitaForm.cveTipoCita} onChange={(e) => setEditCitaForm({...editCitaForm, cveTipoCita: Number(e.target.value)})} className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none">
                      {programasCitas.map((p: any) => <option key={p.id} value={p.id}>{p.descripcion}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Origen</label>
                    <select value={editCitaForm.cveOrigenAtencion} onChange={(e) => setEditCitaForm({...editCitaForm, cveOrigenAtencion: Number(e.target.value)})} className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none">
                      {origenesCitas.map((o: any) => <option key={o.id} value={o.id}>{o.descripcion}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Estatus</label>
                    <select value={editCitaForm.cveEstatusCita} onChange={(e) => setEditCitaForm({...editCitaForm, cveEstatusCita: Number(e.target.value)})} className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none">
                      {estatusCitas.map((es: any) => <option key={es.id} value={es.id}>{es.descripcion}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Centro de Atención</label>
                    <select value={editCitaForm.cveUnOperativa} onChange={(e) => setEditCitaForm({...editCitaForm, cveUnOperativa: Number(e.target.value), cveUser: ''})} className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none">
                      <option value="">-- Seleccionar --</option>
                      {centrosAtencion?.map((c: any) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Consejero Asignado</label>
                    <select 
                      value={editCitaForm.cveUser || ''} 
                      onChange={(e) => setEditCitaForm({...editCitaForm, cveUser: e.target.value ? Number(e.target.value) : ''})} 
                      className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none"
                    >
                      <option value="">-- Seleccionar --</option>
                      {cita.consejero?.id && !consejeros.some((c: any) => c.id === cita.consejero.id) && (
                        <option value={cita.consejero.id}>{cita.consejero.nombre}</option>
                      )}
                      {consejeros.map((c: any) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1 border-t border-slate-100 pt-3 mt-1">
                    <label className="text-xs text-slate-500 uppercase font-bold">Candidato (Expediente) - CURP</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={editCurp} 
                        onChange={(e) => setEditCurp(e.target.value.toUpperCase())}
                        maxLength={18}
                        placeholder="VEE097..."
                        className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none flex-1 font-mono uppercase" 
                      />
                      <button 
                        onClick={handleSearchCandidate}
                        disabled={isSearchingCurp || editCurp.length !== 18}
                        className="px-3 py-1.5 text-xs bg-slate-700 text-white font-bold rounded hover:bg-slate-800 disabled:opacity-50 transition-colors"
                      >
                        {isSearchingCurp ? "..." : "Buscar"}
                      </button>
                    </div>
                    {candidateName && (
                      <span className={`text-[10px] font-bold px-2 py-1 rounded mt-1 ${candidateName.includes('no encontrada') || candidateName.includes('Error') ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {candidateName.includes('no encontrada') || candidateName.includes('Error') ? '❌' : '✓'} {candidateName}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-end gap-2 mt-2">
                    <button onClick={() => setIsEditingCita(false)} className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded">Cancelar</button>
                    <button 
                      onClick={handleSaveCita} 
                      disabled={isSavingCita}
                      className="px-3 py-1.5 text-xs bg-[#bc955c] text-white rounded hover:bg-[#a07c4c] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 font-bold shadow-xs cursor-pointer"
                    >
                      {isSavingCita ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Guardando...</span>
                        </>
                      ) : (
                        <span>Guardar</span>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center bg-slate-50 p-2 rounded">
                    <span className="text-slate-500 font-medium">Fecha:</span>
                    <span className="font-bold text-slate-700">{cita.fecha}</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-50 p-2 rounded">
                    <span className="text-slate-500 font-medium">Hora:</span>
                    <span className="font-bold text-slate-700">{cita.hora}</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-50 p-2 rounded">
                    <span className="text-slate-500 font-medium">Estatus:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${cita.estatus === 'Atendido' ? 'bg-emerald-100 text-emerald-700' : cita.estatus === 'Cancelado' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                      {cita.estatus}
                    </span>
                  </div>
                  <div className="flex flex-col bg-slate-50 p-2 rounded">
                    <span className="text-slate-500 font-medium mb-1">Programa / Tipo:</span>
                    <span className="font-bold text-slate-700">{cita.tipoCita}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Información del Consejero y Buscador */}
            <div className="space-y-4">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                  <User size={18} className="text-[#bc955c]" />
                  Buscador de Empleo
                </h3>
                <div className="space-y-2 text-sm">
                  <p><span className="text-slate-500 font-medium">Nombre:</span> <strong className="text-slate-800">{cita.buscador?.nombre} {cita.buscador?.paterno} {cita.buscador?.materno}</strong></p>
                  <p><span className="text-slate-500 font-medium">CURP:</span> <span className="font-mono text-slate-700 bg-slate-100 px-1 rounded">{cita.buscador?.curp}</span></p>
                </div>
              </div>

              {/* Consejero Asignado y Quien Realizó en fila */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                    <Building size={18} className="text-[#4a90e2]" />
                    Consejero Asignado
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-slate-500 font-medium">Nombre:</span> <strong className="text-[#235b4e]">{cita.consejero?.nombre || '—'}</strong></p>
                    <p><span className="text-slate-500 font-medium">Email:</span> <span className="text-slate-700">{cita.consejero?.email || '—'}</span></p>
                  </div>
                </div>

                {cita.creadoPor && (
                  <div className="bg-amber-50/60 rounded-xl shadow-sm border border-amber-200 p-5">
                    <h3 className="font-bold text-amber-900 flex items-center gap-2 mb-4 pb-2 border-b border-amber-200">
                      <Send size={18} className="text-[#bc955c]" />
                      Realizó la Cita
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-amber-700 font-medium">Nombre:</span> <strong className="text-amber-900">{cita.creadoPor.nombre}</strong></p>
                      <p><span className="text-amber-700 font-medium">Usuario:</span> <span className="font-mono text-amber-800 bg-amber-100 px-1 rounded text-xs uppercase">{cita.creadoPor.userName}</span></p>
                      {cita.creadoPor.rol && (
                        <p><span className="text-amber-700 font-medium">Rol:</span> <span className="text-amber-800 uppercase text-xs font-bold">{cita.creadoPor.rol}</span></p>
                      )}
                      {cita.fechaCanalizado && (
                        <p><span className="text-amber-700 font-medium">Fecha registro:</span> <span className="text-amber-800 text-xs font-mono">{cita.fechaCanalizado}</span></p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Historial de Observaciones */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Clock size={18} className="text-[#bc955c]" />
                Seguimiento / Observaciones
              </h3>
              {!isAddingObservacion && (
                <button
                  onClick={() => setIsAddingObservacion(true)}
                  className="px-3 py-1.5 bg-[#bc955c] hover:bg-[#a07c4c] text-white text-xs font-bold rounded-md shadow-sm transition-colors flex items-center gap-1"
                >
                  <FileText size={14} />
                  Agregar Seguimiento
                </button>
              )}
            </div>

            {isAddingObservacion && (
              <div className="mb-6 p-4 bg-[#bc955c]/5 border border-[#bc955c]/20 rounded-lg">
                <h4 className="text-xs font-bold text-[#bc955c] uppercase mb-2">Nuevo Seguimiento</h4>
                <div className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-1 focus-within:ring-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:h-[160px] [&_.ql-container]:overflow-y-auto [&_.ql-editor]:text-sm">
                    <ReactQuill 
                              theme="snow"
                              modules={quillModules}
                      value={newObservacionText}
                      onChange={setNewObservacionText}
                      placeholder="Escribe el seguimiento aquí..."
                    />
                  </div>
                <div className="flex justify-end gap-2 mt-3">
                  <button 
                    onClick={() => {
                      setIsAddingObservacion(false);
                      setNewObservacionText("");
                    }}
                    className="px-3 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleAddObservacion}
                    disabled={isAddingObservacionLoading || !newObservacionText.trim()}
                    className="px-4 py-1.5 text-xs bg-[#235b4e] text-white rounded hover:bg-[#1b463c] disabled:opacity-50 disabled:cursor-not-allowed font-bold transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
                  >
                    {isAddingObservacionLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        <span>Guardar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
            
            {(!cita.observacionesList || cita.observacionesList.length === 0) ? (
              <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                <p className="text-sm">No hay observaciones registradas para esta cita.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cita.observacionesList.map((obs: any, index: number) => {
                  const canEdit = true; // Habilitado para todos los usuarios operativos y consejeros

                  return (
                    <div key={obs.id || index} className="relative bg-amber-50/50 border border-amber-200/50 p-4 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] uppercase font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                          {obs.fecha}
                        </span>
                        {canEdit && editObservacionId !== obs.id && (
                          <button 
                            onClick={() => {
                              setEditObservacionId(obs.id);
                              setEditObservacionText(obs.texto);
                            }}
                            className="text-amber-500 hover:text-amber-700 hover:bg-amber-100 p-1.5 rounded transition-colors"
                            title="Editar Observación"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                      </div>
                      
                      {editObservacionId === obs.id ? (
                        <div className="mt-2">
                          <div className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-1 focus-within:ring-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:h-[160px] [&_.ql-container]:overflow-y-auto [&_.ql-editor]:text-sm">
                              <ReactQuill 
                              theme="snow"
                              modules={quillModules}
                                value={editObservacionText}
                                onChange={setEditObservacionText}
                                placeholder="Escribe el seguimiento / observación..."
                              />
                            </div>
                          <div className="flex justify-end gap-2 mt-3">
                            <button 
                              onClick={() => setEditObservacionId(null)}
                              className="px-3 py-1.5 text-xs text-amber-700 bg-amber-100 hover:bg-amber-200 rounded font-medium transition-colors"
                            >
                              Cancelar
                            </button>
                            <button 
                              onClick={() => handleSaveObservacion(obs.id)}
                              disabled={isSavingObservacion || !editObservacionText.trim()}
                              className="px-4 py-1.5 text-xs bg-amber-600 text-white rounded hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              {isSavingObservacion ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Guardando...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={14} />
                                  <span>Guardar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div 
                          className="text-sm text-slate-700 whitespace-pre-wrap break-words overflow-wrap-anywhere leading-relaxed quill-content [&_p]:m-0 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:pl-4 [&_ol]:list-decimal"
                          dangerouslySetInnerHTML={{ __html: sanitizeHtml(obs.texto.replace(/&nbsp;/g, " ")) }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {showFormatoAtencion && (
        <FormatoAtencionModal
          token={token}
          isOpen={showFormatoAtencion}
          onClose={() => setShowFormatoAtencion(false)}
          data={{
            cveAtencion: cita.id,
            fecha: cita.fecha,
            hora: cita.hora,
            observacion: (cita.observaciones || (cita.observacionesList && cita.observacionesList[0]?.texto) || '')
              .replace(/<[^>]+>/g, ' ')
              .replace(/&nbsp;/g, ' ')
              .trim() || 'Atención y orientación brindada al candidato.',
            consejero: cita.consejero?.nombre || userInfo?.nombre || 'Consejero(a) SNE',
            consejeroCargo: 'Consejero(a) de Empleo',
            buscadorId: cita.buscador?.id,
            buscadorNombre: `${cita.buscador?.nombre || ''} ${cita.buscador?.paterno || ''} ${cita.buscador?.materno || ''}`.trim() || 'Candidato',
            curp: cita.buscador?.curp,
            folio: `CITA-${cita.id}`,
            unidadOperativa: centrosAtencion?.find((c: any) => c.id === (cita.cveUnOperativa || editCitaForm.cveUnOperativa))?.nombre || 'Servicio Nacional de Empleo Chiapas'
          }}
        />
      )}
    </div>
  );
}
