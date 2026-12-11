import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { getCanalizacionBuetError } from '../utils/vacancyUtils';
import { 
  Briefcase, 
  Trash2, 
  Plus, 
  Search,
  Building,
  CheckCircle,
  FileText,
  Clock,
  Info,
  Zap,
  Users,
  Award,
  CheckCircle2,
  QrCode
} from 'lucide-react';
import { InclusiveJobTitleInput } from '../components/InclusiveJobTitleInput';
import { VacanteFormModal } from '../components/VacanteFormModal';
import { EmpresaModal } from '../components/EmpresaModal';
import { QrOfertaModal } from '../components/QrOfertaModal';
import { parseVacancyToForm } from '../utils/vacancyUtils';



export default function OfertasView() {
  const {
    companyVacancies,
    companyApplicants,
    newVacancyForm,
    setNewVacancyForm,
    showNewVacancyModal,
    setShowNewVacancyModal,
    handleCreateVacante,
    handleUpdatePostulacionEstatus,
    companyProfile,
    resetNewVacancyForm,
    editingVacancyId,
    setEditingVacancyId,
    handleDeleteVacante,
    handleCancelVacante,
    handleReactivarVacante,
    userInfo,
    token
  } = useAppContext();

  const [cancelingVacante, setCancelingVacante] = useState<any>(null);
  const [cancelForm, setCancelForm] = useState({
    fechaCancelacion: new Date().toISOString().split('T')[0],
    usuarioCancelacion: '',
    motivoPreset: 'Plaza cubierta por otros medios',
    motivoDetalle: ''
  });
  const [viewingCancelDetails, setViewingCancelDetails] = useState<any>(null);
  const [viewingMatchDetails, setViewingMatchDetails] = useState<any>(null);
  const [matchingVacancyModal, setMatchingVacancyModal] = useState<any>(null);
  const [matchingCandidatesList, setMatchingCandidatesList] = useState<any[]>([]);
  const [isLoadingMatchingCandidates, setIsLoadingMatchingCandidates] = useState(false);
  const [linkingCandidateId, setLinkingCandidateId] = useState<number | null>(null);
  const [showEditEmpresaModal, setShowEditEmpresaModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedVacancyForQr, setSelectedVacancyForQr] = useState<any>(null);

  const handleOpenMatchingCandidatesModal = async (vacante: any) => {
    setMatchingVacancyModal(vacante);
    setIsLoadingMatchingCandidates(true);
    try {
      const candidates = await api.getVacancyMatchingCandidates(token, vacante.id);
      setMatchingCandidatesList(Array.isArray(candidates) ? candidates : []);
    } catch (err) {
      console.error('Error fetching matching candidates:', err);
      setMatchingCandidatesList([]);
    } finally {
      setIsLoadingMatchingCandidates(false);
    }
  };

  const handleVincularCandidateToVacante = async (seekerId: number) => {
    if (!matchingVacancyModal) return;
    const candidate = matchingCandidatesList.find(
      (c: any) => Number(c.seekerId || c.id || c.cveSolicitante) === Number(seekerId)
    );
    const buetError = getCanalizacionBuetError(matchingVacancyModal, candidate);
    if (buetError) {
      alert(buetError);
      return;
    }
    setLinkingCandidateId(seekerId);
    try {
      await api.vincularCandidatoToVacante(token, matchingVacancyModal.id, seekerId);
      setMatchingCandidatesList(prev => prev.filter(c => c.seekerId !== seekerId));
    } catch (err: any) {
      alert(err.message || 'Error al vincular el candidato.');
    } finally {
      setLinkingCandidateId(null);
    }
  };

  const handleOpenCancelModal = (vacante: any) => {
    setCancelingVacante(vacante);
    const defaultUser = userInfo?.nombre || userInfo?.email || companyProfile?.nombre || 'Usuario SIVILAB';
    setCancelForm({
      fechaCancelacion: new Date().toISOString().split('T')[0],
      usuarioCancelacion: defaultUser,
      motivoPreset: 'Plaza cubierta por otros medios',
      motivoDetalle: ''
    });
  };

  const handleConfirmCancelationSubmit = async () => {
    if (!cancelingVacante) return;
    const finalMotivo = cancelForm.motivoDetalle
      ? `${cancelForm.motivoPreset} - ${cancelForm.motivoDetalle}`
      : cancelForm.motivoPreset;

    await handleCancelVacante(cancelingVacante.id || cancelingVacante.cveVacante, {
      fechaCancelacion: cancelForm.fechaCancelacion,
      usuarioCancelacion: cancelForm.usuarioCancelacion,
      motivoCancelacion: finalMotivo
    });
    setCancelingVacante(null);
  };

  const handleConfirmReactivacion = async () => {
    if (confirm('¿Estás seguro de que deseas reactivar esta oferta?')) {
      await handleReactivarVacante(newVacancyForm.id || newVacancyForm.cveVacante, { usuario: userInfo?.nombre || 'Usuario SIVILAB' });
      setShowNewVacancyModal(false);
    }
  };

  const handleOpenModal = () => {
    resetNewVacancyForm();
    setShowNewVacancyModal(true);
  };

  const handleEditVacancyClick = (v: any) => {
    const formData = parseVacancyToForm(v);
    setNewVacancyForm(formData);
    setEditingVacancyId(v.id || v.cveVacante);
    setShowNewVacancyModal(true);
  };

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Vacancy management header */}
      <div className="bg-white border border-gob-border p-6 rounded-b shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#545454] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#bc955c]" />
            Mis Ofertas y Puestos de Trabajo
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            Razón Social: {companyProfile.nombre} | RFC: {companyProfile.rfc} | Folio SNE: {companyProfile.folioSne}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button 
            type="button"
            onClick={() => setShowEditEmpresaModal(true)}
            className="bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs uppercase tracking-wider px-4 py-3 rounded-lg border border-slate-300 transition-all cursor-pointer shadow-2xs flex items-center gap-2"
            title="Modificar los datos generales, fiscales y de reclutamiento de la empresa"
          >
            <Building className="w-4 h-4 text-[#bc955c]" />
            <span>Modificar Empresa</span>
          </button>
          <button 
            onClick={handleOpenModal}
            className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-lg transition-all cursor-pointer shadow-sm hover:shadow-md flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Nueva Vacante</span>
          </button>
        </div>
      </div>

      {/* Vacancy lists table */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Vacantes Publicadas ante el SNE</h3>
        <div className="border border-gob-border rounded overflow-hidden shadow-sm bg-white">
          <table className="w-full text-left border-collapse text-xs sm:text-sm bg-white">
            <thead>
              <tr className="bg-[#f5f5f7] text-slate-500 border-b border-gob-border font-bold">
                <th className="p-4 uppercase tracking-wider">No. Vacante</th>
                <th className="p-4 uppercase tracking-wider">Puesto Ofrecido</th>
                <th className="p-4 uppercase tracking-wider">Plazas</th>
                <th className="p-4 uppercase tracking-wider">Salario</th>
                <th className="p-4 uppercase tracking-wider">Vinculados (SNE)</th>
                <th className="p-4 uppercase tracking-wider">Colocados</th>
                <th className="p-4 uppercase tracking-wider">Estatus</th>
                <th className="p-4 uppercase tracking-wider text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white font-mono text-slate-700">
              {companyVacancies && companyVacancies.length > 0 ? (
                companyVacancies.map((vacante: any) => {
                  const vinculadosCount = companyApplicants.filter((app: any) => (app.idVacante === vacante.id || app.vacante?.id === vacante.id)).length;
                  const colocadosCount = companyApplicants.filter((app: any) => (app.idVacante === vacante.id || app.vacante?.id === vacante.id) && app.status === 4).length;
                  return (
                    <tr key={vacante.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-mono font-bold text-slate-700">#{vacante.id || vacante.cveVacante}</td>
                      <td className="p-4 text-slate-800 font-sans font-bold">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{vacante.puestoOfrecido}</span>
                          {(vacante.estatus === 8 || vacante.publicarBUE) && (
                            <span 
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider shadow-xs"
                              title="Oferta Verificada ante el SNE / BUET con Sello Oficial"
                            >
                              <Award className="w-3 h-3 text-amber-200 fill-amber-200" />
                              <span>Sello Oficial</span>
                            </span>
                          )}
                          {vacante.estatus === 7 && (
                            <span 
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold uppercase tracking-wider"
                              title="Oferta exclusiva para vinculación interna por el consejero SNE"
                            >
                              <span>Solo Colocación</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 font-mono">{vacante.noPlazas || 1}</td>
                      <td className="p-4 text-[#9f2241] font-bold font-mono">${vacante.salario?.toLocaleString()}</td>
                      <td className="p-4 text-slate-600 font-mono">{vinculadosCount}</td>
                      <td className="p-4 text-emerald-600 font-bold font-mono">{colocadosCount}</td>
                      <td className="p-4 font-sans">
                        {vacante.estatus === 8 ? (
                          <span className="px-2.5 py-0.5 text-[9px] font-black bg-gradient-to-r from-amber-50 to-amber-100 text-amber-950 rounded-full border border-amber-300 uppercase tracking-wide inline-flex items-center gap-1 shadow-xs ring-1 ring-amber-400/40">
                            <Award className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                            <span>Verificada</span>
                          </span>
                        ) : vacante.estatus === 7 ? (
                          <span className="px-2.5 py-0.5 text-[9px] font-black bg-indigo-100 text-indigo-800 rounded-full border border-indigo-300 uppercase tracking-wide inline-flex items-center gap-1 shadow-2xs">
                            <Users className="w-3 h-3 text-indigo-600" />
                            <span>Solo Colocación</span>
                          </span>
                        ) : vacante.estatus === 1 ? (
                          <span className="px-2.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-700 rounded border border-emerald-300 uppercase">Vigente</span>
                        ) : vacante.estatus === 3 ? (
                          <button
                            type="button"
                            onClick={() => setViewingCancelDetails(vacante)}
                            className="px-2.5 py-0.5 text-[9px] font-bold bg-rose-100 hover:bg-rose-200 text-rose-700 rounded border border-rose-300 uppercase cursor-pointer inline-flex items-center gap-1 transition-colors"
                            title="Ver motivo de cancelación"
                          >
                            <span>Cancelada</span>
                            <Info className="w-3 h-3 text-rose-600" />
                          </button>
                        ) : vacante.estatus === 4 ? (
                          <span className="px-2.5 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-800 rounded border border-amber-300 uppercase">Vencida</span>
                        ) : vacante.estatus === 5 ? (
                          <span className="px-2.5 py-0.5 text-[9px] font-bold bg-green-100 text-green-800 rounded border border-green-300 uppercase">Colocada</span>
                        ) : vacante.estatus === 6 ? (
                          <span className="px-2.5 py-0.5 text-[9px] font-bold bg-purple-100 text-purple-700 rounded border border-purple-300 uppercase">Privada</span>
                        ) : (
                          <span className="px-2.5 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-500 rounded border border-slate-200 uppercase">Cerrada</span>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2 font-sans">
                        {vacante.estatus === 1 && (
                          <button
                            type="button"
                            onClick={() => handleOpenMatchingCandidatesModal(vacante)}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-[10px] uppercase px-2.5 py-1 rounded transition-colors inline-flex items-center gap-1 border border-indigo-200 cursor-pointer shadow-xs"
                            title="Buscar candidatos con mayor compatibilidad para esta oferta"
                          >
                            <Zap className="w-3 h-3 text-indigo-600 fill-indigo-600" />
                            <span>Match Candidatos</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEditVacancyClick(vacante)}
                          className="bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-[10px] uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 border border-blue-200 cursor-pointer"
                        >
                          {vacante.estatus === 1 ? 'Editar' : 'Consultar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVacancyForQr(vacante);
                            setShowQrModal(true);
                          }}
                          className="bg-emerald-50 hover:bg-emerald-100 text-[#235b4e] font-bold text-[10px] uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 border border-emerald-300 cursor-pointer shadow-2xs"
                          title="Generar Código QR y enlace público para promocionar esta oferta"
                        >
                          <QrCode className="w-3 h-3 text-[#235b4e]" />
                          <span>QR</span>
                        </button>
                        {vacante.estatus === 3 ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm('¿Estás seguro de que deseas reactivar esta oferta?')) {
                                  handleReactivarVacante(vacante.id || vacante.cveVacante, { usuario: userInfo?.nombre || 'Usuario SIVILAB' });
                                }
                              }}
                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10px] uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 border border-emerald-200 cursor-pointer"
                              title="Reactivar Oferta de Empleo"
                            >
                              Reactivar
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewingCancelDetails(vacante)}
                              className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 border border-rose-200 cursor-pointer"
                            >
                              Ver Motivo
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenCancelModal(vacante)}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold text-[10px] uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 border border-amber-200 cursor-pointer"
                          >
                            Cancelar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteVacante(vacante.id)}
                          className="bg-red-50 hover:bg-red-100 text-red-600 font-bold text-[10px] uppercase px-2 py-1 rounded transition-colors inline-flex items-center gap-1 border border-red-200 cursor-pointer"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-slate-400 italic font-sans">No se encontraron vacantes registradas.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidatos Postulados Table */}
      <div className="space-y-4 pt-6 border-t border-slate-200">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Candidatos Postulados / Vinculados por el SNE</h3>
        <div className="border border-gob-border rounded overflow-hidden shadow-sm bg-white">
          <table className="w-full text-left border-collapse text-xs sm:text-sm bg-white">
            <thead>
              <tr className="bg-[#f5f5f7] text-slate-500 border-b border-gob-border font-bold">
                <th className="p-4 uppercase tracking-wider">Folio</th>
                <th className="p-4 uppercase tracking-wider">Candidato</th>
                <th className="p-4 uppercase tracking-wider">Puesto Aplicado</th>
                <th className="p-4 uppercase tracking-wider">Compatibilidad Match</th>
                <th className="p-4 uppercase tracking-wider">Fecha Postulación</th>
                <th className="p-4 uppercase tracking-wider">Estatus</th>
                <th className="p-4 uppercase tracking-wider text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white text-slate-700 font-medium">
              {companyApplicants && companyApplicants.length > 0 ? (
                companyApplicants.map((app: any) => {
                  const scoreTotal = app.match?.scoreTotal ?? 85.0;
                  const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';

                  return (
                  <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-mono text-slate-400">{app.folio}</td>
                    <td className="p-4 font-sans">
                      <span className="font-bold text-slate-850 block">
                        {app.buscador?.nombre} {app.buscador?.paterno || ''} {app.buscador?.materno || ''}
                      </span>
                      <span className="text-[10px] text-slate-450 font-mono">CURP: {app.buscador?.curp}</span>
                      {app.buscador?.telefono && <span className="text-[10px] text-slate-500 block">Tel: {app.buscador.telefono}</span>}
                    </td>
                    <td className="p-4 font-sans">
                      <span className="font-bold text-slate-800">{app.vacante?.puestoOfrecido}</span>
                      <span className="text-[10px] text-slate-400 font-mono block">Folio: #{app.vacante?.id || app.vacante?.cveVacante || app.vacante?.noVacante}</span>
                    </td>
                    <td className="p-4 font-sans">
                      <button
                        type="button"
                        onClick={() => setViewingMatchDetails(app)}
                        className={`px-2.5 py-1 text-xs font-extrabold font-mono rounded border ${matchBg} cursor-pointer inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity`}
                        title="Ver desglose del 100% de la coincidencia"
                      >
                        <span>{scoreTotal}% MATCH</span>
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </td>
                    <td className="p-4 font-mono text-slate-500">
                      {new Date(app.fechaEnvio).toLocaleDateString()}
                    </td>
                    <td className="p-4 font-sans">
                      {app.status === 1 && <span className="px-2 py-0.5 text-[9px] font-bold bg-blue-100 text-blue-700 rounded border border-blue-200">POSTULADO</span>}
                      {app.status === 2 && <span className="px-2 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-700 rounded border border-amber-200">ENTREVISTA</span>}
                      {app.status === 4 && <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-700 rounded border border-emerald-300">COLOCADO</span>}
                      {app.status === 5 && <span className="px-2 py-0.5 text-[9px] font-bold bg-rose-100 text-rose-700 rounded border border-rose-300">RECHAZADO</span>}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {app.status === 1 && (
                        <>
                          <button
                            onClick={() => handleUpdatePostulacionEstatus(app.id, 2)}
                            className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded transition-all cursor-pointer"
                          >
                            Entrevistar
                          </button>
                          <button
                            onClick={() => handleUpdatePostulacionEstatus(app.id, 5)}
                            className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded transition-all cursor-pointer"
                          >
                            Rechazar
                          </button>
                        </>
                      )}
                      {app.status === 2 && (
                        <>
                          <button
                            onClick={() => handleUpdatePostulacionEstatus(app.id, 4)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded transition-all cursor-pointer"
                          >
                            Colocar
                          </button>
                          <button
                            onClick={() => handleUpdatePostulacionEstatus(app.id, 5)}
                            className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded transition-all cursor-pointer"
                          >
                            Rechazar
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 italic">
                    No hay postulantes registrados en tus vacantes por el momento.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* VacanteFormModal is rendered here or globally */}
      {showNewVacancyModal && <VacanteFormModal />}
      {/* Modal para Cancelar Vacante / Oferta de Empleo */}
      {cancelingVacante && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-lg w-full flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-4.5 flex justify-between items-center border-b-2 border-rose-600 shadow-md">
              <div>
                <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2 text-white">
                  <Briefcase className="w-5 h-5 text-rose-400" />
                  Cancelar Oferta de Empleo
                </h3>
                <p className="text-xs text-slate-300 font-medium uppercase mt-0.5">
                  Especifique la fecha, usuario y motivo de cancelación
                </p>
              </div>
              <button 
                onClick={() => setCancelingVacante(null)}
                className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 text-2xl font-bold cursor-pointer transition-colors leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-semibold">
              <div className="bg-amber-50 border border-amber-200 rounded p-3 text-amber-800 text-xs">
                <p className="font-bold">⚠️ Atención:</p>
                <p className="mt-1">
                  Está por cambiar el estatus de la vacante <span className="font-extrabold font-mono">"{cancelingVacante.puestoOfrecido}"</span> (Folio: #{cancelingVacante.id || cancelingVacante.cveVacante || cancelingVacante.noVacante}) a <span className="font-bold text-rose-700">CANCELADA</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Fecha de Cancelación</label>
                  <input
                    type="date"
                    className="border border-gob-border p-2.5 rounded text-slate-800 font-mono font-medium focus:outline-none focus:border-[#4a90e2]"
                    value={cancelForm.fechaCancelacion}
                    onChange={e => setCancelForm({ ...cancelForm, fechaCancelacion: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[9px] font-bold">Usuario que Cancela</label>
                  <input
                    type="text"
                    className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                    placeholder="Nombre del usuario"
                    value={cancelForm.usuarioCancelacion}
                    onChange={e => setCancelForm({ ...cancelForm, usuarioCancelacion: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[9px] font-bold">Motivo Principal de Cancelación</label>
                <select
                  className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                  value={cancelForm.motivoPreset}
                  onChange={e => setCancelForm({ ...cancelForm, motivoPreset: e.target.value })}
                >
                  <option value="Plaza cubierta por otros medios">Plaza cubierta por otros medios</option>
                  <option value="Cubierta con candidato SNE / SIVILAB">Cubierta con candidato SNE / SIVILAB</option>
                  <option value="Cancelada por decisión de la empresa">Cancelada por decisión de la empresa</option>
                  <option value="Presupuesto no disponible / Congelado">Presupuesto no disponible / Congelado</option>
                  <option value="Cambio de perfil o requerimientos del puesto">Cambio de perfil o requerimientos del puesto</option>
                  <option value="Oferta duplicada o con errores">Oferta duplicada o con errores</option>
                  <option value="Otro motivo">Otro motivo</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[9px] font-bold">Aclaraciones o Detalle del Motivo</label>
                <textarea
                  rows={3}
                  placeholder="Escriba aquí observaciones adicionales sobre por qué se canceló esta oferta..."
                  className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                  value={cancelForm.motivoDetalle}
                  onChange={e => setCancelForm({ ...cancelForm, motivoDetalle: e.target.value })}
                />
              </div>
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end gap-3 border-t border-gob-border">
              <button 
                onClick={() => setCancelingVacante(null)}
                className="border border-gob-border hover:bg-slate-100 font-bold text-xs uppercase px-4 py-2 rounded transition-all cursor-pointer text-slate-600 bg-white"
              >
                Regresar
              </button>
              <button 
                onClick={handleConfirmCancelationSubmit}
                className="bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs uppercase px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                🚫 Confirmar Cancelación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Ver Detalle de Cancelación */}
      {viewingCancelDetails && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-md w-full flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-rose-900 text-white p-4 flex justify-between items-center border-b border-rose-700">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Info className="w-5 h-5 text-rose-300" />
                  Detalle de Cancelación de Oferta
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Información registrada sobre la baja de la vacante
                </p>
              </div>
              <button 
                onClick={() => setViewingCancelDetails(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Puesto de la Oferta</span>
                <span className="text-sm font-extrabold text-slate-800">{viewingCancelDetails.puestoOfrecido}</span>
                <span className="text-xs text-slate-500 font-mono block">Folio de Vacante: #{viewingCancelDetails.id || viewingCancelDetails.cveVacante || viewingCancelDetails.noVacante}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[9px] uppercase text-slate-400 font-bold block">Fecha de Cancelación</span>
                  <span className="text-xs font-bold text-rose-800 font-mono">
                    {viewingCancelDetails.fechaCancelacion || 'No registrada'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase text-slate-400 font-bold block">Usuario que Canceló</span>
                  <span className="text-xs font-bold text-slate-700">
                    {viewingCancelDetails.usuarioCancelacion || 'No especificado'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Motivo de Cancelación</span>
                <div className="bg-rose-50 border border-rose-200 rounded p-3 mt-1 text-slate-800 font-medium text-xs leading-relaxed whitespace-pre-wrap">
                  {viewingCancelDetails.motivoCancelacion || 'Sin motivo registrado.'}
                </div>
              </div>
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end border-t border-gob-border">
              <button 
                onClick={() => setViewingCancelDetails(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs uppercase px-5 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal para Ver Desglose del Match Score (100%) */}
      {viewingMatchDetails && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-lg w-full flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-[#ddc9a3] text-[#3d321d] p-4 flex justify-between items-center border-b border-[#bc955c]/30">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-[#3d321d]" />
                  Validación y Desglose de Match (100%)
                </h3>
                <p className="text-[10px] text-[#3d321d]/80 font-semibold uppercase mt-0.5">
                  Coincidencia ponderada entre la oferta y el candidato
                </p>
              </div>
              <button 
                onClick={() => setViewingMatchDetails(null)}
                className="text-[#3d321d]/80 hover:text-[#3d321d] text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs font-semibold">
              <div className="bg-[#f5f5f7] p-4 rounded border border-gob-border flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Candidato Postulado</span>
                  <span className="text-sm font-extrabold text-slate-800 block">
                    {viewingMatchDetails.buscador?.nombre} {viewingMatchDetails.buscador?.paterno}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">Vacante: {viewingMatchDetails.vacante?.puestoOfrecido}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Porcentaje Total</span>
                  <span className="text-xl font-extrabold text-emerald-700 font-mono">
                    {viewingMatchDetails.match?.scoreTotal ?? 85}%
                  </span>
                </div>
              </div>

              {/* Progress bars for 6 weighted criteria */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold text-[#545454] uppercase tracking-wider border-b border-gob-border pb-1">
                  Criterios de Ponderación Oficial SNE
                </h4>

                {/* 1. Puesto (20%) */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-bold">
                    <span className="text-slate-700">1. Puesto Ofrecido vs. Solicitado (20%)</span>
                    <span className="font-mono text-emerald-700">{viewingMatchDetails.match?.scorePuesto ?? 20} / 20%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${((viewingMatchDetails.match?.scorePuesto ?? 20) / 20) * 100}%` }}
                    />
                  </div>
                </div>

                {/* 2. Ocupación (20%) */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-bold">
                    <span className="text-slate-700">2. Clave de Ocupación (20%)</span>
                    <span className="font-mono text-emerald-700">{viewingMatchDetails.match?.scoreOcupacion ?? 20} / 20%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${((viewingMatchDetails.match?.scoreOcupacion ?? 20) / 20) * 100}%` }}
                    />
                  </div>
                </div>

                {/* 3. Experiencia y Conocimientos (10%) */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-bold">
                    <span className="text-slate-700">3. Experiencia y Conocimientos (10%)</span>
                    <span className="font-mono text-emerald-700">{viewingMatchDetails.match?.scoreExperiencia ?? 10} / 10%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${((viewingMatchDetails.match?.scoreExperiencia ?? 10) / 10) * 100}%` }}
                    />
                  </div>
                </div>

                {/* 4. Actividades o Funciones (10%) */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-bold">
                    <span className="text-slate-700">4. Actividades o Funciones (10%)</span>
                    <span className="font-mono text-emerald-700">{viewingMatchDetails.match?.scoreActividades ?? 10} / 10%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${((viewingMatchDetails.match?.scoreActividades ?? 10) / 10) * 100}%` }}
                    />
                  </div>
                </div>

                {/* 5. Competencias (30%) */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-bold">
                    <span className="text-slate-700">5. Competencias Laborales (30%)</span>
                    <span className="font-mono text-emerald-700">{viewingMatchDetails.match?.scoreCompetencias ?? 25} / 30%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-[#bc955c] h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${((viewingMatchDetails.match?.scoreCompetencias ?? 25) / 30) * 100}%` }}
                    />
                  </div>
                </div>

                {/* 6. Escolaridad (10%) */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-bold">
                    <span className="text-slate-700">6. Escolaridad Requerida (10%)</span>
                    <span className="font-mono text-emerald-700">{viewingMatchDetails.match?.scoreEscolaridad ?? 10} / 10%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${((viewingMatchDetails.match?.scoreEscolaridad ?? 10) / 10) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end border-t border-gob-border">
              <button 
                onClick={() => setViewingMatchDetails(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs uppercase px-5 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar Desglose
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal para Buscar y Vincular Candidatos por Match Score desde la Oferta */}
      {matchingVacancyModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-3xl w-full flex flex-col max-h-[85vh] shadow-2xl overflow-hidden">
            <div className="bg-[#9f2241] text-white p-4 flex justify-between items-center border-b border-[#bc955c]/30">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#bc955c] fill-[#bc955c]" />
                  Candidatos Compatibles (Match Score SNE)
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Oferta: <span className="font-extrabold text-white">{matchingVacancyModal.puestoOfrecido}</span> (Folio: #{matchingVacancyModal.id || matchingVacancyModal.cveVacante || matchingVacancyModal.noVacante})
                </p>
              </div>
              <button 
                onClick={() => setMatchingVacancyModal(null)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs font-semibold">
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-indigo-900 flex items-center justify-between">
                <div>
                  <p className="font-bold text-xs">⚡ Búsqueda de Coincidencia Inteligente:</p>
                  <p className="text-[11px] text-indigo-800 mt-0.5 font-medium">
                    Mostrando candidatos ordenados por su nivel de compatibilidad (100% total) según puesto, ocupación, experiencia, actividades, competencias y escolaridad.
                  </p>
                </div>
              </div>

              {isLoadingMatchingCandidates ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto" />
                  <p className="font-bold">Calculando y evaluando candidatos del SNE...</p>
                </div>
              ) : matchingCandidatesList.length > 0 ? (
                <div className="divide-y divide-slate-200 border border-gob-border rounded-lg overflow-hidden bg-white shadow-xs">
                  {matchingCandidatesList.map((cand: any) => {
                    const scoreTotal = cand.match?.scoreTotal ?? 85;
                    const matchBg = scoreTotal >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : scoreTotal >= 70 ? 'bg-blue-100 text-blue-800 border-blue-300' : scoreTotal >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-300';

                    return (
                      <div key={cand.seekerId} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-850">
                              {cand.nombre} {cand.paterno} {cand.materno}
                            </span>
                            <span className={`px-2 py-0.5 text-[11px] font-extrabold font-mono rounded border ${matchBg}`}>
                              {scoreTotal}% MATCH
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 font-medium">
                            <span><strong className="text-slate-700 font-semibold">CURP:</strong> {cand.curp}</span>
                            {cand.telefono && <span><strong className="text-slate-700 font-semibold">Tel:</strong> {cand.telefono}</span>}
                            {cand.email && <span><strong className="text-slate-700 font-semibold">Email:</strong> {cand.email}</span>}
                          </div>

                          {cand.habilidades && (
                            <p className="text-[11px] text-slate-600 font-sans italic bg-slate-50 p-1.5 rounded border border-slate-150 mt-1">
                              <strong>Habilidades/Conocimientos:</strong> {cand.habilidades}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 self-end md:self-center">
                          <button
                            type="button"
                            onClick={() => setViewingMatchDetails({ buscador: cand, vacante: matchingVacancyModal, match: cand.match })}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-1.5 rounded border border-slate-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Ver desglose del 100%"
                          >
                            <Info className="w-3.5 h-3.5 text-slate-500" />
                            <span>Desglose</span>
                          </button>

                          <button
                            type="button"
                            disabled={linkingCandidateId === cand.seekerId}
                            onClick={() => handleVincularCandidateToVacante(cand.seekerId)}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider px-3.5 py-1.5 rounded transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
                          >
                            {linkingCandidateId === cand.seekerId ? (
                              <span>Vincular...</span>
                            ) : (
                              <>
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Vincular Candidato</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-lg text-slate-500 space-y-1">
                  <p className="font-bold text-sm">No hay candidatos pendientes de postular para esta vacante.</p>
                  <p className="text-xs">Todos los candidatos registrados ya están vinculados o en proceso.</p>
                </div>
              )}
            </div>

            <div className="bg-[#f5f5f7] p-4 flex justify-end border-t border-gob-border">
              <button 
                onClick={() => setMatchingVacancyModal(null)}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs uppercase px-5 py-2 rounded transition-all cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Modificar Datos de Empresa */}
      <EmpresaModal
        isOpen={showEditEmpresaModal}
        onClose={() => setShowEditEmpresaModal(false)}
        empresaToEdit={companyProfile}
        onSuccess={(saved) => {
          if (token) {
            api.getCompanyProfile(token).then((res) => {
              if (res) Object.assign(companyProfile, res);
            }).catch(e => console.error(e));
          }
        }}
      />

      {/* Modal de Código QR y Postulaciones Abiertas */}
      {showQrModal && (
        <QrOfertaModal
          isOpen={showQrModal}
          onClose={() => {
            setShowQrModal(false);
            setSelectedVacancyForQr(null);
          }}
          vacante={selectedVacancyForQr}
          token={token}
        />
      )}
    </div>
  );
}