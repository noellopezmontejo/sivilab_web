import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Phone, Users, Plus, Calendar, AlertCircle, History, Download, FileText, UserPlus, FileEdit, CheckCircle2, Search, X, UserCheck, Sparkles } from 'lucide-react';
import { NuevoBuscadorModal } from './NuevoBuscadorModal';
import { BuscadorProfileForm } from './BuscadorProfileForm';
import RegistrarLlamadaExpedienteModal from './RegistrarLlamadaExpedienteModal';
// @ts-ignore
import html2pdf from 'html2pdf.js';

interface CallCenterProspectosTabProps {
  token: string;
  userInfo: any;
  onNavigateToCandidate?: (idBuscador: number) => void;
  onScheduleCita?: (idBuscador: number, candidateData?: any) => void;
}

export const CallCenterProspectosTab: React.FC<CallCenterProspectosTabProps> = ({ 
  token, 
  userInfo, 
  onNavigateToCandidate,
  onScheduleCita 
}) => {
  const [prospectos, setProspectos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNuevoModal, setShowNuevoModal] = useState(false);
  const [soloActivos, setSoloActivos] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [interaccionModal, setInteraccionModal] = useState<{ idProspecto: number, nombreProspecto: string } | null>(null);
  const [historialModal, setHistorialModal] = useState<{ idProspecto: number, nombreProspecto: string } | null>(null);
  const [llamadaExpedienteModal, setLlamadaExpedienteModal] = useState<{ solicitanteId: number; nombre: string; telefono?: string; email?: string } | null>(null);

  // Estados para conversión de prospecto a candidato
  const [showConversionModal, setShowConversionModal] = useState(false);
  const [convertingProspecto, setConvertingProspecto] = useState<any | null>(null);
  const [conversionInitialData, setConversionInitialData] = useState<any | null>(null);

  // Estado para diálogo post-conversión
  const [showPostConversionModal, setShowPostConversionModal] = useState(false);
  const [convertedCandidateInfo, setConvertedCandidateInfo] = useState<any | null>(null);

  // Estado para complementar registro del candidato
  const [complementarModal, setComplementarModal] = useState<{ idBuscador: number; nombre: string } | null>(null);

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

  const handleStartConversion = (p: any) => {
    const rawApellidos = (p.apellidos || p.Apellidos || '').trim();
    const parts = rawApellidos.split(' ').filter(Boolean);
    const paterno = parts[0] || '';
    const materno = parts.slice(1).join(' ') || '';

    setConvertingProspecto(p);
    setConversionInitialData({
      nombre: (p.nombre || p.Nombre || '').trim(),
      paterno: paterno,
      materno: materno,
      telefono: (p.telefono || p.Telefono || '').trim(),
      email: (p.correo || p.Correo || '').trim(),
      curp: (p.curp || p.Curp || '').trim()
    });
    setShowConversionModal(true);
  };

  const handleConversionSuccess = async (nuevoId: number, candidateData?: any) => {
    setShowConversionModal(false);
    const prospecto = convertingProspecto;
    if (!prospecto) return;

    const idProspecto = prospecto.idProspecto || prospecto.IdProspecto;
    try {
      // 1. Vincular y marcar prospecto como convertido en BD
      await api.convertirProspecto(token, idProspecto, nuevoId);

      // 2. Registrar interacción automática informativa
      try {
        await api.registrarInteraccionProspecto(token, idProspecto, {
          IdResultadoInteraccion: 6, // Contactado (Acepta registro)
          Observaciones: `Prospecto convertido exitosamente a candidato en SIVILAB (ID Solicitante: #${nuevoId}). Se completó el pre-registro.`
        });
      } catch {}

      toast.success(`¡Prospecto convertido en candidato con éxito (ID #${nuevoId})!`);
      await fetchProspectos();

      // 3. Abrir modal con opciones para complementar registro o agendar cita
      setConvertedCandidateInfo({
        id: nuevoId,
        nombre: candidateData?.nombre 
          ? `${candidateData.nombre} ${candidateData.paterno || ''} ${candidateData.materno || ''}`.trim()
          : `${prospecto.nombre || prospecto.Nombre} ${prospecto.apellidos || prospecto.Apellidos || ''}`.trim(),
        curp: candidateData?.curp || '',
        email: candidateData?.email || prospecto.correo || prospecto.Correo || '',
        telefono: candidateData?.telefono || prospecto.telefono || prospecto.Telefono || ''
      });
      setShowPostConversionModal(true);
    } catch (err: any) {
      toast.error('Error al vincular el prospecto como candidato: ' + (err.message || ''));
    }
  };

  const handleOpenComplementar = async (p: any) => {
    let idBuscador = p.idBuscadorConvertido || p.IdBuscadorConvertido;
    const nombreCompleto = `${p.nombre || p.Nombre || ''} ${p.apellidos || p.Apellidos || ''}`.trim();

    if (!idBuscador) {
      // Búsqueda de respaldo por nombre si el campo no venía mapeado
      try {
        const found = await api.searchBuscadores(token, nombreCompleto);
        if (found && found.length > 0) {
          idBuscador = found[0].id || found[0].CveSolicitante;
        }
      } catch {}
    }

    if (!idBuscador) {
      toast.info('No se localizó el ID del candidato para este prospecto. Puede realizar la conversión primero.');
      return;
    }

    setComplementarModal({
      idBuscador,
      nombre: nombreCompleto
    });
  };

  const filteredProspectos = prospectos.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nombre = `${p.nombre || p.Nombre || ''} ${p.apellidos || p.Apellidos || ''}`.toLowerCase();
    const tel = (p.telefono || p.Telefono || '').toLowerCase();
    const correo = (p.correo || p.Correo || '').toLowerCase();
    const origen = (p.origenDescripcion || p.OrigenDescripcion || '').toLowerCase();
    return nombre.includes(q) || tel.includes(q) || correo.includes(q) || origen.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Phone className="w-5 h-5 text-[#bc955c]" />
              Atención Ciudadana (Prospectos)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Gestión de llamadas de atención ciudadana y conversión de prospectos en candidatos de SIVILAB.
            </p>
          </div>
          <button
            onClick={() => setShowNuevoModal(true)}
            className="flex items-center gap-2 bg-[#bc955c] hover:bg-[#a6824e] text-white px-4 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nuevo Registro Rápido
          </button>
        </div>

        {/* Filtros y Buscador */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700">Mostrar:</label>
            <select 
              className="border border-slate-300 p-2 rounded-lg text-xs bg-white font-medium focus:outline-none focus:border-[#235b4e]"
              value={soloActivos ? '1' : '0'} 
              onChange={e => setSoloActivos(e.target.value === '1')}
            >
              <option value="1">Solo Pendientes / Activos</option>
              <option value="0">Todos los históricos (incluye Convertidos)</option>
            </select>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input 
              type="text"
              placeholder="Buscar por nombre, teléfono o correo..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#235b4e]"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#235b4e] mb-2"></div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Cargando prospectos...</p>
          </div>
        ) : filteredProspectos.length === 0 ? (
          <div className="text-center p-8 text-slate-500">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50 text-slate-400" />
            <p className="font-semibold text-slate-700">No se encontraron prospectos.</p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery ? 'Pruebe con otro término de búsqueda.' : 'No hay prospectos registrados con los filtros seleccionados.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3">Nombre</th>
                  <th className="p-3">Contacto</th>
                  <th className="p-3">Estatus</th>
                  <th className="p-3">Último Intento</th>
                  <th className="p-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProspectos.map((p) => {
                  const id = p.idProspecto || p.IdProspecto;
                  const nombreCompleto = `${p.nombre || p.Nombre} ${p.apellidos || p.Apellidos || ''}`.trim();
                  const estatus = p.idEstatusProspecto || p.IdEstatusProspecto;
                  const isConvertido = estatus === 7 || !!(p.idBuscadorConvertido || p.IdBuscadorConvertido);

                  return (
                    <tr key={id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 font-medium text-slate-800">
                        <div className="font-bold text-slate-900">{nombreCompleto}</div>
                        <span className="text-[11px] text-slate-500 font-normal">
                          {p.origenDescripcion || p.OrigenDescripcion || 'Atención Ciudadana'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="text-xs font-semibold text-slate-700">{p.telefono || p.Telefono || 'Sin Tel.'}</div>
                        <div className="text-xs text-slate-500 truncate max-w-[200px]">{p.correo || p.Correo || 'Sin Correo'}</div>
                      </td>
                      <td className="p-3">
                        {isConvertido ? (
                          <span className="bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Convertido a Candidato
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-[10px] font-bold">
                            {p.estatusDescripcion || p.EstatusDescripcion || 'Pendiente'}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-xs text-slate-600">
                        {p.ultimoIntento || p.UltimoIntento ? new Date(p.ultimoIntento || p.UltimoIntento).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : 'Ninguno'}
                        <div className="text-[10px] text-slate-400 font-medium">Intentos: {p.totalIntentos || p.TotalIntentos || 0}</div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex flex-col gap-1.5 items-end min-w-[170px]">
                          {/* Botón principal de conversión o complementar */}
                          {isConvertido ? (
                            <button
                              onClick={() => handleOpenComplementar(p)}
                              className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                              title="Complementar o actualizar el expediente del candidato"
                            >
                              <FileEdit className="w-3.5 h-3.5" /> Complementar Registro
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStartConversion(p)}
                              className="bg-[#235b4e] hover:bg-[#1a473d] text-white px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                              title="Pre-registrar y convertir este prospecto en candidato de SIVILAB"
                            >
                              <UserPlus className="w-3.5 h-3.5" /> Convertir en Candidato
                            </button>
                          )}

                          {/* Botón Registrar Llamada (si aún no está descartado o convertido) */}
                          {!isConvertido && estatus !== 4 && estatus !== 5 && (
                            <button 
                              onClick={() => setInteraccionModal({ idProspecto: id, nombreProspecto: nombreCompleto })} 
                              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Phone className="w-3 h-3 text-[#235b4e]" /> Registrar Llamada
                            </button>
                          )}

                          {/* Botón Registrar Llamada en Expediente (si ya es candidato convertido) */}
                          {isConvertido && (p.idBuscadorConvertido || p.IdBuscadorConvertido) && (
                            <button 
                              onClick={() => setLlamadaExpedienteModal({ 
                                solicitanteId: p.idBuscadorConvertido || p.IdBuscadorConvertido, 
                                nombre: nombreCompleto,
                                telefono: p.telefono || p.Telefono,
                                email: p.correo || p.Correo
                              })} 
                              className="bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 px-3 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center flex items-center justify-center gap-1 cursor-pointer"
                              title="Registrar llamada realizada como atención libre en el expediente del candidato"
                            >
                              <Phone className="w-3 h-3 text-blue-600" /> Llamada a Candidato
                            </button>
                          )}

                          {/* Botón Historial de Interacciones */}
                          <button 
                            onClick={() => setHistorialModal({ idProspecto: id, nombreProspecto: nombreCompleto })} 
                            className="bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 px-3 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-colors w-full text-center flex items-center justify-center gap-1 border border-slate-200 cursor-pointer"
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

      {/* Modal Nuevo Prospecto Rápido */}
      {showNuevoModal && (
        <NuevoProspectoModal 
          onClose={() => setShowNuevoModal(false)}
          onSuccess={() => { setShowNuevoModal(false); fetchProspectos(); }}
          token={token}
        />
      )}

      {/* Modal de Conversión a Candidato con datos precargados */}
      {showConversionModal && (
        <NuevoBuscadorModal
          onClose={() => setShowConversionModal(false)}
          onSuccess={handleConversionSuccess}
          initialData={conversionInitialData}
          title="Convertir Prospecto en Candidato"
          subtitle="Pre-registro de candidato a partir de los datos capturados en Atención Ciudadana."
        />
      )}

      {/* Diálogo Post-Conversión exitosa */}
      {showPostConversionModal && convertedCandidateInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-fade-in text-slate-800">
            <div className="bg-gradient-to-r from-[#235b4e] to-[#1a473d] p-6 text-white text-center relative">
              <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-3 border border-white/20 shadow-inner">
                <CheckCircle2 className="w-9 h-9 text-emerald-300" />
              </div>
              <h3 className="text-xl font-black tracking-tight">¡Prospecto Convertido con Éxito!</h3>
              <p className="text-xs text-emerald-100 mt-1 font-medium">El prospecto ahora es un candidato oficial registrado en SIVILAB.</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold uppercase text-[10px]">Candidato:</span>
                  <span className="font-extrabold text-slate-800 text-sm">{convertedCandidateInfo.nombre}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold uppercase text-[10px]">ID Asignado (SIVILAB):</span>
                  <span className="font-mono font-bold text-[#235b4e] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    #{convertedCandidateInfo.id}
                  </span>
                </div>
                {convertedCandidateInfo.curp && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-bold uppercase text-[10px]">CURP:</span>
                    <span className="font-mono text-slate-700">{convertedCandidateInfo.curp}</span>
                  </div>
                )}
                {convertedCandidateInfo.telefono && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-bold uppercase text-[10px]">Teléfono:</span>
                    <span className="text-slate-700">{convertedCandidateInfo.telefono}</span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-600 text-center leading-relaxed">
                ¿Desea <strong>complementar el registro</strong> del candidato ahora (domicilio completo, escolaridad, experiencia laboral y puesto deseado)?
              </p>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const info = convertedCandidateInfo;
                    setShowPostConversionModal(false);
                    setComplementarModal({
                      idBuscador: info.id,
                      nombre: info.nombre
                    });
                  }}
                  className="w-full bg-[#235b4e] hover:bg-[#1a473d] text-white p-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <FileEdit className="w-4 h-4" /> Complementar Registro de Candidato
                </button>

                {onScheduleCita && (
                  <button
                    type="button"
                    onClick={() => {
                      const info = convertedCandidateInfo;
                      setShowPostConversionModal(false);
                      onScheduleCita(info.id, info);
                    }}
                    className="w-full bg-[#bc955c] hover:bg-[#a07c4c] text-white p-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" /> Agendar Cita de Atención
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowPostConversionModal(false)}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 p-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Continuar en Bandeja de Prospectos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Complementar Registro de Candidato */}
      {complementarModal && (
        <ComplementarCandidatoModal
          onClose={() => setComplementarModal(null)}
          idBuscador={complementarModal.idBuscador}
          nombreBuscador={complementarModal.nombre}
          token={token}
          onNavigateToCandidate={onNavigateToCandidate}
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

      {llamadaExpedienteModal && (
        <RegistrarLlamadaExpedienteModal
          token={token}
          solicitanteId={llamadaExpedienteModal.solicitanteId}
          candidatoNombre={llamadaExpedienteModal.nombre}
          candidatoTelefono={llamadaExpedienteModal.telefono}
          candidatoEmail={llamadaExpedienteModal.email}
          onClose={() => setLlamadaExpedienteModal(null)}
          onLlamadaRegistrada={() => {
            fetchProspectos();
          }}
        />
      )}
    </div>
  );
};

export const ComplementarCandidatoModal = ({
  onClose,
  idBuscador,
  nombreBuscador,
  token,
  onNavigateToCandidate
}: {
  onClose: () => void;
  idBuscador: number;
  nombreBuscador: string;
  token: string;
  onNavigateToCandidate?: (id: number) => void;
}) => {
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<any>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const fullProfile = await api.getBuscadorProfileById(token, idBuscador);
        setFormData(fullProfile || { id: idBuscador, cveSolicitante: idBuscador, nombre: nombreBuscador });
      } catch (err) {
        setFormData({ id: idBuscador, cveSolicitante: idBuscador, nombre: nombreBuscador });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [idBuscador, token]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateBuscador(token, idBuscador, formData);
      toast.success('¡Registro del candidato complementado y guardado correctamente!');
      onClose();
    } catch (err: any) {
      toast.error('Error al guardar datos del candidato: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 md:p-4 animate-fade-in text-slate-800 text-left">
      <div className="bg-white rounded-2xl border border-slate-200 w-[95vw] max-w-5xl flex flex-col p-4 md:p-6 space-y-4 shadow-2xl h-[95vh] md:h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-200 pb-4 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded border border-emerald-300">
                Expediente SIVILAB #{idBuscador}
              </span>
              <h3 className="text-lg font-black text-[#235b4e] uppercase tracking-wider flex items-center gap-2">
                <FileEdit className="w-5 h-5 text-[#bc955c]" /> Complementar Registro de Candidato
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Candidato: <strong className="text-slate-800">{nombreBuscador}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onNavigateToCandidate && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToCandidate(idBuscador);
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#235b4e]/30 text-[#235b4e] hover:bg-[#235b4e]/10 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                title="Abrir en el panel de gestión completa de consejero"
              >
                Panel de Gestión Completa →
              </button>
            )}
            <button 
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 text-2xl font-bold cursor-pointer p-1"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#235b4e] mb-3"></div>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Cargando expediente del candidato...</p>
            </div>
          ) : (
            <BuscadorProfileForm
              formData={formData}
              setFormData={setFormData}
              token={token}
              isBuscadorView={false}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-200 mt-2 shrink-0">
          <p className="text-[11px] text-slate-400">
            Los cambios se guardan directamente en el expediente oficial del candidato en SIVILAB.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors uppercase cursor-pointer disabled:opacity-50"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#235b4e] hover:bg-[#1a473d] rounded-lg transition-colors uppercase shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Información'}
            </button>
          </div>
        </div>
      </div>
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
