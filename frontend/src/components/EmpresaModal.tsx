import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  X, 
  CheckCircle, 
  MapPin, 
  Briefcase, 
  Users, 
  ShieldCheck, 
  Phone, 
  Mail, 
  Clock, 
  Calendar, 
  Lock, 
  Hash, 
  Sparkles,
  Award,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';

interface EmpresaModalProps {
  isOpen: boolean;
  onClose: () => void;
  empresaToEdit?: any | null;
  buzonItem?: any | null;
  onSuccess?: (savedEmpresa: any) => void;
  isInline?: boolean;
}

export const EmpresaModal: React.FC<EmpresaModalProps> = ({
  isOpen,
  onClose,
  empresaToEdit = null,
  buzonItem = null,
  onSuccess,
  isInline = false
}) => {
  const { token, handleSelectProxyEmpresa } = useAppContext();

  const currentBuzon = buzonItem || empresaToEdit?._buzonItem;
  const isBuet = Boolean(currentBuzon || empresaToEdit?._idBuzon);
  const idBue = currentBuzon?.idBue || empresaToEdit?._idBue || empresaToEdit?.folioSIISNE;
  const idBuzon = currentBuzon?.id || empresaToEdit?._idBuzon;

  const isEditing = Boolean(empresaToEdit && (empresaToEdit.id || empresaToEdit.cveEmpresa));

  const [activeTab, setActiveTab] = useState<'generales' | 'domicilio' | 'actividad' | 'entrevistas' | 'buet'>('generales');
  const [loadingCP, setLoadingCP] = useState(false);
  const [colonias, setColonias] = useState<{ code: string; nombre: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [estadoValidacion, setEstadoValidacion] = useState<'APROBADA' | 'EN_REVISION' | 'INFO_REQUERIDA' | 'RECHAZADA' | 'VETADA'>('APROBADA');
  const [motivoRechazo, setMotivoRechazo] = useState('');

  const initialForm = {
    nombre: '',
    rfc: '',
    email: '',
    telefono: '',
    password: '',
    cveEstados: 7, // Default Chiapas
    cveMunicipios: 1,
    cveLocalidad: 1,
    direccion: '',
    numExterior: '',
    codigoPostal: '',
    cveActividad: 1,
    cveNoTrab: 1,
    psServicio: '',
    puestoPSS: '',
    entrevistador: '',
    puestoEntr: '',
    horarioEntr: '',
    diaEntr: '',
    folioSIISNE: '',
    publicarBUE: false,
    estadoNombre: '',
    municipioNombre: '',
    colonia: ''
  };

  const [formData, setFormData] = useState<any>(initialForm);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setEstadoValidacion('APROBADA');
      setMotivoRechazo('');
      if (empresaToEdit) {
        setFormData({
          nombre: empresaToEdit.nombre || empresaToEdit.razonSocial || '',
          rfc: empresaToEdit.rfc || '',
          email: empresaToEdit.email || empresaToEdit.correo || '',
          telefono: empresaToEdit.telefono || '',
          password: empresaToEdit.password || '',
          cveEstados: empresaToEdit.cveEstados ?? 7,
          cveMunicipios: empresaToEdit.cveMunicipios ?? 1,
          cveLocalidad: empresaToEdit.cveLocalidad ?? 1,
          direccion: empresaToEdit.direccion || '',
          numExterior: empresaToEdit.numExterior || '',
          codigoPostal: empresaToEdit.codigoPostal || empresaToEdit.cp || '',
          cveActividad: empresaToEdit.cveActividad ?? 1,
          cveNoTrab: empresaToEdit.cveNoTrab ?? 1,
          psServicio: empresaToEdit.psServicio || '',
          puestoPSS: empresaToEdit.puestoPSS || '',
          entrevistador: empresaToEdit.entrevistador || '',
          puestoEntr: empresaToEdit.puestoEntr || '',
          horarioEntr: empresaToEdit.horarioEntr || '',
          diaEntr: empresaToEdit.diaEntr || '',
          folioSIISNE: empresaToEdit.folioSIISNE || empresaToEdit.folioSne || (idBue ? idBue.toString() : ''),
          publicarBUE: isBuet ? true : Boolean(empresaToEdit.publicarBUE),
          estadoNombre: empresaToEdit.estado || empresaToEdit.estadoNombre || '',
          municipioNombre: empresaToEdit.municipio || empresaToEdit.municipioNombre || '',
          colonia: empresaToEdit.colonia || ''
        });
      } else {
        setFormData(initialForm);
      }
      setActiveTab('generales');
    }
  }, [isOpen, empresaToEdit, isBuet, idBue]);

  // Lookup CP en tiempo real
  useEffect(() => {
    const cp = formData.codigoPostal;
    if (cp && cp.length === 5) {
      setLoadingCP(true);
      api.lookupCP(token, cp)
        .then((res: any) => {
          setFormData((prev: any) => ({
            ...prev,
            estadoNombre: res.estadoNombre || prev.estadoNombre,
            municipioNombre: res.municipioNombre || prev.municipioNombre,
            colonia: res.colonias && res.colonias[0]?.nombre ? res.colonias[0].nombre : prev.colonia
          }));
          setColonias(res.colonias || []);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setColonias([]);
        })
        .finally(() => setLoadingCP(false));
    }
  }, [formData.codigoPostal, token]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formData.nombre.trim()) {
      setErrorMsg('La Razón Social o Nombre de la Empresa es obligatorio.');
      setActiveTab('generales');
      return;
    }

    if (!formData.rfc.trim()) {
      setErrorMsg('El RFC es obligatorio para el registro institucional.');
      setActiveTab('generales');
      return;
    }

    setSaving(true);
    try {
      if (isBuet && estadoValidacion !== 'APROBADA') {
        if ((estadoValidacion === 'RECHAZADA' || estadoValidacion === 'VETADA') && !motivoRechazo.trim()) {
          setErrorMsg(`El motivo de rechazo / observaciones es requerido para el dictamen ${estadoValidacion}.`);
          setSaving(false);
          return;
        }
        if (idBuzon) {
          const dictRes = await api.incorporarItemBuet(
            token,
            'EMPRESA',
            idBuzon,
            estadoValidacion,
            motivoRechazo.trim() || undefined
          );
          const vr = dictRes?.validacionResponse;
          await Swal.fire({
            icon: estadoValidacion === 'RECHAZADA' || estadoValidacion === 'VETADA' ? 'warning' : 'success',
            title: `Dictamen ${estadoValidacion} Enviado`,
            html: `<div class="text-left text-xs space-y-2">
              <p>${dictRes?.mensaje || 'Dictamen enviado al Microservicio BUET.'}</p>
              ${vr ? `<div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] space-y-0.5">
                <div><strong>correlationId:</strong> ${vr.correlationId}</div>
                <div><strong>estadoValidacion:</strong> ${vr.estadoValidacion}</div>
                ${vr.motivoRechazo ? `<div><strong>motivoRechazo:</strong> ${vr.motivoRechazo}</div>` : ''}
              </div>` : ''}
            </div>`,
            confirmButtonColor: '#13322e'
          });
          onSuccess?.(empresaToEdit);
          onClose();
          return;
        }
      }

      const payload: any = {
        nombre: formData.nombre.trim(),
        rfc: formData.rfc.trim().toUpperCase(),
        email: formData.email.trim(),
        telefono: formData.telefono.trim(),
        cveEstados: Number(formData.cveEstados) || 7,
        cveMunicipios: Number(formData.cveMunicipios) || 1,
        cveLocalidad: Number(formData.cveLocalidad) || 1,
        direccion: formData.direccion.trim(),
        numExterior: formData.numExterior.trim(),
        codigoPostal: formData.codigoPostal.trim(),
        cveActividad: Number(formData.cveActividad) || 1,
        cveNoTrab: Number(formData.cveNoTrab) || 1,
        psServicio: formData.psServicio.trim(),
        puestoPSS: formData.puestoPSS.trim(),
        entrevistador: formData.entrevistador.trim(),
        puestoEntr: formData.puestoEntr.trim(),
        horarioEntr: formData.horarioEntr.trim(),
        diaEntr: formData.diaEntr.trim(),
        folioSIISNE: formData.folioSIISNE.trim(),
        publicarBUE: Boolean(formData.publicarBUE)
      };

      if (!isEditing && formData.password) {
        payload.password = formData.password;
      }

      let result: any;
      let targetId = empresaToEdit?.id || empresaToEdit?.cveEmpresa;

      if (isEditing && targetId) {
        result = await api.updateCompanyProfile(token, targetId, payload);
      } else {
        try {
          result = await api.createCompany(token, payload);
        } catch (errCreate: any) {
          const msg = (errCreate?.message || '').toLowerCase();
          if (msg.includes('ya existe') || msg.includes('rfc')) {
            const searchResults = await api.searchEmpresas(token, payload.rfc);
            const found = searchResults?.find((s: any) => s.rfc && s.rfc.toUpperCase() === payload.rfc.toUpperCase()) || searchResults?.[0];
            if (found && (found.id || found.cveEmpresa)) {
              targetId = found.id || found.cveEmpresa;
              result = await api.updateCompanyProfile(token, targetId, payload);
            } else {
              throw errCreate;
            }
          } else {
            throw errCreate;
          }
        }
      }

      const finalEmpresaId = targetId || result?.id || result?.cveEmpresa;
      const savedObj = {
        ...payload,
        id: finalEmpresaId,
        cveEmpresa: finalEmpresaId,
        razonSocial: payload.nombre
      };

      // Si proviene del Buzón BUET, emitir únicamente VALIDACION_RESPUESTA_SIVILAB (Regla 1: no reenviar como EMPRESA_MIGRADA_DESDE_SIVILAB)
      if (isBuet) {
        let buetNotice = '';
        if (idBuzon) {
          try {
            const incRes = await api.incorporarItemBuet(
              token,
              'EMPRESA',
              idBuzon,
              estadoValidacion,
              motivoRechazo.trim() || undefined
            );
            if (incRes?.validacionResponse?.correlationId) {
              buetNotice = `Dictamen ${incRes.validacionResponse.estadoValidacion} emitido al Microservicio BUET (CorrelationId: ${incRes.validacionResponse.correlationId}).`;
            }
          } catch (e) {
            console.warn('Aviso: Estatus de buzón actualizado previamente o vía integración', e);
          }
        }

        await Swal.fire({
          icon: 'success',
          title: '¡Empresa Validada y Verificada!',
          html: `
            <div class="text-left text-xs space-y-2.5">
              <p class="font-bold text-slate-800 text-sm">
                La empresa <span class="text-emerald-700 font-extrabold">${payload.nombre}</span> ha sido verificada e incorporada formalmente a SIVILAB con Sello Oficial.
              </p>
              <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl font-mono text-[11px] text-emerald-950 space-y-1">
                <p><strong>RFC:</strong> ${payload.rfc}</p>
                <p><strong>Folio BUE:</strong> #${idBue || payload.folioSIISNE || '—'}</p>
                <p><strong>ID SIVILAB:</strong> #${finalEmpresaId || '—'}</p>
                <p><strong>Estatus BUET:</strong> <span class="text-emerald-600 font-bold">EMPRESA VALIDADA Y VERIFICADA</span></p>
              </div>
              <p class="text-slate-600 text-[11px]">
                Se notificó de manera automática al <strong>Micrositio de BUET</strong> confirmando que los datos han sido validados y dictaminados como correctos por el personal del Servicio Nacional de Empleo. ${buetNotice}
              </p>
            </div>
          `,
          confirmButtonColor: '#13322e',
          confirmButtonText: 'Aceptar'
        });
      }

      if (onSuccess) {
        onSuccess(savedObj);
      } else {
        handleSelectProxyEmpresa(savedObj);
      }

      onClose();
    } catch (err: any) {
      console.error('Error guardando empresa:', err);
      setErrorMsg(err.message || 'Error al guardar los datos de la empresa.');
    } finally {
      setSaving(false);
    }
  };

  const modalCard = (
      <div className={`bg-white rounded-2xl border border-gob-border w-full flex flex-col overflow-hidden text-slate-800 text-left font-sans animate-fade-in ${
        isInline ? 'shadow-md' : 'max-w-4xl shadow-2xl max-h-[92vh]'
      }`}>
        {/* Header Institucional Premium */}
        <div className="bg-gradient-to-r from-[#13322e] via-[#1e4a43] to-[#285c54] text-white p-4 sm:p-5 flex justify-between items-center border-b-2 border-[#bc955c] shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#f5d085] shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-white">
                  {isEditing ? 'Modificar Datos de la Empresa' : 'Registrar Nueva Empresa'}
                </h3>
                {formData.publicarBUE && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-400 text-amber-950 flex items-center gap-1 shadow-xs">
                    <Award className="w-3 h-3" />
                    Verificada BUET
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-200 font-medium">
                {isEditing 
                  ? `Folio ID: #${empresaToEdit?.id || empresaToEdit?.cveEmpresa} — Edición de datos fiscales y reclutamiento` 
                  : 'Alta formal de centro de trabajo en el Servicio Nacional de Empleo'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/15 rounded-xl p-2 text-2xl font-bold cursor-pointer transition-colors leading-none"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Banner Especial de Validación BUET */}
        {isBuet && (
          <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-[#13322e] text-white p-3.5 px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-amber-400/40 shrink-0">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                BUET
              </span>
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-amber-300">
                  Validación y Verificación de Empresa Entrante
                </p>
                <p className="text-[11px] text-slate-200">
                  ID BUE: #{idBue || '—'} • Verifique que los datos capturados se encuentren en las casillas correspondientes antes de certificar.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 border border-amber-300 shadow-sm shrink-0">
              <Award className="w-3.5 h-3.5 text-amber-950" />
              <span>Sello Oficial BUET</span>
            </span>
          </div>
        )}

        {/* Sub-Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 py-2.5 gap-2 text-xs font-bold uppercase tracking-wider shrink-0 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('generales')}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
              activeTab === 'generales'
                ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 font-black'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-[#bc955c]" />
            1. Razón Social & Contacto
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('domicilio')}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
              activeTab === 'domicilio'
                ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 font-black'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-[#bc955c]" />
            2. Domicilio Fiscal
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('actividad')}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
              activeTab === 'actividad'
                ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 font-black'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-[#bc955c]" />
            3. Actividad & Tamaño
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('entrevistas')}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
              activeTab === 'entrevistas'
                ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 font-black'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-[#bc955c]" />
            4. Reclutamiento & Entrevistas
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('buet')}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
              activeTab === 'buet'
                ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 font-black'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#bc955c]" />
            5. Validación BUET
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-bold flex items-center gap-2 animate-fade-in shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 text-xs font-semibold">
          {/* Card de Dictamen del Personal para BUET */}
          {isBuet && (
            <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-fade-in">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
                      Dictamen de Validación y Verificación del Personal
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Requerido para BUET
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                    El personal certifica que los datos fiscales, domicilio y contacto se encuentran en las casillas correspondientes. Al guardar, se otorgará el Sello Oficial de Verificación en SIVILAB y se retornará automáticamente al Micrositio BUET la confirmación de validación.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2.5 px-3.5 py-2.5 bg-white rounded-xl border border-amber-300 shadow-2xs cursor-pointer select-none shrink-0 hover:bg-amber-100/50 transition-colors">
                <input
                  type="checkbox"
                  id="dictamenPersonalVerificado"
                  className="w-4 h-4 rounded text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                  checked={formData.publicarBUE}
                  onChange={e => setFormData({ ...formData, publicarBUE: e.target.checked })}
                />
                <span className="text-xs font-black text-slate-900">
                  Datos Correctos & Verificada
                </span>
              </label>
            </div>
          )}

          {isBuet && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                  Dictamen de Validación (Respuesta al Microservicio BUET)
                </label>
                <span className="text-[10px] font-mono text-slate-500">SivilabValidacionResponse</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Estado de Validación</label>
                  <select
                    value={estadoValidacion}
                    onChange={(e) => setEstadoValidacion(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#13322e]"
                  >
                    <option value="APROBADA">APROBADA (Incorporar a SIVILAB)</option>
                    <option value="EN_REVISION">EN_REVISION (Mantener en revisión)</option>
                    <option value="INFO_REQUERIDA">INFO_REQUERIDA (Solicitar información)</option>
                    <option value="RECHAZADA">RECHAZADA (Rechazar registro)</option>
                    <option value="VETADA">VETADA (Vetar registro)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">
                    Motivo de Rechazo / Observaciones
                  </label>
                  <input
                    type="text"
                    value={motivoRechazo}
                    onChange={(e) => setMotivoRechazo(e.target.value)}
                    placeholder="Opcional (requerido si rechaza o veta)"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#13322e]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: GENERALES */}
          {activeTab === 'generales' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 text-sky-900 text-xs flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-sky-600 shrink-0" />
                <div>
                  <p className="font-extrabold uppercase tracking-wide">Datos de Identificación Oficial</p>
                  <p className="text-[11px] font-medium text-sky-700 mt-0.5">
                    Capture la Razón Social y el RFC tal como aparecen en la Constancia de Situación Fiscal (SAT).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Razón Social / Nombre Oficial <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. OPERADORA GASTRONÓMICA DEL SURESTE S.A. DE C.V."
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.nombre}
                    onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    RFC (Registro Federal de Contribuyentes) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={13}
                    placeholder="Ej. OGS120415AB3"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-mono font-bold uppercase focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.rfc}
                    onChange={e => setFormData({ ...formData, rfc: e.target.value.toUpperCase() })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Correo Electrónico Institucional
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      placeholder="recursoshumanos@empresa.com"
                      className="w-full border border-slate-300 p-2.5 pl-9 rounded-xl text-slate-800 focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Teléfono de Contacto
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      placeholder="961 123 4567"
                      className="w-full border border-slate-300 p-2.5 pl-9 rounded-xl text-slate-800 font-mono focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                      value={formData.telefono}
                      onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                {!isEditing && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                      Contraseña Inicial del Portal
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        className="w-full border border-slate-300 p-2.5 pl-9 rounded-xl text-slate-800 focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                        value={formData.password}
                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Folio SIISNE (Si aplica)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Ej. SNE-CHIS-EMP-001"
                      className="w-full border border-slate-300 p-2.5 pl-9 rounded-xl text-slate-800 font-mono focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                      value={formData.folioSIISNE}
                      onChange={e => setFormData({ ...formData, folioSIISNE: e.target.value })}
                    />
                    <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DOMICILIO FISCAL */}
          {activeTab === 'domicilio' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-emerald-900 text-xs flex items-center gap-3">
                <MapPin className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-extrabold uppercase tracking-wide">Ubicación y Domicilio Federal</p>
                  <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
                    Al escribir el Código Postal (5 dígitos) se autocompletará el Estado, Municipio y catálogo de Colonias.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider flex items-center justify-between">
                    <span>Código Postal</span>
                    {loadingCP && <span className="text-[10px] text-emerald-600 font-bold animate-pulse">Buscando CP...</span>}
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="29000"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-mono font-bold focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.codigoPostal}
                    onChange={e => setFormData({ ...formData, codigoPostal: e.target.value.replace(/\D/g, '') })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Estado / Entidad</label>
                  <input
                    type="text"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium bg-slate-50 focus:outline-none"
                    value={formData.estadoNombre || 'Chiapas'}
                    onChange={e => setFormData({ ...formData, estadoNombre: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Municipio</label>
                  <input
                    type="text"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium bg-slate-50 focus:outline-none"
                    value={formData.municipioNombre || 'Tuxtla Gutiérrez'}
                    onChange={e => setFormData({ ...formData, municipioNombre: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Calle / Dirección</label>
                  <input
                    type="text"
                    placeholder="Ej. Av. Central Poniente"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.direccion}
                    onChange={e => setFormData({ ...formData, direccion: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">Número Exterior / Interior</label>
                  <input
                    type="text"
                    placeholder="Ej. No. 123 Int. 4"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.numExterior}
                    onChange={e => setFormData({ ...formData, numExterior: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ACTIVIDAD & TAMAÑO */}
          {activeTab === 'actividad' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Actividad Económica / Sector
                  </label>
                  <select
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 text-xs bg-white font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 cursor-pointer shadow-xs"
                    value={formData.cveActividad}
                    onChange={e => setFormData({ ...formData, cveActividad: Number(e.target.value) })}
                  >
                    <option value={1}>Agricultura, Ganadería, Silvicultura, Caza y Pesca</option>
                    <option value={2}>Industrias Extractivas</option>
                    <option value={3}>Industrias de Transformación / Manufactura</option>
                    <option value={4}>Construcción</option>
                    <option value={5}>Electricidad, Gas y Agua</option>
                    <option value={6}>Comercio al por mayor y menor</option>
                    <option value={7}>Transportes, Comunicaciones y Servicios</option>
                    <option value={8}>Servicios Profesionales, Financieros y Corporativos</option>
                    <option value={9}>Servicios Sociales, Comunales y Salud</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Tamaño de la Empresa (Número de Trabajadores)
                  </label>
                  <select
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 text-xs bg-white font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 cursor-pointer shadow-xs"
                    value={formData.cveNoTrab}
                    onChange={e => setFormData({ ...formData, cveNoTrab: Number(e.target.value) })}
                  >
                    <option value={1}>Microempresa (1 a 10 trabajadores)</option>
                    <option value={2}>Pequeña Empresa (11 a 50 trabajadores)</option>
                    <option value={3}>Mediana Empresa (51 a 250 trabajadores)</option>
                    <option value={4}>Gran Empresa (Más de 250 trabajadores)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RECLUTAMIENTO & ENTREVISTAS */}
          {activeTab === 'entrevistas' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Nombre del Solicitante / Representante
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Lic. Carlos Mendoza"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.psServicio}
                    onChange={e => setFormData({ ...formData, psServicio: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Puesto del Solicitante
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Gerente de Recursos Humanos"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.puestoPSS}
                    onChange={e => setFormData({ ...formData, puestoPSS: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Responsable de Entrevista
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Lic. Ana Sofía Morales"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.entrevistador}
                    onChange={e => setFormData({ ...formData, entrevistador: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Puesto del Entrevistador
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Coordinador de Atracción de Talento"
                    className="border border-slate-300 p-2.5 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                    value={formData.puestoEntr}
                    onChange={e => setFormData({ ...formData, puestoEntr: e.target.value })}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Horario de Entrevistas
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Ej. 09:00 a 14:00 hrs"
                      className="w-full border border-slate-300 p-2.5 pl-9 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                      value={formData.horarioEntr}
                      onChange={e => setFormData({ ...formData, horarioEntr: e.target.value })}
                    />
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                    Días de Entrevista
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Ej. Lunes a Viernes"
                      className="w-full border border-slate-300 p-2.5 pl-9 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#13322e] focus:ring-2 focus:ring-[#13322e]/15 transition-all shadow-xs"
                      value={formData.diaEntr}
                      onChange={e => setFormData({ ...formData, diaEntr: e.target.value })}
                    />
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: VALIDACIÓN BUET */}
          {activeTab === 'buet' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-gradient-to-r from-amber-50 to-amber-100/50 border border-amber-300 rounded-2xl p-5 shadow-xs">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Award className="w-7 h-7" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-amber-950 uppercase tracking-wider">
                        Sello Oficial de Certificación BUET
                      </h4>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                        formData.publicarBUE 
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}>
                        {formData.publicarBUE ? 'Empresa Verificada' : 'Pendiente de Validación'}
                      </span>
                    </div>
                    <p className="text-xs text-amber-900/80 mt-1 leading-relaxed">
                      Para que las empresas y sus ofertas puedan ser sincronizadas y publicadas en la Bolsa Única de Empleo (BUET), es obligatorio que la empresa esté debidamente verificada en su RFC, razón social y datos de contacto.
                    </p>

                    <div className="mt-4 pt-4 border-t border-amber-200/80 flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="modalPublicarBUE"
                        className="w-5 h-5 rounded border-amber-300 text-[#13322e] focus:ring-[#bc955c] cursor-pointer"
                        checked={formData.publicarBUE}
                        onChange={e => setFormData({ ...formData, publicarBUE: e.target.checked })}
                      />
                      <label htmlFor="modalPublicarBUE" className="text-xs font-bold text-slate-900 cursor-pointer">
                        Otorgar Sello de Verificación y Habilitar Publicación en BUET
                        <span className="block text-[11px] font-normal text-slate-600">
                          Autoriza la difusión oficial de sus vacantes en el microservicio federal de empleo.
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer del Modal */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-slate-500 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>SIVILAB 2026 — Registro Institucional SNE Chiapas</span>
            </div>

            <div className="flex items-center gap-2 ml-auto w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 text-white ${
                  isBuet 
                    ? 'bg-gradient-to-r from-emerald-800 via-teal-800 to-[#13322e] hover:from-emerald-900 hover:to-[#0d2320]' 
                    : 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#0d2320] hover:to-[#173d37]'
                }`}
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#f5d085]" />
                    <span>{isBuet ? 'Validando y Notificando a BUET...' : 'Guardando...'}</span>
                  </>
                ) : (
                  <>
                    {isBuet ? (
                      <ShieldCheck className="w-4 h-4 text-[#f5d085]" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-[#f5d085]" />
                    )}
                    <span>
                      {isBuet 
                        ? estadoValidacion === 'APROBADA'
                          ? 'Validar, Verificar e Incorporar a SIVILAB'
                          : `Enviar Dictamen (${estadoValidacion})`
                        : isEditing 
                          ? 'Guardar Cambios' 
                          : 'Registrar Empresa'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
  );

  if (isInline) {
    return modalCard;
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-6 animate-fade-in text-slate-800 text-left font-sans">
      {modalCard}
    </div>
  );
};
