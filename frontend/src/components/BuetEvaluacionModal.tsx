import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  UserCheck,
  Send,
  X,
  CheckCircle2,
  XCircle,
  MapPin,
  Mail,
  Phone,
  Calendar,
  Award,
  Languages,
  Accessibility
} from 'lucide-react';

export type EstadoValidacionBuet =
  | 'APROBADA'
  | 'EN_REVISION'
  | 'INFO_REQUERIDA'
  | 'RECHAZADA'
  | 'VETADA';

interface BuetEvaluacionModalProps {
  isOpen: boolean;
  item: any | null;
  processing?: boolean;
  onClose: () => void;
  onIncorporar: (item: any, estadoValidacion: EstadoValidacionBuet, motivoRechazo?: string) => void;
  onDescartar: (item: any, motivoRechazo?: string) => void;
  onVerEnFormulario?: (item: any) => void;
}

export const BuetEvaluacionModal: React.FC<BuetEvaluacionModalProps> = ({
  isOpen,
  item,
  processing = false,
  onClose,
  onIncorporar,
  onDescartar,
  onVerEnFormulario
}) => {
  const [estadoValidacion, setEstadoValidacion] = useState<EstadoValidacionBuet>('APROBADA');
  const [motivoRechazo, setMotivoRechazo] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setEstadoValidacion('APROBADA');
      setMotivoRechazo('');
    }
  }, [isOpen, item?.id]);

  if (!isOpen || !item) return null;

  let p: any = {};
  try {
    p = item.jsonData ? JSON.parse(item.jsonData) : {};
  } catch {
    p = {};
  }

  const tipo = (item.tipoEntidad || '').toUpperCase();
  const isVacante = tipo === 'VACANTE';
  const isCandidato = tipo === 'SOLICITANTE' || tipo === 'CANDIDATO';
  const isPostulacion = tipo === 'POSTULACION';

  const headerConfig = isVacante
    ? {
        bg: 'from-amber-700 to-amber-600',
        badge: 'Módulo de Ofertas • Vacante BUET',
        title: p.puesto_nombre || p.titulo || p.puesto || item.referencia || 'Evaluación de Oferta',
        icon: <Briefcase className="w-5 h-5 text-white" />
      }
    : isPostulacion
      ? {
          bg: 'from-indigo-800 to-indigo-600',
          badge: 'Postulado a Oferta • BUET',
          title: item.referencia || `Postulación #${item.idBue || item.id}`,
          icon: <Send className="w-5 h-5 text-white" />
        }
      : {
          bg: 'from-emerald-800 to-teal-700',
          badge: 'Perfil del Candidato • BUET',
          title:
            [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(' ') ||
            p.nombreCompleto ||
            item.referencia ||
            'Perfil de Candidato',
          icon: <UserCheck className="w-5 h-5 text-white" />
        };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className={`bg-gradient-to-r ${headerConfig.bg} px-6 py-4 flex items-center justify-between text-white`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              {headerConfig.icon}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/85 block">
                {headerConfig.badge}
              </span>
              <h3 className="text-lg font-black leading-tight">{headerConfig.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-700">
          {/* Identificadores */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
            <div>
              <span className="text-slate-400 font-semibold block">ID Buzón SIVILAB</span>
              <span className="font-mono font-bold text-slate-800">#{item.id}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">ID / Folio BUET</span>
              <span className="font-mono font-bold text-slate-800">{p.folio || p.id || item.idBue || '—'}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">Recepción</span>
              <span className="font-mono text-slate-700">
                {item.fechaRecepcion ? new Date(item.fechaRecepcion).toLocaleString('es-MX') : 'Reciente'}
              </span>
            </div>
          </div>

          {/* FORMULARIO: OFERTA / VACANTE */}
          {isVacante && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Puesto Ofrecido</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">
                    {p.puesto_nombre || p.titulo || p.puesto || '—'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Empresa Origen (ID BUET)</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800">
                    {p.empresa_id || p.empresa || '—'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Salario Mensual</label>
                  <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
                    {p.salario_mensual != null ? `$${Number(p.salario_mensual).toLocaleString('es-MX')} MXN` : 'No especificado'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Plazas / Horario</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
                    {p.plaza_disponible ?? 1} plaza(s) • {p.horario_de || '09:00'} a {p.horario_a || '18:00'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Rango de Edad</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                    {p.edad_minima ?? 18} a {p.edad_maxima ?? 65} años
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Vigencia / Estado</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>{p.fecha_vigencia ? new Date(p.fecha_vigencia).toLocaleDateString('es-MX') : 'Sin vigencia'}</span>
                    <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                      {p.estado_vacante || 'ABIERTA'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Descripción de Actividades</label>
                <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 whitespace-pre-line">
                  {p.descripcion_act || p.descripcion || 'Sin descripción registrada.'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Otros Requisitos</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                    {p.otros_requisitos || 'Ninguno especificado'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Prestaciones / Inclusión</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-xs">
                    <div>Prestaciones de ley: <strong>{p.prestaciones_ley ? 'Sí' : 'No'}</strong> {p.otras_prestaciones ? `(${p.otras_prestaciones})` : ''}</div>
                    <div>Apta para discapacidad: <strong>{p.discapacitados ? `Sí (${p.tipo_discapacidad || 'General'})` : 'No'}</strong></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FORMULARIO: PERFIL DEL CANDIDATO */}
          {isCandidato && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Nombre Completo</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">
                    {[p.nombre, p.apellido_paterno || p.paterno, p.apellido_materno || p.materno].filter(Boolean).join(' ') || '—'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">CURP / RFC</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono font-bold text-slate-900">
                    {p.curp || item.referencia || '—'} {p.rfc ? ` / ${p.rfc}` : ''}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Fecha de Nacimiento / Experiencia</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                    {p.fecha_nacimiento || '—'} • <strong>{p.experiencia_años ?? p.experiencia_anios ?? 0}</strong> año(s) exp.
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Datos Personales y Socioeconómicos</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-0.5">
                    <div>
                      Sexo: <strong>{p.sexo_id === 1 ? 'Masculino' : p.sexo_id === 2 ? 'Femenino' : p.sexo_id ? `ID ${p.sexo_id}` : '—'}</strong> •{' '}
                      Estado Civil: <strong>{p.estado_civil_id === 1 ? 'Soltero(a)' : p.estado_civil_id === 2 ? 'Casado(a)' : p.estado_civil_id ? `ID ${p.estado_civil_id}` : '—'}</strong>
                    </div>
                    <div>
                      Nacionalidad: <strong>{p.nacionalidad_id === 1 ? 'Mexicana' : p.nacionalidad_id ? `ID ${p.nacionalidad_id}` : '—'}</strong> •{' '}
                      Dependencia económica: <strong>{p.dependencia_economica ?? '—'}</strong>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Contacto</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-xs">
                    <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {p.telefono || '—'}</div>
                    <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {p.email || '—'}</div>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Ubicación</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-1.5 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <span>
                      {[p.direccion_completa, p.colonia, p.codigo_postal ? `C.P. ${p.codigo_postal}` : ''].filter(Boolean).join(', ') || 'Sin domicilio'}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Escolaridad y Estatus de Estudio</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    Escolaridad ID: <strong>{p.escolaridad_id ?? '—'}</strong> • Estatus estudio ID: <strong>{p.estatus_estudio_id ?? '—'}</strong>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Registro BUET</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-0.5 font-mono">
                    <div>Alta: {p.fecha_registro ? new Date(p.fecha_registro).toLocaleString('es-MX') : '—'}</div>
                    <div>Actualización: {p.fecha_actualizacion ? new Date(p.fecha_actualizacion).toLocaleString('es-MX') : '—'}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1 mb-1">
                    <Award className="w-3.5 h-3.5" /> Habilidades Técnicas
                  </label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    {Array.isArray(p.habilidades_json) && p.habilidades_json.length > 0 ? (
                      p.habilidades_json.map((h: any, idx: number) => (
                        <div key={idx}>
                          • <strong>{h.tipo || h.area_tecnica || h.nombre || 'Habilidad'}</strong>{' '}
                          ({(h.rango_experiencia || h.nivel || 'N/A').replace(/_/g, ' ')})
                          {h.descripcion ? ` - ${h.descripcion}` : ''}
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-400">Sin habilidades registradas</span>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1 mb-1">
                    <Languages className="w-3.5 h-3.5" /> Idiomas, Movilidad y Condiciones
                  </label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    {Array.isArray(p.idiomas_json) && p.idiomas_json.length > 0 && (
                      <div>
                        {p.idiomas_json.map((i: any, idx: number) => (
                          <span key={idx} className="inline-block mr-2">• {i.idioma} ({i.nivel})</span>
                        ))}
                      </div>
                    )}
                    <div>
                      Movilidad: <strong>{p.disponibilidad_movilidad ? 'Sí' : 'No'}</strong> •{' '}
                      Radicar fuera: <strong>{p.disponibilidad_radicar ? 'Sí' : 'No'}</strong> •{' '}
                      Vehículo: <strong>{p.vehiculo_disponible ? 'Sí' : 'No'}</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      <Accessibility className="w-3.5 h-3.5 text-slate-400" />
                      Discapacidad: <strong>{p.discapacidad ? (p.tipo_discapacidad || 'Sí') : 'No'}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FORMULARIO: POSTULACIÓN A OFERTA */}
          {isPostulacion && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex items-start gap-3">
                <Send className="w-5 h-5 text-indigo-700 mt-0.5 shrink-0" />
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-900 block">
                    Indicativo: Candidato Postulado a una Oferta
                  </span>
                  <p className="text-xs text-indigo-800 mt-0.5">
                    Este evento proviene de BUET indicando que el candidato se ha postulado a una vacante registrada en el ecosistema.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">ID Vacante / Oferta (BUET)</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-900">
                    {p.vacante_id || '—'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">ID Candidato (BUET)</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-900">
                    {p.candidato_id || '—'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Estatus de Postulación</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-bold text-indigo-800">
                    {p.estatus_postulacion || 'ENVIADO'} ({p.origen_postulacion || 'BUET'})
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Fecha de Postulación</label>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs">
                    {p.fecha_postulacion ? new Date(p.fecha_postulacion).toLocaleString('es-MX') : '—'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECCIÓN DE DICTAMEN OFICIAL (SivilabValidacionResponse) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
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
                  onChange={(e) => setEstadoValidacion(e.target.value as EstadoValidacionBuet)}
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
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            {onVerEnFormulario && (isVacante || isCandidato) && (
              <button
                type="button"
                onClick={() => onVerEnFormulario(item)}
                disabled={processing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 cursor-pointer disabled:opacity-50"
                title="Abrir los datos recibidos de BUET dentro del formulario correspondiente para verificar su mapeo"
              >
                <Briefcase className="w-4 h-4" />
                <span>{isVacante ? 'Revisar en Form. de Vacante' : 'Revisar en Form. Candidato y Solicitud'}</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onDescartar(item, motivoRechazo)}
            disabled={processing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" />
            <span>Rechazar / Descartar</span>
          </button>
          <button
            type="button"
            onClick={() => onIncorporar(item, estadoValidacion, motivoRechazo)}
            disabled={processing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#13322e] hover:bg-[#0d2421] shadow-sm cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {processing
                ? 'Procesando...'
                : estadoValidacion === 'APROBADA'
                  ? 'Validar e Incorporar a SIVILAB'
                  : `Enviar Dictamen (${estadoValidacion})`}
            </span>
          </button>
          </div>
        </div>
      </div>
    </div>
  );
};
