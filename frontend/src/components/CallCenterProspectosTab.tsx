import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Phone, Users, Plus, Calendar, AlertCircle, History, Download, FileText } from 'lucide-react';
// @ts-ignore
import html2pdf from 'html2pdf.js';

export const CallCenterProspectosTab = ({ token, userInfo }: { token: string; userInfo: any }) => {
  const [prospectos, setProspectos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNuevoModal, setShowNuevoModal] = useState(false);
  const [soloActivos, setSoloActivos] = useState(true);
  const [interaccionModal, setInteraccionModal] = useState<{ idProspecto: number, nombreProspecto: string } | null>(null);
  const [historialModal, setHistorialModal] = useState<{ idProspecto: number, nombreProspecto: string } | null>(null);

  const fetchProspectos = async () => {
    setLoading(true);
    try {
      const response = await api.getProspectos(token, undefined, soloActivos);
      if (response && response.success) {
        setProspectos(response.prospectos || []);
      }
    } catch (e: any) {
      toast.error('Error al cargar prospectos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProspectos();
  }, [soloActivos]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#bc955c]" />
            Atención Ciudadana (Prospectos)
          </h2>
          <button
            onClick={() => setShowNuevoModal(true)}
            className="flex items-center gap-2 bg-[#bc955c] hover:bg-[#a6824e] text-white px-4 py-2 rounded font-bold text-xs"
          >
            <Plus className="w-4 h-4" />
            Nuevo Registro Rápido
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <label className="text-xs font-bold text-slate-700">Mostrar:</label>
          <select 
            className="border p-2 rounded text-xs"
            value={soloActivos ? '1' : '0'} 
            onChange={e => setSoloActivos(e.target.value === '1')}
          >
            <option value="1">Solo Pendientes / Activos</option>
            <option value="0">Todos los históricos</option>
          </select>
        </div>

        {loading ? (
          <p className="text-sm">Cargando...</p>
        ) : prospectos.length === 0 ? (
          <div className="text-center p-8 text-slate-500">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No hay prospectos en la bandeja.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Nombre</th>
                  <th className="p-3">Contacto</th>
                  <th className="p-3">Estatus</th>
                  <th className="p-3">Último Intento</th>
                  <th className="p-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prospectos.map((p) => {
                  const id = p.idProspecto || p.IdProspecto;
                  const nombreCompleto = `${p.nombre || p.Nombre} ${p.apellidos || p.Apellidos || ''}`;
                  const estatus = p.idEstatusProspecto || p.IdEstatusProspecto;

                  return (
                    <tr key={id} className="hover:bg-slate-50">
                      <td className="p-3 font-medium text-slate-800">
                        {nombreCompleto}
                        <br /><span className="text-xs text-slate-500 font-normal">{p.origenDescripcion || p.OrigenDescripcion}</span>
                      </td>
                      <td className="p-3">
                        <div className="text-xs">{p.telefono || p.Telefono || 'Sin Tel.'}</div>
                        <div className="text-xs text-slate-500">{p.correo || p.Correo || 'Sin Correo'}</div>
                      </td>
                      <td className="p-3">
                        <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-[10px] font-bold">
                          {p.estatusDescripcion || p.EstatusDescripcion}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-slate-600">
                        {p.ultimoIntento || p.UltimoIntento ? new Date(p.ultimoIntento || p.UltimoIntento).toLocaleString() : 'Ninguno'}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex flex-col gap-1 items-end">
                          {estatus !== 7 && estatus !== 4 && estatus !== 5 && (
                            <button 
                              onClick={() => setInteraccionModal({ idProspecto: id, nombreProspecto: nombreCompleto })} 
                              className="bg-[#235b4e]/10 text-[#235b4e] hover:bg-[#235b4e]/20 px-3 py-1.5 rounded font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center"
                            >
                              Registrar Llamada
                            </button>
                          )}
                          <button 
                            onClick={() => setHistorialModal({ idProspecto: id, nombreProspecto: nombreCompleto })} 
                            className="bg-slate-100 text-slate-600 hover:bg-slate-200 px-3 py-1.5 rounded font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center flex items-center justify-center gap-1"
                          >
                            <History className="w-3 h-3" /> Historial
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showNuevoModal && (
        <NuevoProspectoModal 
          onClose={() => setShowNuevoModal(false)}
          onSuccess={() => { setShowNuevoModal(false); fetchProspectos(); }}
          token={token}
        />
      )}

      {interaccionModal && (
        <RegistrarInteraccionModal
          onClose={() => setInteraccionModal(null)}
          onSuccess={() => { setInteraccionModal(null); fetchProspectos(); }}
          idProspecto={interaccionModal.idProspecto}
          nombreProspecto={interaccionModal.nombreProspecto}
          token={token}
        />
      )}

      {historialModal && (
        <HistorialInteraccionesModal
          onClose={() => setHistorialModal(null)}
          idProspecto={historialModal.idProspecto}
          nombreProspecto={historialModal.nombreProspecto}
          token={token}
        />
      )}
    </div>
  );
};

export const HistorialInteraccionesModal = ({ onClose, idProspecto, nombreProspecto, token, inline = false }: any) => {
  const [interacciones, setInteracciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfHeaders, setPdfHeaders] = useState({ secretaria: '', dependencia: '', direccion: '' });

  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadPDF = async () => {
    setIsExporting(true);
    try {
      const response = await api.getInteraccionesProspectoPdf(token, idProspecto);
      if (!response.ok) {
        throw new Error('Error al generar el PDF en el servidor');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Reporte_Prospecto_${nombreProspecto.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error generating PDF:", e);
      toast.error('Error al generar el PDF');
    } finally {
      setIsExporting(false);
    }
  };


  useEffect(() => {
    const fetchHistorial = async () => {
      try {
        const [res, headers] = await Promise.all([
          api.getInteraccionesProspecto(token, idProspecto),
          api.getPdfHeadersConfig(token).catch(() => null)
        ]);
        if (res && res.success) {
          setInteracciones(res.interacciones || []);
        }
        if (headers) {
          setPdfHeaders({ 
            secretaria: headers.secretaria || '', 
            dependencia: headers.dependencia || '', 
            direccion: headers.direccion || '' 
          });
        }
      } catch (err) {
        toast.error('Error al cargar el historial');
      } finally {
        setLoading(false);
      }
    };
    fetchHistorial();
  }, [idProspecto, token]);

  const content = (
    <div className={inline ? "bg-white rounded-xl shadow-inner w-full flex flex-col mt-4 border border-slate-200 overflow-hidden relative" : "bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"}>
        <div className="bg-[#235b4e] p-4 flex justify-between items-center">
          <h3 className="text-white font-bold text-lg flex items-center gap-2"><History className="w-5 h-5" /> Historial de Llamadas</h3>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="bg-slate-100/20 text-white hover:bg-slate-100/30 px-3 py-1.5 rounded-md flex items-center gap-1 transition-colors text-xs font-bold border border-white/20"
            >
              <Download size={14} />
              {isExporting ? 'Generando...' : 'Exportar PDF'}
            </button>
            <button onClick={onClose} className="text-white hover:text-red-200 ml-2">X</button>
          </div>

        </div>
        <div className="p-6 overflow-y-auto bg-slate-50 flex-1 relative min-h-[50vh]">
          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
            </div>
          ) : interacciones.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <Phone className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500 font-medium">No hay interacciones registradas.</p>
              <p className="text-sm text-slate-400 mt-1">Este prospecto no tiene llamadas o notas en su historial.</p>
            </div>
          ) : (
            <div className="relative border-l-2 border-slate-200 ml-3 md:ml-6 space-y-8 pb-4">
              {interacciones.map((intx: any, i: number) => (
                <div key={intx.idInteraccion || intx.IdInteraccion || i} className="relative pl-6 md:pl-8">
                  {/* Timeline Dot */}
                  <div className="absolute w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center -left-[17px] top-0 shadow-sm z-10">
                    <Phone className="w-4 h-4 text-indigo-500" />
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-md border bg-indigo-100 text-indigo-800 border-indigo-200">
                          LLAMADA
                        </span>
                        <span className="text-sm font-semibold text-slate-500">
                          {intx.fechaHora || intx.FechaHora ? new Date(intx.fechaHora || intx.FechaHora).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) : 'Fecha desconocida'}
                        </span>
                      </div>
                      
                      <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                        Estatus: {intx.resultadoDescripcion || intx.ResultadoDescripcion}
                      </span>
                    </div>

                    <p className="text-slate-700 whitespace-pre-wrap mt-3 text-sm leading-relaxed">
                      {intx.observaciones || intx.Observaciones}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-50 flex justify-end">
                      <p className="text-xs text-slate-400 italic font-medium">Por: {intx.nombreConsejero || intx.NombreConsejero}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
    </div>
  );

  return (
    <>
      {inline ? content : (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4">
          {content}
        </div>
      )}

      {/* Hidden layout for PDF Export (Uses purely inline styles to prevent html2canvas formatting issues) */}
      <div id="pdf-prospecto-export" style={{ display: 'none', position: 'absolute', top: 0, left: 0, zIndex: -100 }}>
        <div style={{ padding: '40px', fontFamily: 'sans-serif', backgroundColor: '#ffffff', color: '#1f2937', width: '800px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '4px solid #235b4e', paddingBottom: '20px', marginBottom: '30px' }}>
            <div style={{ width: '150px' }}>
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_izq.png`} 
                alt="Logo Izquierdo" 
                style={{ width: '100%', height: 'auto', display: 'block' }}
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
            
            <div style={{ flex: '1', textAlign: 'center', padding: '0 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {pdfHeaders.secretaria && <h2 style={{ fontSize: '16px', fontWeight: 'bold', textTransform: 'uppercase', color: '#235b4e', margin: '0 0 5px 0', lineHeight: '1.2' }}>{pdfHeaders.secretaria}</h2>}
              {pdfHeaders.dependencia && <h3 style={{ fontSize: '13px', fontWeight: '600', textTransform: 'uppercase', color: '#4b5563', margin: '0 0 5px 0', lineHeight: '1.2' }}>{pdfHeaders.dependencia}</h3>}
              {pdfHeaders.direccion && <h4 style={{ fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', color: '#6b7280', margin: '0 0 15px 0', lineHeight: '1.2' }}>{pdfHeaders.direccion}</h4>}
              
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e5e7eb', width: '100%' }}>
                <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', margin: '0 0 8px 0' }}>Historial de Interacciones (Prospecto)</h1>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#4b5563', margin: '0 0 8px 0' }}>{nombreProspecto}</p>
                <div style={{ fontSize: '11px', fontWeight: '500', color: '#6b7280' }}>
                  Fecha de emisión: {new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })} | ID Prospecto: {idProspecto}
                </div>
              </div>
            </div>

            <div style={{ width: '150px' }}>
              <img 
                src={`${api.assetsUrl}/uploads/logos/logo_der.png`} 
                alt="Logo Derecho" 
                style={{ width: '100%', height: 'auto', display: 'block' }}
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
            </div>
          </div>

          {/* Content */}
          <div style={{ position: 'relative' }}>
            {interacciones.map((intx, idx) => (
              <div key={idx} style={{ position: 'relative', paddingBottom: '0.5rem', pageBreakInside: 'avoid' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #f3f4f6', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '0.875rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '0.25rem 0.75rem', borderRadius: '0.375rem', color: '#4338ca', backgroundColor: '#e0e7ff' }}>
                      LLAMADA
                    </span>
                    <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#6b7280' }}>
                      {intx.fechaHora || intx.FechaHora ? new Date(intx.fechaHora || intx.FechaHora).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) : 'Fecha desconocida'}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '0.25rem 0.75rem', borderRadius: '9999px', textTransform: 'uppercase', letterSpacing: '0.05em', backgroundColor: '#f3f4f6', color: '#4b5563' }}>
                    Estatus: {intx.resultadoDescripcion || intx.ResultadoDescripcion}
                  </span>
                </div>
                
                <div style={{ padding: '0 0.5rem' }}>
                  <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: '#374151', whiteSpace: 'pre-wrap' }}>{intx.observaciones || intx.Observaciones}</p>
                  
                  <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #f9fafb', textAlign: 'right' }}>
                    <span style={{ fontSize: '0.75rem', fontStyle: 'italic', color: '#9ca3af', fontWeight: '500' }}>Por: {intx.nombreConsejero || intx.NombreConsejero}</span>
                  </div>
                </div>
              </div>
            ))}

            {interacciones.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2.5rem 0', color: '#6b7280' }}>
                No hay interacciones registradas.
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div style={{ marginTop: '4rem', paddingTop: '1.5rem', borderTop: '1px solid #e5e7eb', textAlign: 'center', fontSize: '0.75rem', color: '#9ca3af' }}>
            Este documento es de uso exclusivo y fue generado por SIVILAB - Sistema de Bolsa de Trabajo y Consejería.
          </div>
        </div>
      </div>
    </>
  );
};

const NuevoProspectoModal = ({ onClose, onSuccess, token }: any) => {
  const [form, setForm] = useState({ Nombre: '', Apellidos: '', Telefono: '', Correo: '', IdOrigenProspecto: 1, CP: '', Estado: '', Municipio: '', Colonia: '', Pais: '' });
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    try {
      const res = await api.insertarProspecto(token, form);
      if (res && res.success) {
        toast.success('Prospecto registrado exitosamente');
        onSuccess();
      }
    } catch (err) {
      toast.error('Error al registrar prospecto');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
        <div className="bg-[#bc955c] p-4 flex justify-between items-center">
          <h3 className="text-white font-bold text-lg">Nuevo Registro Rápido (Atención Ciudadana)</h3>
          <button onClick={onClose} className="text-white hover:text-red-200">X</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Nombre *</label>
              <input required value={form.Nombre} onChange={e => setForm({...form, Nombre: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Apellidos</label>
              <input value={form.Apellidos} onChange={e => setForm({...form, Apellidos: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Teléfono</label>
              <input value={form.Telefono} onChange={e => setForm({...form, Telefono: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Correo</label>
              <input type="email" value={form.Correo} onChange={e => setForm({...form, Correo: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            {/* Campos de Dirección añadidos */}
            <div>
              <label className="block text-xs font-bold mb-1">País</label>
              <input value={form.Pais} onChange={e => setForm({...form, Pais: e.target.value})} placeholder="Ej. México" className="w-full border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Código Postal</label>
              <input value={form.CP} onChange={e => setForm({...form, CP: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Estado</label>
              <input value={form.Estado} onChange={e => setForm({...form, Estado: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Municipio</label>
              <input value={form.Municipio} onChange={e => setForm({...form, Municipio: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold mb-1">Colonia</label>
              <input value={form.Colonia} onChange={e => setForm({...form, Colonia: e.target.value})} className="w-full border p-2 rounded text-sm" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold mb-1">Origen / Medio</label>
              <select value={form.IdOrigenProspecto} onChange={e => setForm({...form, IdOrigenProspecto: Number(e.target.value)})} className="w-full border p-2 rounded text-sm">
                <option value={1}>Redes Sociales (Facebook/WhatsApp)</option>
                <option value={2}>Feria de Empleo</option>
                <option value={3}>Recomendación / Boca a boca</option>
                <option value={4}>Atención Presencial (Rápida)</option>
                <option value={5}>Otro</option>
                <option value={6}>Vía Telefónica</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end pt-4 gap-2 border-t">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded font-bold text-slate-600 text-sm">Cancelar</button>
            <button type="submit" className="px-4 py-2 bg-[#bc955c] text-white rounded font-bold text-sm">Guardar Registro</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const RegistrarInteraccionModal = ({ onClose, onSuccess, idProspecto, nombreProspecto, token }: any) => {
  const [form, setForm] = useState({ IdResultadoInteraccion: 1, Observaciones: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.registrarInteraccionProspecto(token, idProspecto, form);
      if (res && res.success) {
        toast.success('Interacción registrada exitosamente');
        onSuccess();
      }
    } catch (err) {
      toast.error('Error al registrar interacción');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
        <div className="bg-[#235b4e] p-4 flex justify-between items-center">
          <h3 className="text-white font-bold text-lg">Registrar Interacción / Llamada</h3>
          <button onClick={onClose} className="text-white hover:text-red-200">X</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-slate-50 p-3 rounded border border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Prospecto Contactado</p>
            <p className="text-sm font-bold text-[#235b4e]">{nombreProspecto}</p>
          </div>
          
          <div>
            <label className="block text-xs font-bold mb-1">Resultado del intento *</label>
            <select required value={form.IdResultadoInteraccion} onChange={e => setForm({...form, IdResultadoInteraccion: Number(e.target.value)})} className="w-full border p-2.5 rounded text-sm bg-white">
              <option value={1}>No Contestó</option>
              <option value={2}>Buzón de Voz</option>
              <option value={3}>Número Equivocado / Fuera de Servicio</option>
              <option value={4}>Contactado (Pide volver a llamar)</option>
              <option value={5}>Contactado (No interesado)</option>
              <option value={6}>Contactado (Acepta registro)</option>
            </select>
          </div>
          
          <div>
            <label className="block text-xs font-bold mb-1 text-slate-700">Observaciones / Motivo detallado *</label>
            <textarea 
              required
              rows={4}
              placeholder="Describa el motivo por el cual no se pudo atender, lo que le comentó si contestó, o cualquier detalle relevante del intento..."
              value={form.Observaciones} 
              onChange={e => setForm({...form, Observaciones: e.target.value})} 
              className="w-full border p-3 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#235b4e]" 
            />
          </div>
          
          <div className="flex justify-end pt-4 gap-2 border-t mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded font-bold text-slate-600 text-sm transition-colors" disabled={saving}>Cancelar</button>
            <button type="submit" className="px-5 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white rounded font-bold text-sm transition-colors shadow-sm" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar Interacción'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
