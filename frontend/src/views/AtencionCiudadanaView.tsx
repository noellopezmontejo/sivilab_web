import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { FileText, Users, Plus, Check, Download, Briefcase, Building2, Calendar, ClipboardList, Link as LinkIcon, Eye, Info, User, Clock, FileCheck, Printer } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { toast } from 'sonner';
import { BuscadorSearchSelector } from '../components/BuscadorSearchSelector';
import { ProspectoSearchSelector } from '../components/ProspectoSearchSelector';
import ExpedienteBuscadorModal from '../components/ExpedienteBuscadorModal';
import { HistorialInteraccionesModal } from '../components/CallCenterProspectosTab';
import { FormatoAtencionModal, type FormatoAtencionData } from '../components/FormatoAtencionModal';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

export const AtencionCiudadanaView: React.FC = () => {
  const { token, hasPermission, userInfo } = useAppContext();
  const canAccess = userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || (hasPermission && hasPermission('ATENCION_CIUDADANA'));
  const [memorandums, setMemorandums] = useState<any[]>([]);
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [showApertura, setShowApertura] = useState(false);
  const [showCierre, setShowCierre] = useState(false);
  const [showVincular, setShowVincular] = useState(false);
  const [showDetalle, setShowDetalle] = useState(false);
  const [detalleData, setDetalleData] = useState<any>(null);
  const [selectedMemo, setSelectedMemo] = useState<number | null>(null);
  const [expandedElement, setExpandedElement] = useState<{ idElemento: number, idPersona: number, nombre: string, tipo: string } | null>(null);
  const [showFormatoModal, setShowFormatoModal] = useState(false);
  const [formatoModalData, setFormatoModalData] = useState<FormatoAtencionData | null>(null);

  const [vincularForm, setVincularForm] = useState({
    IdPersona: 0,
    TipoElemento: 'Candidato (SNE)',
    HistorialSeguimiento: ''
  });

  // Form State
  const [aperturaForm, setAperturaForm] = useState({
    NumeroMemorandumApertura: '',
    FechaApertura: new Date().toISOString().split('T')[0],
    DescripcionBreve: '',
    IdEmisorApertura: 0,
    EmisorAperturaPuesto: '',
    EmisorAperturaArea: '',
    NumeroPersonasSeguimiento: 1
  });

  const [cierreForm, setCierreForm] = useState({
    IdMemorandum: 0,
    NumeroMemorandumCierre: '',
    FechaEmisionCierre: new Date().toISOString().split('T')[0],
    LugarEmision: 'Ciudad de México',
    IdEmisorCierre: 0,
    EmisorCierrePuesto: '',
    EmisorCierreArea: '',
    IdDestinatario: 0,
    CuerpoDocumento: ''
  });

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [memosData, funcData] = await Promise.all([
        api.atencionObtenerListado(token),
        api.getFuncionarios(token, false)
      ]);
      setMemorandums(memosData);
      setFuncionarios(funcData.data || []);
    } catch (e) {
      console.error(e);
      toast.error('Error al cargar la información.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleFuncionarioAperturaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value);
    const func = funcionarios.find(f => f.idFuncionario === id);
    if (func) {
      setAperturaForm({
        ...aperturaForm,
        IdEmisorApertura: id,
        EmisorAperturaPuesto: func.puesto || '',
        EmisorAperturaArea: func.area || ''
      });
    }
  };

  const handleFuncionarioCierreChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value);
    const func = funcionarios.find(f => f.idFuncionario === id);
    if (func) {
      setCierreForm({
        ...cierreForm,
        IdEmisorCierre: id,
        EmisorCierrePuesto: func.puesto || '',
        EmisorCierreArea: func.area || ''
      });
    }
  };

  const handleCreateApertura = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (aperturaForm.IdEmisorApertura === 0) {
      toast.error('Debe seleccionar un Funcionario Emisor.');
      return;
    }
    
    try {
      await api.atencionCrearApertura(token, aperturaForm);
      toast.success('Memorándum aperturado con éxito');
      setShowApertura(false);
      fetchData();
    } catch (error) {
      console.error("Error al aperturar", error);
      toast.error('Ocurrió un error al crear la apertura.');
    }
  };

  const handleCloseMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (cierreForm.IdEmisorCierre === 0 || cierreForm.IdDestinatario === 0) {
      toast.error('Debe seleccionar Emisor y Destinatario.');
      return;
    }
    
    // Validar que el cuerpo no esté vacío (react-quill inserta <p><br></p> por defecto)
    const stripped = cierreForm.CuerpoDocumento.replace(/(<([^>]+)>)/gi, "").trim();
    if (!stripped) {
      toast.error('El cuerpo del documento no puede estar vacío.');
      return;
    }

    try {
      await api.atencionCerrarMemorandum(token, cierreForm);
      toast.success('Memorándum cerrado correctamente');
      setShowCierre(false);
      fetchData();
    } catch (error) {
      console.error("Error al cerrar", error);
      toast.error('Ocurrió un error al cerrar el memorándum.');
    }
  };

  const handleVincularElemento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedMemo) return;
    if (vincularForm.IdPersona === 0) {
      toast.error('Debe seleccionar a la persona (Prospecto o Candidato).');
      return;
    }
    try {
      await api.atencionVincularElemento(token, selectedMemo, vincularForm);
      toast.success('Elemento vinculado al memorándum.');
      setShowVincular(false);
      setVincularForm({ IdPersona: 0, TipoElemento: 'Candidato (SNE)', HistorialSeguimiento: '' });
      fetchData();
    } catch (error) {
      console.error("Error al vincular", error);
      toast.error('Ocurrió un error al vincular la persona.');
    }
  };

  const handleVerDetalles = async (id: number) => {
    if (!token) return;
    try {
      setExpandedElement(null); // Reset inline expansion
      const data = await api.atencionObtenerDetalle(token, id);
      setDetalleData(data);
      setShowDetalle(true);
    } catch (error) {
      console.error("Error al cargar detalles", error);
      toast.error('Error al obtener los detalles del memorándum.');
    }
  };

  const downloadPdf = async (id: number) => {
    if (!token) return;
    try {
      toast.info('Generando expediente PDF...', { id: 'pdf-toast' });
      const blob = await api.atencionDescargarPdf(token, id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Expediente_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success('Descarga completada', { id: 'pdf-toast' });
    } catch (e) {
      console.error('Error al descargar PDF', e);
      toast.error('Aún faltan implementar campos para el PDF, pero los datos se guardaron correctamente.', { id: 'pdf-toast' });
    }
  };

  if (!canAccess) {
    return (
      <div className="p-8 max-w-xl mx-auto my-12 bg-white rounded-2xl border border-gob-border shadow-lg text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold text-xl">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-[#545454]">Acceso Restringido</h2>
        <p className="text-xs text-slate-600">
          Su rol no tiene asignada la tarea <strong>Módulo de Atención Ciudadana (ATENCION_CIUDADANA)</strong>. Contacte al administrador si requiere acceso a este módulo.
        </p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto min-h-screen space-y-8 animate-fade-in">
      
      {/* HEADER PREMIUM */}
      <div className="bg-gradient-to-br from-gob-dark-wine via-gob-wine to-gob-red rounded-3xl p-10 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="relative z-10 flex-1">
          <div className="flex items-center gap-4 mb-3">
            <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl">
              <FileText className="text-gob-gold w-10 h-10" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
              Atención Ciudadana
            </h1>
          </div>
          <p className="text-white/90 text-lg max-w-2xl leading-relaxed">
            Gestión institucional y seguimiento de memorándums para la atención de prospectos y candidatos. 
            Controle expedientes, aperturas y cierres de manera segura.
          </p>
        </div>
        <button 
          onClick={() => setShowApertura(true)}
          className="z-10 group relative inline-flex items-center justify-center bg-gob-gold text-white px-8 py-4 rounded-2xl font-bold shadow-xl hover:shadow-2xl hover:bg-yellow-600 transition-all transform hover:-translate-y-1 overflow-hidden"
        >
          <span className="absolute w-0 h-0 transition-all duration-500 ease-out bg-white rounded-full group-hover:w-56 group-hover:h-56 opacity-10"></span>
          <span className="relative flex items-center gap-3">
            <Plus size={24} strokeWidth={3} />
            Aperturar Memorándum
          </span>
        </button>
        {/* Adorno visual */}
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl pointer-events-none"></div>
      </div>

      {/* DASHBOARD STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="p-4 bg-yellow-50 rounded-2xl text-yellow-600">
            <FileText size={32} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium uppercase tracking-wide">Activos</p>
            <p className="text-4xl font-extrabold text-gray-900">{memorandums.filter(m => m.estado === 'Aperturado').length}</p>
          </div>
        </div>
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="p-4 bg-green-50 rounded-2xl text-green-600">
            <Check size={32} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium uppercase tracking-wide">Cerrados</p>
            <p className="text-4xl font-extrabold text-gray-900">{memorandums.filter(m => m.estado === 'Cerrado').length}</p>
          </div>
        </div>
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="p-4 bg-blue-50 rounded-2xl text-blue-600">
            <Users size={32} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium uppercase tracking-wide">Personas Atendidas</p>
            <p className="text-4xl font-extrabold text-gray-900">
              {memorandums.reduce((acc, curr) => acc + (curr.numeroPersonasSeguimiento || 0), 0)}
            </p>
          </div>
        </div>
      </div>

      {/* TABLA PRINCIPAL */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex items-center gap-3">
          <ClipboardList className="text-gray-400" />
          <h2 className="text-xl font-bold text-gray-800">Listado de Seguimientos</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-gray-500 text-sm border-b border-gray-100">
                <th className="py-5 px-6 font-semibold">No. Apertura</th>
                <th className="py-5 px-6 font-semibold">Emisor (Apertura)</th>
                <th className="py-5 px-6 font-semibold">Fecha</th>
                <th className="py-5 px-6 font-semibold">Estado</th>
                <th className="py-5 px-6 font-semibold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="text-sm text-gray-700">
              {memorandums.map((memo) => (
                <tr key={memo.idMemorandum} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                  <td className="py-5 px-6 font-bold text-gob-wine">{memo.numeroMemorandumApertura}</td>
                  <td className="py-5 px-6 font-medium">{memo.emisorApertura}</td>
                  <td className="py-5 px-6 text-gray-500">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} />
                      {new Date(memo.fechaApertura).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="py-5 px-6">
                    <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${memo.estado === 'Aperturado' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' : 'bg-green-100 text-green-800 border border-green-200'}`}>
                      {memo.estado}
                    </span>
                  </td>
                  <td className="py-5 px-6 flex justify-center gap-3">
                    <button 
                      onClick={() => handleVerDetalles(memo.idMemorandum)}
                      className="bg-gray-100 text-gray-700 px-4 py-2 rounded-xl hover:bg-gray-200 hover:shadow-sm transition-all text-sm font-semibold flex items-center gap-2"
                    >
                      <Eye size={16} /> Detalles
                    </button>
                    {memo.estado === 'Aperturado' && (
                      <>
                        <button 
                          onClick={() => {
                            setSelectedMemo(memo.idMemorandum);
                            setShowVincular(true);
                          }}
                          className="bg-gob-wine text-white px-5 py-2 rounded-xl hover:bg-[#1a473d] hover:shadow-md transition-all text-sm font-semibold flex items-center gap-2"
                        >
                          <LinkIcon size={16} /> Vincular
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedMemo(memo.idMemorandum);
                            setCierreForm(prev => ({...prev, IdMemorandum: memo.idMemorandum}));
                            setShowCierre(true);
                          }}
                          className="bg-gob-dark-green text-white px-5 py-2 rounded-xl hover:bg-[#0a1a17] hover:shadow-md transition-all text-sm font-semibold flex items-center gap-2"
                        >
                          <Check size={16} /> Cerrar
                        </button>
                      </>
                    )}
                    {memo.estado === 'Cerrado' && (
                      <button 
                        onClick={() => downloadPdf(memo.idMemorandum)}
                        className="bg-gray-900 text-white px-5 py-2 rounded-xl hover:bg-gray-800 hover:shadow-md transition-all text-sm font-semibold flex items-center gap-2"
                      >
                        <Download size={16} /> PDF
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {memorandums.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    <ClipboardList className="mx-auto h-12 w-12 text-gray-200 mb-3" />
                    No hay memorándums registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL APERTURA PREMIUM */}
      {showApertura && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden">
            <div className="bg-gradient-to-r from-gob-dark-wine to-gob-wine p-6 text-white border-b border-white/10">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <FileText />
                Apertura de Memorándum
              </h2>
              <p className="text-sm text-gob-sand mt-1">Registre el inicio del documento para seguimiento de candidatos.</p>
            </div>
            
            <form onSubmit={handleCreateApertura} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                
                {/* Folio y Fecha */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">No. Memorándum</label>
                  <input type="text" required placeholder="Ej. MEMO-2026-001" 
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-wine outline-none transition-colors"
                    value={aperturaForm.NumeroMemorandumApertura} onChange={e => setAperturaForm({...aperturaForm, NumeroMemorandumApertura: e.target.value})} />
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Fecha Emisión</label>
                  <input type="date" required 
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-wine outline-none transition-colors"
                    value={aperturaForm.FechaApertura} onChange={e => setAperturaForm({...aperturaForm, FechaApertura: e.target.value})} />
                </div>

                {/* Funcionario Emisor */}
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Funcionario Emisor</label>
                  <select required 
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-wine outline-none transition-colors bg-white"
                    onChange={handleFuncionarioAperturaChange} defaultValue=""
                  >
                    <option value="" disabled>Seleccione un funcionario del catálogo...</option>
                    {funcionarios.map(f => (
                      <option key={f.idFuncionario} value={f.idFuncionario}>{f.nombreCompleto}</option>
                    ))}
                  </select>
                </div>

                {/* Read-only Puesto y Área */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1"><Briefcase size={12}/> Puesto</label>
                  <input type="text" readOnly className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-gray-500 cursor-not-allowed"
                    value={aperturaForm.EmisorAperturaPuesto} placeholder="Autocompletado" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1"><Building2 size={12}/> Área</label>
                  <input type="text" readOnly className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-gray-500 cursor-not-allowed"
                    value={aperturaForm.EmisorAperturaArea} placeholder="Autocompletado" />
                </div>

                {/* Asunto */}
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Asunto / Descripción</label>
                  <textarea required rows={3} placeholder="Breve descripción del motivo de atención..."
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-wine outline-none transition-colors resize-none"
                    value={aperturaForm.DescripcionBreve} onChange={e => setAperturaForm({...aperturaForm, DescripcionBreve: e.target.value})}></textarea>
                </div>
              </div>

              <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-gray-100">
                <button type="button" onClick={() => setShowApertura(false)} className="px-6 py-2.5 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold transition">
                  Cancelar
                </button>
                <button type="submit" className="px-8 py-2.5 bg-gob-wine text-white rounded-xl shadow-lg hover:bg-gob-dark-wine hover:shadow-xl font-bold transition-all transform hover:-translate-y-0.5">
                  Generar Apertura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CIERRE PREMIUM */}
      {showCierre && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[95vh]">
            <div className="bg-gob-dark-green p-6 text-white border-b border-white/10 shrink-0">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Check />
                Cierre de Memorándum
              </h2>
              <p className="text-sm text-green-100 mt-1">Complete el cuerpo del documento para la generación final del PDF.</p>
            </div>
            
            <div className="overflow-y-auto p-8 flex-1">
              <form id="cierreForm" onSubmit={handleCloseMemo} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">No. Memorándum Cierre</label>
                    <input type="text" required placeholder="Opcional: Si cambió de folio" 
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-dark-green outline-none transition-colors"
                      value={cierreForm.NumeroMemorandumCierre} onChange={e => setCierreForm({...cierreForm, NumeroMemorandumCierre: e.target.value})} />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Fecha de Cierre</label>
                    <input type="date" required 
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-dark-green outline-none transition-colors"
                      value={cierreForm.FechaEmisionCierre} onChange={e => setCierreForm({...cierreForm, FechaEmisionCierre: e.target.value})} />
                  </div>

                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Lugar de Emisión</label>
                    <input type="text" required 
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-dark-green outline-none transition-colors"
                      value={cierreForm.LugarEmision} onChange={e => setCierreForm({...cierreForm, LugarEmision: e.target.value})} />
                  </div>

                  {/* Funcionario Emisor Cierre */}
                  <div className="col-span-2 space-y-1 p-5 rounded-2xl bg-gray-50/50 border border-gray-100">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 block">1. Funcionario que Emite (Firma)</label>
                    <select required 
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-gob-dark-green outline-none transition-colors bg-white"
                      onChange={handleFuncionarioCierreChange} defaultValue=""
                    >
                      <option value="" disabled>Seleccione el emisor...</option>
                      {funcionarios.map(f => (
                        <option key={f.idFuncionario} value={f.idFuncionario}>{f.nombreCompleto} - {f.puesto}</option>
                      ))}
                    </select>
                  </div>

                  {/* Funcionario Destinatario */}
                  <div className="col-span-2 space-y-1 p-5 rounded-2xl bg-blue-50/30 border border-blue-50">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 block">2. Funcionario Destinatario</label>
                    <select required 
                      className="w-full px-4 py-3 rounded-xl border-2 border-blue-100 focus:border-blue-400 outline-none transition-colors bg-white"
                      onChange={e => setCierreForm({...cierreForm, IdDestinatario: parseInt(e.target.value)})} defaultValue=""
                    >
                      <option value="" disabled>Seleccione a quién va dirigido...</option>
                      {funcionarios.map(f => (
                        <option key={f.idFuncionario} value={f.idFuncionario}>{f.nombreCompleto} - {f.puesto}</option>
                      ))}
                    </select>
                  </div>

                  {/* Cuerpo Documento */}
                  <div className="col-span-2 space-y-1 mt-4">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex justify-between">
                      <span>Cuerpo / Dictamen Final</span>
                      <span className="text-gray-400 font-normal normal-case">Será impreso en el PDF</span>
                    </label>
                    <div className="bg-white rounded-xl border-2 border-gray-100 focus-within:border-gob-dark-green transition-colors overflow-hidden">
                      <ReactQuill 
                        theme="snow"
                        placeholder="Redacte el cuerpo del informe, conclusiones y acuerdos..."
                        value={cierreForm.CuerpoDocumento} 
                        onChange={val => setCierreForm({...cierreForm, CuerpoDocumento: val})}
                        className="[&_.ql-container]:border-none [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-gray-100 [&_.ql-editor]:min-h-[150px] [&_.ql-editor]:text-gray-700"
                      />
                    </div>
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex justify-end gap-4 shrink-0 bg-gray-50">
              <button type="button" onClick={() => setShowCierre(false)} className="px-6 py-2.5 rounded-xl text-gray-600 hover:bg-gray-200 font-semibold transition">
                Cancelar
              </button>
              <button form="cierreForm" type="submit" className="px-8 py-2.5 bg-gob-dark-green text-white rounded-xl shadow-lg hover:bg-[#0a1a17] hover:shadow-xl font-bold transition-all transform hover:-translate-y-0.5 flex items-center gap-2">
                <Check size={20} strokeWidth={3} />
                Guardar Cierre y Generar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VINCULAR PERSONA */}
      {showVincular && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[95vh]">
            <div className="bg-gradient-to-r from-[#bc955c] to-[#a57f2c] p-6 text-white border-b border-white/10 shrink-0">
              <h2 className="text-2xl font-bold flex items-center gap-2 drop-shadow-sm">
                <LinkIcon />
                Vincular Candidato/Prospecto
              </h2>
              <p className="text-sm text-amber-50 mt-1 font-medium">Añade personas al Memorándum para su seguimiento.</p>
            </div>
            
            <div className="overflow-y-auto p-8 flex-1">
              <form id="vincularForm" onSubmit={handleVincularElemento} className="space-y-6">
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Tipo de Elemento</label>
                  <select 
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 focus:border-[#bc955c] outline-none transition-colors bg-white"
                    value={vincularForm.TipoElemento}
                    onChange={(e) => setVincularForm({...vincularForm, TipoElemento: e.target.value, IdPersona: 0})}
                  >
                    <option value="Candidato (SNE)">Candidato (Buscador SNE)</option>
                    <option value="Prospecto (Call Center)">Prospecto (Call Center)</option>
                  </select>
                </div>

                {vincularForm.TipoElemento === 'Candidato (SNE)' ? (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Buscar Candidato</label>
                    <BuscadorSearchSelector 
                      onSelect={(buscador) => setVincularForm({...vincularForm, IdPersona: buscador.id || buscador.cveSolicitante})} 
                      showRecent={true}
                      placeholder="Buscar por Nombre, CURP o Folio..."
                    />
                    {vincularForm.IdPersona > 0 && (
                      <p className="text-green-600 text-sm font-semibold mt-2 flex items-center gap-1">
                        <Check size={16} /> Candidato seleccionado (ID: {vincularForm.IdPersona})
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Buscar Prospecto</label>
                    <ProspectoSearchSelector 
                      onSelect={(prospecto) => setVincularForm({...vincularForm, IdPersona: prospecto.idProspecto || prospecto.IdProspecto})} 
                      placeholder="Buscar prospecto por Nombre, Apellidos o ID..."
                    />
                    {vincularForm.IdPersona > 0 && (
                      <p className="text-[#bc955c] text-sm font-semibold mt-2 flex items-center gap-1">
                        <Check size={16} /> Prospecto seleccionado (ID: {vincularForm.IdPersona})
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1 mt-4">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    Historial / Motivo de Seguimiento
                  </label>
                  <textarea 
                    required 
                    rows={4} 
                    placeholder="Escriba brevemente por qué se está vinculando a esta persona al memorándum..."
                    className="w-full px-5 py-4 rounded-xl border-2 border-gray-100 focus:border-[#bc955c] outline-none transition-colors resize-none leading-relaxed text-gray-700"
                    value={vincularForm.HistorialSeguimiento} 
                    onChange={e => setVincularForm({...vincularForm, HistorialSeguimiento: e.target.value})}
                  ></textarea>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex justify-end gap-4 shrink-0 bg-gray-50">
              <button type="button" onClick={() => setShowVincular(false)} className="px-6 py-2.5 rounded-xl text-gray-600 hover:bg-gray-200 font-semibold transition">
                Cancelar
              </button>
              <button form="vincularForm" type="submit" className="px-8 py-2.5 bg-[#bc955c] text-white rounded-xl shadow-lg hover:bg-[#a57f2c] hover:shadow-xl font-bold transition-all transform hover:-translate-y-0.5 flex items-center gap-2">
                <LinkIcon size={20} strokeWidth={3} />
                Vincular al Memorándum
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLES DEL MEMORANDUM */}
      {showDetalle && detalleData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-gray-50 rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[95vh]">
            <div className="bg-gradient-to-r from-gob-dark-wine to-gob-wine p-6 text-white shrink-0 flex justify-between items-center border-b border-white/10">
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-2 drop-shadow-sm">
                  <FileText />
                  Detalle del Memorándum
                </h2>
                <p className="text-sm text-white/80 mt-1 font-medium">Expediente completo y trazabilidad de personas vinculadas.</p>
              </div>
              <span className={`px-4 py-1.5 rounded-full text-xs font-black tracking-widest uppercase shadow-sm ${detalleData.estado === 'Cerrado' ? 'bg-gob-dark-green text-white' : 'bg-gob-gold text-white'}`}>
                {detalleData.estado}
              </span>
            </div>

            <div className="overflow-y-auto p-8 flex-1 space-y-8">
              
              {/* Sección Apertura */}
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-gob-gold"></div>
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 border-b pb-3">
                  <Info className="text-gob-gold w-5 h-5" /> Información de Apertura
                </h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">No. Memorándum</p>
                    <p className="font-semibold text-gray-800">{detalleData.numeroMemorandumApertura}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Fecha de Emisión</p>
                    <p className="font-semibold text-gray-800">{new Date(detalleData.fechaApertura).toLocaleDateString()}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Funcionario Emisor</p>
                    <p className="font-semibold text-gray-800">{detalleData.emisorAperturaNombre}</p>
                    <p className="text-sm text-gray-500 mt-1">{detalleData.emisorAperturaPuesto} - {detalleData.emisorAperturaArea}</p>
                  </div>
                  <div className="col-span-2 bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Asunto / Descripción</p>
                    <p className="text-gray-700 leading-relaxed text-sm whitespace-pre-wrap">{detalleData.descripcionBreve}</p>
                  </div>
                </div>
              </div>

              {/* Sección Vinculados */}
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-blue-500"></div>
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 border-b pb-3">
                  <Users className="text-blue-500 w-5 h-5" /> Personas Vinculadas ({detalleData.elementos?.length || 0})
                </h3>
                {detalleData.elementos && detalleData.elementos.length > 0 ? (
                  <div className="grid gap-4">
                    {detalleData.elementos.map((el: any) => (
                      <div key={el.idMemorandumElemento} className="bg-gray-50 rounded-xl p-4 border border-gray-100 flex items-start gap-4 hover:shadow-md transition-shadow">
                        <div className="p-3 bg-white rounded-xl shadow-sm">
                          <User className="text-blue-600 w-6 h-6" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded uppercase tracking-wider">
                                {el.tipoElemento}
                              </span>
                              <p className="font-bold text-gray-800 mt-2 text-sm">{el.nombrePersona || `Persona ID: ${el.idPersona}`}</p>
                              {el.nombrePersona && <p className="text-xs text-gray-500 font-medium">Persona ID: {el.idPersona}</p>}
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <div className="flex items-center gap-1 text-xs text-gray-400 font-medium">
                                <Clock className="w-3 h-3" />
                                {new Date(el.fechaVinculacion).toLocaleDateString()}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormatoModalData({
                                      cveAtencion: el.idMemorandumElemento || 'MEMO-' + (detalleData.numeroMemorandumApertura || '001'),
                                      fecha: el.fechaVinculacion || detalleData.fechaApertura,
                                      hora: new Date(el.fechaVinculacion || Date.now()).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
                                      observacion: el.historialSeguimiento || detalleData.descripcionBreve || 'Atención y vinculación ciudadana registrada en el memorándum institucional.',
                                      consejero: detalleData.emisorAperturaNombre || userInfo?.nombre || 'Personal del SNE Chiapas',
                                      consejeroCargo: detalleData.emisorAperturaPuesto || 'Atención Ciudadana y Vinculación',
                                      buscadorNombre: el.nombrePersona || `Persona ID: ${el.idPersona}`,
                                      folio: `MEMO-${detalleData.numeroMemorandumApertura}`,
                                      tipoCita: 'Atención Ciudadana / Memorándum Institucional',
                                      unidadOperativa: 'Servicio Nacional de Empleo Chiapas'
                                    });
                                    setShowFormatoModal(true);
                                  }}
                                  className="text-[10px] font-bold uppercase tracking-wider border border-[#ddc9a3] text-[#545454] bg-[#ddc9a3]/20 hover:bg-[#ddc9a3] hover:text-[#2d2415] px-3 py-1.5 rounded transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
                                  title="Ver / Imprimir Formato de Atención"
                                >
                                  <Printer size={12} />
                                  <span>Formato Atención</span>
                                </button>

                                <button
                                  onClick={() => {
                                    if (expandedElement?.idElemento === el.idMemorandumElemento) {
                                      setExpandedElement(null);
                                    } else {
                                      setExpandedElement({ 
                                        idElemento: el.idMemorandumElemento, 
                                        idPersona: el.idPersona, 
                                        nombre: el.nombrePersona || '',
                                        tipo: el.tipoElemento 
                                      });
                                    }
                                  }}
                                  className={`text-[10px] font-bold uppercase tracking-wider border px-3 py-1.5 rounded transition-colors flex items-center gap-1 shadow-sm ${
                                    expandedElement?.idElemento === el.idMemorandumElemento 
                                      ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700' 
                                      : 'bg-white border-gray-200 text-gray-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50'
                                  }`}
                                >
                                  <Eye size={12} />
                                  {expandedElement?.idElemento === el.idMemorandumElemento ? 'Ocultar Expediente' : 'Ver Expediente'}
                                </button>
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 bg-white p-3 rounded-lg border border-gray-100 mt-2 whitespace-pre-wrap leading-relaxed">
                            {el.historialSeguimiento || 'Sin motivo especificado'}
                          </p>
                          
                          {/* INLINE EXPEDIENTE */}
                          {expandedElement?.idElemento === el.idMemorandumElemento && token && (
                            <div className="mt-4 pt-4 border-t border-gray-200 animate-fade-in">
                              {expandedElement.tipo.toLowerCase().includes('candidato') ? (
                                <ExpedienteBuscadorModal
                                  token={token}
                                  buscadorId={expandedElement.idPersona}
                                  buscadorNombre={expandedElement.nombre}
                                  onClose={() => setExpandedElement(null)}
                                  inline={true}
                                />
                              ) : (
                                <HistorialInteraccionesModal
                                  onClose={() => setExpandedElement(null)}
                                  idProspecto={expandedElement.idPersona}
                                  nombreProspecto={expandedElement.nombre}
                                  token={token}
                                  inline={true}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-medium">No hay personas vinculadas a este memorándum.</p>
                  </div>
                )}
              </div>

              {/* Sección Cierre */}
              {detalleData.estado === 'Cerrado' && (
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-2 h-full bg-gob-dark-green"></div>
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 border-b pb-3">
                    <FileCheck className="text-gob-dark-green w-5 h-5" /> Información de Cierre
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">No. Memorándum</p>
                      <p className="font-semibold text-gray-800">{detalleData.numeroMemorandumCierre}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Fecha de Emisión</p>
                      <p className="font-semibold text-gray-800">{detalleData.fechaEmisionCierre ? new Date(detalleData.fechaEmisionCierre).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Funcionario Emisor</p>
                      <p className="font-semibold text-gray-800">{detalleData.emisorCierreNombre}</p>
                      <p className="text-sm text-gray-500 mt-1">{detalleData.emisorCierrePuesto} - {detalleData.emisorCierreArea}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Funcionario Destinatario</p>
                      <p className="font-semibold text-gray-800">{detalleData.destinatarioNombre}</p>
                      <p className="text-sm text-gray-500 mt-1">{detalleData.destinatarioPuesto}</p>
                    </div>
                    <div className="col-span-2 bg-gray-50 p-4 rounded-xl border border-gray-100 mt-2">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Cuerpo del Documento</p>
                      <div 
                        className="text-gray-700 text-sm leading-relaxed ql-editor px-0 py-2 bg-transparent"
                        dangerouslySetInnerHTML={{ __html: detalleData.cuerpoDocumento }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 bg-white flex justify-end shrink-0">
              <button 
                onClick={() => setShowDetalle(false)} 
                className="px-8 py-2.5 bg-gray-800 text-white rounded-xl shadow-md hover:bg-gray-700 hover:shadow-lg font-bold transition-all"
              >
                Cerrar Detalles
              </button>
            </div>
          </div>
        </div>
      )}

      {showFormatoModal && (
        <FormatoAtencionModal
          token={token || ''}
          isOpen={showFormatoModal}
          onClose={() => setShowFormatoModal(false)}
          data={formatoModalData}
        />
      )}

    </div>
  );
};
