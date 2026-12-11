import React, { useState } from 'react';
import { FolderOpen, UserCheck, Check, PhoneCall, Sparkles, X, Briefcase, DollarSign, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';

interface AperturaExpedienteModalProps {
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
  puestoActual?: string;
  onClose: () => void;
  onSuccess?: () => void;
  onExpedienteAbierto?: () => void;
  isInline?: boolean;
}

export const MOTIVOS_APERTURA = [
  'Candidato acude o se comunica solicitando nuevamente vinculación laboral activa',
  'Candidato disponible tras periodo de inactividad o término de contrato anterior',
  'Reanudación voluntaria de servicios de empleo y bolsa de trabajo',
  'Apertura por interés en vacantes o eventos disponibles',
  'Otro motivo'
];

export default function AperturaExpedienteModal({
  token,
  buscadorId,
  solicitanteId,
  buscadorNombre,
  candidatoNombre,
  buscadorCurp,
  candidatoCurp,
  buscadorTelefono,
  candidatoTelefono,
  puestoActual,
  onClose,
  onSuccess,
  onExpedienteAbierto,
  isInline = false
}: AperturaExpedienteModalProps) {
  const effectiveId = Number(buscadorId || solicitanteId || 0);
  const effectiveNombre = buscadorNombre || candidatoNombre || 'Candidato';
  const effectiveCurp = buscadorCurp || candidatoCurp || '';
  const effectiveTelefono = buscadorTelefono || candidatoTelefono || '';

  const [motivoSeleccionado, setMotivoSeleccionado] = useState(MOTIVOS_APERTURA[0]);
  const [motivoPersonalizado, setMotivoPersonalizado] = useState('');
  const [reactivarSolicitud, setReactivarSolicitud] = useState(true);
  const [puestoSol, setPuestoSol] = useState(puestoActual || '');
  const [salario, setSalario] = useState<number | undefined>(undefined);
  const [cveOrigenAtencion, setCveOrigenAtencion] = useState<number>(1); // 1 = PRESENCIAL
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveId || isNaN(effectiveId) || effectiveId <= 0) {
      toast.error('No se pudo identificar el folio del candidato para la apertura de expediente.');
      return;
    }

    const motivoFinal = motivoSeleccionado === 'Otro motivo' 
      ? motivoPersonalizado.trim() 
      : motivoSeleccionado;

    if (!motivoFinal) {
      toast.warning('Por favor especifique el motivo de apertura del expediente.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.aperturaExpediente(token, effectiveId, {
        motivo: motivoFinal,
        observaciones: observaciones.trim(),
        cveOrigenAtencion,
        reactivarSolicitud,
        puestoSol: puestoSol.trim() || undefined,
        salario: salario && salario > 0 ? salario : undefined
      });

      toast.success(res.message || 'Apertura de expediente completada con éxito. El candidato está activo.');
      if (onSuccess) {
        onSuccess();
      }
      if (onExpedienteAbierto) {
        onExpedienteAbierto();
      }
      onClose();
    } catch (err: any) {
      console.error('Error en apertura de expediente:', err);
      toast.error(err.message || 'Error al aperturar el expediente del candidato.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardContent = (
      <div 
        className={`bg-white rounded-2xl border border-slate-200 w-full overflow-hidden flex flex-col ${isInline ? 'shadow-md' : 'shadow-2xl max-w-xl max-h-[92vh]'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Institucional */}
        <div className="bg-gradient-to-r from-[#235b4e] via-[#1a473d] to-[#13322e] text-white px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <FolderOpen className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Apertura de Expediente
              </h3>
              <p className="text-xs text-emerald-200">
                Reactivación del servicio y vinculación laboral para el candidato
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
        <div className="bg-emerald-50/70 border-b border-emerald-100 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-bold text-slate-800 text-sm block leading-tight">{effectiveNombre}</span>
            <span className="text-slate-500 font-mono text-[11px]">
              Folio: #{effectiveId} {effectiveCurp ? `• CURP: ${effectiveCurp}` : ''}
            </span>
          </div>
          {effectiveTelefono && (
            <span className="text-slate-700 font-mono font-semibold bg-white border border-emerald-200 px-2.5 py-1 rounded-md text-[11px] flex items-center gap-1">
              <PhoneCall className="w-3 h-3 text-emerald-600" />
              {effectiveTelefono}
            </span>
          )}
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-800 text-left">
          {/* Motivo de reapertura */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Motivo de Apertura / Reactivación de Servicio <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-1.5">
              {MOTIVOS_APERTURA.map((m, idx) => {
                const isSelected = motivoSeleccionado === m;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setMotivoSeleccionado(m)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#235b4e] bg-emerald-50 text-[#1a473d] font-semibold ring-1 ring-[#235b4e] shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-[#235b4e] bg-[#235b4e] text-white' : 'border-slate-300'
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
                placeholder="Escriba la razón de apertura..."
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
                required
              />
            </div>
          )}

          {/* Opciones de Solicitud de Empleo */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={reactivarSolicitud}
                onChange={(e) => setReactivarSolicitud(e.target.checked)}
                className="w-4 h-4 text-[#235b4e] rounded border-slate-300 focus:ring-[#235b4e]"
              />
              <span>Reactivar Solicitud de Empleo Activa (Recomendado)</span>
            </label>
            <p className="text-[11px] text-slate-500 pl-6 leading-tight">
              Permite que el candidato sea emparejado de inmediato con vacantes compatibles y elegible para citas de vinculación.
            </p>

            {reactivarSolicitud && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" /> Puesto de Interés
                  </label>
                  <input
                    type="text"
                    value={puestoSol}
                    onChange={(e) => setPuestoSol(e.target.value)}
                    placeholder="Ej. Auxiliar Administrativo, Chofer..."
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-[#235b4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Salario Pretendido
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={salario || ''}
                    onChange={(e) => setSalario(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="Ej. 9000"
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-[#235b4e]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Origen de la Atención */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Medio / Origen del Contacto <span className="text-rose-500">*</span>
            </label>
            <select
              value={cveOrigenAtencion}
              onChange={(e) => setCveOrigenAtencion(Number(e.target.value))}
              className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
            >
              <option value={1}>PRESENCIAL (Acude a Oficina SNE)</option>
              <option value={3}>LLAMADA ENTRANTE (Se comunica por teléfono)</option>
              <option value={4}>LLAMADA SALIENTE (Call Center)</option>
              <option value={2}>VIRTUAL (Portal Web / Correo)</option>
            </select>
          </div>

          {/* Observaciones adicionales */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Observaciones Adicionales
            </label>
            <textarea
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Detalles sobre acuerdos, actualización de datos o disponibilidad..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#235b4e] resize-none leading-relaxed"
            />
          </div>

          {/* Alerta informativa */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-emerald-900">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Al confirmar, el expediente pasará a estatus <strong>ACTIVO</strong>, se guardará la evidencia en la bitácora y se habilitará el seguimiento integral del candidato.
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
              className="px-5 py-2 rounded-xl bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Aperturando...
                </>
              ) : (
                <>
                  <FolderOpen className="w-4 h-4" />
                  Completar Apertura de Expediente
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
