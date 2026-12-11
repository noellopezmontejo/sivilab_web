import React, { useState } from 'react';
import { PhoneCall, PhoneForwarded, PhoneMissed, PhoneOff, User, Clock, AlertCircle, CheckCircle2, X, FileText, Send } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';

interface RegistrarLlamadaExpedienteModalProps {
  token: string;
  solicitanteId: number;
  candidatoNombre: string;
  candidatoCurp?: string;
  candidatoTelefono?: string;
  candidatoEmail?: string;
  onClose: () => void;
  onLlamadaRegistrada?: () => void;
  isInline?: boolean;
}

export const RESULTADOS_LLAMADA = [
  { id: 1, label: 'No Contestó', icon: PhoneMissed, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 2, label: 'Buzón de Voz', icon: PhoneMissed, color: 'text-orange-600 bg-orange-50 border-orange-200' },
  { id: 3, label: 'Número Equivocado / Fuera de Servicio', icon: PhoneOff, color: 'text-rose-600 bg-rose-50 border-rose-200' },
  { id: 4, label: 'Volver a llamar (Candidato ocupado)', icon: PhoneCall, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { id: 5, label: 'No Interesado (Rechaza atención)', icon: X, color: 'text-slate-600 bg-slate-50 border-slate-200' },
  { id: 6, label: 'Contactado (Cita no concretada)', icon: PhoneCall, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
];

export const ORIGENES_ATENCION = [
  { id: 4, label: 'LLAMADA SALIENTE (Call Center)', desc: 'Llamada realizada por el consejero hacia el candidato' },
  { id: 3, label: 'LLAMADA ENTRANTE', desc: 'Llamada recibida del candidato solicitando información' },
];

export default function RegistrarLlamadaExpedienteModal({
  token,
  solicitanteId,
  candidatoNombre,
  candidatoCurp,
  candidatoTelefono,
  candidatoEmail,
  onClose,
  onLlamadaRegistrada,
  isInline = false
}: RegistrarLlamadaExpedienteModalProps) {
  const [idResultado, setIdResultado] = useState<number>(1);
  const [cveOrigenAtencion, setCveOrigenAtencion] = useState<number>(4); // Default 4 = LLAMADA SALIENTE
  const [duracionMinutos, setDuracionMinutos] = useState<number>(1);
  const [observaciones, setObservaciones] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Plantillas rápidas para agilizar la captura al operador de Call Center
  const handleSelectTemplate = (templateText: string) => {
    setObservaciones(prev => prev ? `${prev}\n${templateText}` : templateText);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!observaciones.trim()) {
      toast.warning('Por favor ingrese las observaciones de la llamada.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.registrarLlamadaExpediente(token, {
        solicitanteId,
        idResultadoInteraccion: idResultado,
        cveOrigenAtencion,
        duracionMinutos,
        observaciones: observaciones.trim()
      });

      toast.success(res.message || 'Llamada registrada como atención libre en el expediente.');
      if (onLlamadaRegistrada) {
        onLlamadaRegistrada();
      }
      onClose();
    } catch (err: any) {
      console.error('Error registrando llamada:', err);
      toast.error(err.message || 'Error al registrar la llamada en el expediente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardContent = (
      <div 
        className={`bg-white rounded-2xl border border-slate-200 w-full overflow-hidden flex flex-col ${isInline ? 'shadow-md' : 'shadow-2xl max-w-2xl max-h-[92vh]'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Institucional */}
        <div className="bg-gradient-to-r from-[#235b4e] to-[#1a473d] text-white px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <PhoneForwarded className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Registrar Llamada / Atención Libre
              </h3>
              <p className="text-xs text-white/80">
                Evidencia de contacto telefónico para el expediente del candidato
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ficha Resumen del Candidato */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold">
              <User className="w-4 h-4 text-slate-600" />
            </div>
            <div>
              <span className="font-bold text-slate-800 text-sm block leading-tight">{candidatoNombre}</span>
              {candidatoCurp && (
                <span className="text-slate-500 font-mono text-[11px]">CURP: {candidatoCurp}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {candidatoTelefono && (
              <a
                href={`tel:${candidatoTelefono}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 hover:text-blue-600 hover:border-blue-300 transition-colors shadow-xs"
                title="Llamar teléfono"
              >
                <PhoneCall className="w-3.5 h-3.5 text-blue-500" />
                <span className="font-semibold font-mono">{candidatoTelefono}</span>
              </a>
            )}
            {candidatoEmail && (
              <span className="text-slate-500 font-mono text-[11px] hidden sm:inline-block">
                {candidatoEmail}
              </span>
            )}
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-800">
          {/* Selección de Resultado de la Interacción */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Resultado del Contacto <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RESULTADOS_LLAMADA.map(res => {
                const IconComponent = res.icon;
                const isSelected = idResultado === res.id;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setIdResultado(res.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                      isSelected 
                        ? 'border-[#235b4e] bg-[#235b4e]/5 text-[#235b4e] ring-2 ring-[#235b4e]/20 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg border ${res.color}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="flex-1 leading-snug">{res.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Origen de la Atención y Duración */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Origen de la Atención <span className="text-rose-500">*</span>
              </label>
              <select
                value={cveOrigenAtencion}
                onChange={(e) => setCveOrigenAtencion(Number(e.target.value))}
                className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#235b4e] focus:border-transparent transition-all shadow-xs"
              >
                {ORIGENES_ATENCION.map(orig => (
                  <option key={orig.id} value={orig.id}>
                    {orig.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Se registrará en el catálogo de citas y expedientes como origen oficial.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center justify-between">
                <span>Duración Estimada</span>
                <span className="text-slate-400 font-normal">Minutos</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={duracionMinutos}
                  onChange={(e) => setDuracionMinutos(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full text-xs font-semibold pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#235b4e] focus:border-transparent transition-all shadow-xs"
                />
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Tiempo invertido en el intento o diálogo de la llamada.
              </p>
            </div>
          </div>

          {/* Plantillas Rápidas */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Observaciones y Evidencia <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">Plantillas rápidas:</span>
            </div>
            
            <div className="flex flex-wrap gap-1.5 mb-2">
              <button
                type="button"
                onClick={() => handleSelectTemplate('Se intentó llamada para agendar cita de vinculación laboral, no contestó el teléfono.')}
                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-md transition-colors border border-slate-200 font-medium"
              >
                + No contestó
              </button>
              <button
                type="button"
                onClick={() => handleSelectTemplate('Llamada canalizada a buzón de voz. Se dejó mensaje invitándolo a comunicarse o acudir a oficina SNE.')}
                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-md transition-colors border border-slate-200 font-medium"
              >
                + Buzón de voz
              </button>
              <button
                type="button"
                onClick={() => handleSelectTemplate('Número marcado fuera de servicio o suspendido temporalmente.')}
                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-md transition-colors border border-slate-200 font-medium"
              >
                + Fuera de servicio
              </button>
              <button
                type="button"
                onClick={() => handleSelectTemplate('Candidato contactado. Manifiesta estar ocupado en este momento y solicita se le vuelva a llamar más tarde.')}
                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-md transition-colors border border-slate-200 font-medium"
              >
                + Volver a llamar
              </button>
              <button
                type="button"
                onClick={() => handleSelectTemplate('Candidato contactado pero indica que por el momento no está buscando empleo ni disponible para cita.')}
                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-md transition-colors border border-slate-200 font-medium"
              >
                + No interesado
              </button>
            </div>

            <textarea
              rows={4}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Describa el motivo de la llamada, acuerdos o por qué no se concretó la cita..."
              className="w-full text-xs font-normal p-3 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#235b4e] focus:border-transparent transition-all shadow-xs leading-relaxed resize-none"
              required
            />
          </div>

          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-800">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Esta llamada se registrará como <strong>Atención Libre</strong> en el historial del expediente con el origen <strong>{cveOrigenAtencion === 4 ? 'LLAMADA SALIENTE' : 'LLAMADA ENTRANTE'}</strong> y estatus correspondiente para auditoría y métricas de Call Center.
            </p>
          </div>

          {/* Footer de Acciones */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Guardar en Expediente
                </>
              )}
            </button>
          </div>
        </form>
      </div>
  );

  if (isInline) {
    return cardContent;
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      {cardContent}
    </div>
  );
}
