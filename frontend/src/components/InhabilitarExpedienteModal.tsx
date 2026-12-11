import React, { useState } from 'react';
import { UserX, ShieldAlert, PhoneCall, AlertTriangle, X, Check, FileX } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';

interface InhabilitarExpedienteModalProps {
  token: string;
  buscadorId?: number;
  solicitanteId?: number;
  buscadorNombre?: string;
  candidatoNombre?: string;
  buscadorCurp?: string;
  candidatoCurp?: string;
  buscadorTelefono?: string;
  candidatoTelefono?: string;
  candidatoEmail?: string;
  onClose: () => void;
  onSuccess?: () => void;
  onInhabilitado?: () => void;
  isInline?: boolean;
}

export const MOTIVOS_INHABILITACION = [
  'Por el momento no le interesa seguir recibiendo el servicio de empleo',
  'Ya consiguió empleo por cuenta propia',
  'No disponible temporalmente / Cambio de residencia o viaje',
  'Imposible de contactar tras múltiples intentos de llamada',
  'Solicita expresamente la baja de su seguimiento',
  'Otro motivo'
];

export default function InhabilitarExpedienteModal({
  token,
  buscadorId,
  solicitanteId,
  buscadorNombre,
  candidatoNombre,
  buscadorCurp,
  candidatoCurp,
  buscadorTelefono,
  candidatoTelefono,
  onClose,
  onSuccess,
  onInhabilitado,
  isInline = false
}: InhabilitarExpedienteModalProps) {
  const effectiveId = Number(buscadorId || solicitanteId || 0);
  const effectiveNombre = buscadorNombre || candidatoNombre || 'Candidato';
  const effectiveCurp = buscadorCurp || candidatoCurp || '';
  const effectiveTelefono = buscadorTelefono || candidatoTelefono || '';

  const [motivoSeleccionado, setMotivoSeleccionado] = useState(MOTIVOS_INHABILITACION[0]);
  const [motivoPersonalizado, setMotivoPersonalizado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [cveOrigenAtencion, setCveOrigenAtencion] = useState<number>(4); // 4 = LLAMADA SALIENTE
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveId || isNaN(effectiveId) || effectiveId <= 0) {
      toast.error('No se pudo identificar el folio del candidato a inhabilitar.');
      return;
    }

    const motivoFinal = motivoSeleccionado === 'Otro motivo' 
      ? motivoPersonalizado.trim() 
      : motivoSeleccionado;

    if (!motivoFinal) {
      toast.warning('Por favor especifique el motivo de inhabilitación.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.inhabilitarExpediente(token, effectiveId, {
        motivo: motivoFinal,
        observaciones: observaciones.trim(),
        cveOrigenAtencion
      });

      toast.success(res.message || 'Expediente inhabilitado correctamente. Se concluyó el seguimiento.');
      if (onSuccess) {
        onSuccess();
      }
      if (onInhabilitado) {
        onInhabilitado();
      }
      onClose();
    } catch (err: any) {
      console.error('Error al inhabilitar expediente:', err);
      toast.error(err.message || 'Error al inhabilitar el expediente del candidato.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardContent = (
      <div 
        className={`bg-white rounded-2xl border border-slate-200 w-full overflow-hidden flex flex-col ${isInline ? 'shadow-md' : 'shadow-2xl max-w-xl max-h-[92vh]'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header de Alerta */}
        <div className="bg-gradient-to-r from-rose-900 via-rose-800 to-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <UserX className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Inhabilitar Expediente de Candidato
              </h3>
              <p className="text-xs text-rose-200">
                Concluir seguimiento y suspender servicio temporalmente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ficha Resumen del Candidato */}
        <div className="bg-rose-50/60 border-b border-rose-100 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-bold text-slate-800 text-sm block leading-tight">{effectiveNombre}</span>
            <span className="text-slate-500 font-mono text-[11px]">
              Folio: #{effectiveId} {effectiveCurp ? `• CURP: ${effectiveCurp}` : ''}
            </span>
          </div>
          {effectiveTelefono && (
            <span className="text-slate-700 font-mono font-semibold bg-white border border-rose-200 px-2.5 py-1 rounded-md text-[11px] flex items-center gap-1">
              <PhoneCall className="w-3 h-3 text-rose-500" />
              {effectiveTelefono}
            </span>
          )}
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-800 text-left">
          {/* Motivo de inhabilitación */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Motivo de Inhabilitación / Término de Seguimiento <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-1.5">
              {MOTIVOS_INHABILITACION.map((m, idx) => {
                const isSelected = motivoSeleccionado === m;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setMotivoSeleccionado(m)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'border-rose-700 bg-rose-50/80 text-rose-900 font-semibold ring-1 ring-rose-600 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-rose-700 bg-rose-700 text-white' : 'border-slate-300'
                    }`}>
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </div>
                    <span>{m}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {motivoSeleccionado === 'Otro motivo' && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Especifique el motivo <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={motivoPersonalizado}
                onChange={(e) => setMotivoPersonalizado(e.target.value)}
                placeholder="Escriba la razón de la inhabilitación..."
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-600"
                required
              />
            </div>
          )}

          {/* Origen de la Atención */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Medio / Origen del Contacto <span className="text-rose-500">*</span>
            </label>
            <select
              value={cveOrigenAtencion}
              onChange={(e) => setCveOrigenAtencion(Number(e.target.value))}
              className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-600"
            >
              <option value={4}>LLAMADA SALIENTE (Call Center / Consejería)</option>
              <option value={3}>LLAMADA ENTRANTE</option>
              <option value={1}>PRESENCIAL (En Oficina SNE)</option>
            </select>
          </div>

          {/* Observaciones adicionales */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Observaciones Adicionales
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Detalles sobre la llamada, acuerdos o comentarios del candidato..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-600 resize-none leading-relaxed"
            />
          </div>

          {/* Advertencia institucional */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Consecuencias de inhabilitar:</strong> Se cerrará la solicitud activa de empleo, se cancelarán citas pendientes y el candidato no aparecerá en las listas de llamadas de seguimiento. Podrá ser reactivado en cualquier momento mediante una <strong>Apertura de Expediente</strong>.
            </p>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Inhabilitando...
                </>
              ) : (
                <>
                  <FileX className="w-4 h-4" />
                  Inhabilitar Expediente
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
