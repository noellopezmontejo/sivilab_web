import React, { useState } from 'react';
import { XCircle, Edit2, CheckCircle2, FileText, Calendar, Clock, User, Building } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';

export default function CitaExpedienteModal({ cita, onClose, onUpdateObservacion, onUpdateCita }: any) {
  const { userInfo, origenesCitas, programasCitas, estatusCitas, token, centrosAtencion } = useAppContext();
  
  const [consejeros, setConsejeros] = useState<any[]>([]);
  
  const [editObservacionId, setEditObservacionId] = useState<number | null>(null);
  const [editObservacionText, setEditObservacionText] = useState("");

  const [isEditingCita, setIsEditingCita] = useState(false);
  const [editCitaForm, setEditCitaForm] = useState({
    fecha: cita.fecha ? cita.fecha.split('T')[0] : '',
    cveTipoCita: cita.cveTipoCita || 1,
    cveOrigenAtencion: cita.cveOrigenAtencion || 1,
    cveEstatusCita: cita.cveEstatusCita || 1,
    cveUser: cita.consejero?.id || '',
    cveUnOperativa: cita.cveUnOperativa || 1
  });

  React.useEffect(() => {
    setEditCitaForm({
      fecha: cita.fecha ? cita.fecha.split('T')[0] : '',
      cveTipoCita: cita.cveTipoCita || 1,
      cveOrigenAtencion: cita.cveOrigenAtencion || 1,
      cveEstatusCita: cita.cveEstatusCita || 1,
      cveUser: cita.consejero?.id || '',
      cveUnOperativa: cita.cveUnOperativa || 1
    });
  }, [cita]);

  React.useEffect(() => {
    if (editCitaForm.cveUnOperativa && token) {
      api.getConsejerosEmpleo(token, editCitaForm.cveUnOperativa).then(data => {
        setConsejeros(data);
      }).catch(err => console.error("Error fetching consejeros", err));
    }
  }, [editCitaForm.cveUnOperativa, token]);

  const canEditCita = userInfo?.id === cita.consejero?.id || userInfo?.idRol === 1;

  const handleSaveObservacion = async (id: number) => {
    if (!editObservacionText.trim()) return;
    try {
      await onUpdateObservacion(id, editObservacionText);
    } finally {
      setEditObservacionId(null);
    }
  };

  const handleSaveCita = async () => {
    try {
      await onUpdateCita(cita.id, editCitaForm);
    } finally {
      setIsEditingCita(false);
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
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-white/20 p-2 rounded-lg">
              <Calendar className="text-white" size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold font-sans">Expediente de Cita #{cita.id}</h2>
              <p className="text-sm text-white/90">
                {cita.buscador?.nombre} {cita.buscador?.paterno} {cita.buscador?.materno}
              </p>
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
                    <select value={editCitaForm.cveUser} onChange={(e) => setEditCitaForm({...editCitaForm, cveUser: Number(e.target.value)})} className="p-2 border border-slate-300 rounded text-sm focus:border-[#bc955c] focus:outline-none">
                      <option value="">-- Seleccionar --</option>
                      {consejeros.map((c: any) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 mt-2">
                    <button onClick={() => setIsEditingCita(false)} className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded">Cancelar</button>
                    <button onClick={handleSaveCita} className="px-3 py-1.5 text-xs bg-[#bc955c] text-white rounded hover:bg-[#a07c4c]">Guardar</button>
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
            <div className="space-y-6">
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

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                  <Building size={18} className="text-[#bc955c]" />
                  Consejero Asignado
                </h3>
                <div className="space-y-2 text-sm">
                  <p><span className="text-slate-500 font-medium">Nombre:</span> <strong className="text-[#6f1827]">{cita.consejero?.nombre}</strong></p>
                  <p><span className="text-slate-500 font-medium">Email:</span> <span className="text-slate-700">{cita.consejero?.email}</span></p>
                </div>
              </div>
            </div>
          </div>

          {/* Historial de Observaciones */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
              <Clock size={18} className="text-[#bc955c]" />
              Historial de Observaciones
            </h3>
            
            {(!cita.observacionesList || cita.observacionesList.length === 0) ? (
              <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                <p className="text-sm">No hay observaciones registradas para esta cita.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cita.observacionesList.map((obs: any, index: number) => {
                  const isCreator = userInfo?.id === obs.cveUser;
                  const isAdmin = userInfo?.idRol === 1;
                  const canEdit = isCreator || isAdmin;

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
                          <textarea 
                            value={editObservacionText}
                            onChange={(e) => setEditObservacionText(e.target.value)}
                            className="w-full text-sm p-3 rounded-lg border border-amber-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none resize-none bg-white min-h-[100px]"
                            placeholder="Escribe la observación..."
                          />
                          <div className="flex justify-end gap-2 mt-3">
                            <button 
                              onClick={() => setEditObservacionId(null)}
                              className="px-3 py-1.5 text-xs text-amber-700 bg-amber-100 hover:bg-amber-200 rounded font-medium transition-colors"
                            >
                              Cancelar
                            </button>
                            <button 
                              onClick={() => handleSaveObservacion(obs.id)}
                              className="px-4 py-1.5 text-xs bg-amber-600 text-white rounded hover:bg-amber-700 font-bold transition-colors flex items-center gap-1 shadow-sm"
                            >
                              <CheckCircle2 size={14} />
                              Guardar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {obs.texto}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
