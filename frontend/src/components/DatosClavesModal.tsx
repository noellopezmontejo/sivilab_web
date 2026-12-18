import React, { useEffect, useState } from 'react';
import { KeyRound, DollarSign, Clock, Save, Loader2, Info } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api';
import { InstitutionalModal } from './common/InstitutionalModal';

interface DatosClavesModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
}

export const DatosClavesModal: React.FC<DatosClavesModalProps> = ({ isOpen, onClose, token }) => {
  const [salarioMinimoMensual, setSalarioMinimoMensual] = useState<string>('7468');
  const [horasMinimasColocacion, setHorasMinimasColocacion] = useState<string>('72');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    api
      .getDatosClaves(token)
      .then((res) => {
        if (res && typeof res.salarioMinimoMensual === 'number' && res.salarioMinimoMensual > 0) {
          setSalarioMinimoMensual(String(res.salarioMinimoMensual));
        }
        if (res && typeof res.horasMinimasColocacion === 'number' && res.horasMinimasColocacion >= 0) {
          setHorasMinimasColocacion(String(res.horasMinimasColocacion));
        }
      })
      .catch((err) => {
        console.error('Error cargando datos claves:', err);
        toast.error('No se pudieron cargar los datos claves del sistema.');
      })
      .finally(() => setLoading(false));
  }, [isOpen, token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = Number(salarioMinimoMensual);
    const numericHours = Number(horasMinimasColocacion);
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      toast.error('Ingrese un monto válido mayor a 0 para el salario mínimo mensual.');
      return;
    }
    if (!Number.isFinite(numericHours) || numericHours < 0) {
      toast.error('Ingrese una cantidad de horas válida (0 o mayor) para el tiempo mínimo de colocación.');
      return;
    }

    setSaving(true);
    try {
      await api.updateDatosClaves(token, {
        salarioMinimoMensual: numericVal,
        horasMinimasColocacion: numericHours,
      });
      toast.success(
        `Datos claves actualizados (Salario mínimo: $${numericVal.toLocaleString()} MXN | Espera colocación: ${numericHours} h).`
      );
      onClose();
    } catch (err: any) {
      console.error('Error guardando datos claves:', err);
      toast.error(err?.message || 'Error al guardar los datos claves.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <InstitutionalModal
      isOpen={isOpen}
      onClose={onClose}
      title="Datos Claves del Sistema"
      subtitle="Parámetros normativos y operativos editables"
      icon={<KeyRound className="w-5 h-5" />}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSave} className="p-6 space-y-5 font-sans">
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            Administre aquí los valores normativos de referencia del sistema. Los cambios se aplican de inmediato en las validaciones y reglas operativas sin necesidad de recompilar.
          </p>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-xs font-semibold">
            <Loader2 className="w-4 h-4 animate-spin text-[#235b4e]" />
            <span>Cargando datos claves...</span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Parámetro 1: Salario Mínimo Legal */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wide flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-[#bc955c]" />
                  <span>Salario Mínimo Legal Mensual en México (MXN)</span>
                </label>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Validación de Ofertas
                </span>
              </div>

              <div className="relative flex items-center">
                <span className="absolute left-3 text-slate-500 font-bold text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  className="w-full border border-gob-border rounded-lg pl-7 pr-16 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-[#235b4e]"
                  value={salarioMinimoMensual}
                  onChange={(e) => setSalarioMinimoMensual(e.target.value)}
                  placeholder="7468"
                />
                <span className="absolute right-3 text-xs font-bold text-slate-400">MXN</span>
              </div>

              <p className="text-[11px] text-slate-500">
                Se utiliza en el módulo de <strong>Validación / Auditoría BUET</strong> para verificar que el salario mensual de cada oferta sea igual o superior al mínimo legal vigente.
              </p>
            </div>

            {/* Parámetro 2: Horas Mínimas para Colocación */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wide flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#bc955c]" />
                  <span>Tiempo Mínimo para Colocación de Ofertas (Horas)</span>
                </label>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  Regla de Colocación
                </span>
              </div>

              <div className="relative flex items-center">
                <input
                  type="number"
                  step="1"
                  min="0"
                  required
                  className="w-full border border-gob-border rounded-lg pl-3 pr-20 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-[#235b4e]"
                  value={horasMinimasColocacion}
                  onChange={(e) => setHorasMinimasColocacion(e.target.value)}
                  placeholder="72"
                />
                <span className="absolute right-3 text-xs font-bold text-slate-400">HORAS</span>
              </div>

              <p className="text-[11px] text-slate-500">
                Tiempo mínimo que debe transcurrir desde la fecha de postulación para poder registrar la colocación de un candidato (por defecto <strong>72 horas</strong>; <code>0</code> desactiva la espera).
              </p>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold uppercase tracking-wider text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || saving}
            className="px-5 py-2 rounded-lg bg-[#235b4e] hover:bg-[#1a473d] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
          </button>
        </div>
      </form>
    </InstitutionalModal>
  );
};
