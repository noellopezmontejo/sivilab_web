import React from 'react';
import { Target, Users, Share2, X, Bell, Sparkles } from 'lucide-react';

export interface MatchInstantaneoPanelProps {
  total: number;
  vacante: any;
  onVerCandidatos: () => void;
  onEnviarCartera?: () => void;
  onClose: () => void;
}

export const MatchInstantaneoPanel: React.FC<MatchInstantaneoPanelProps> = ({
  total,
  vacante,
  onVerCandidatos,
  onEnviarCartera,
  onClose
}) => {
  const puesto = vacante?.puestoOfrecido || vacante?.nombrePuesto || 'Vacante registrada';
  const folio = vacante?.id || vacante?.cveVacante || vacante?.noVacante;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[90] max-w-md w-[calc(100vw-2.5rem)] bg-white rounded-2xl shadow-2xl border-2 border-[#235b4e]/25 overflow-hidden animate-fade-in font-sans text-left"
    >
      {/* Barra superior institucional SNE Chiapas */}
      <div className="bg-gradient-to-r from-[#235b4e] via-[#1b4a3f] to-[#13322b] px-4 py-3 flex items-center justify-between border-b-2 border-[#bc955c]">
        <div className="flex items-center gap-2.5">
          <span
            className="w-8 h-8 rounded-xl bg-white/15 border border-[#bc955c]/60 flex items-center justify-center text-base shadow-xs"
            aria-hidden="true"
          >
            🎯
          </span>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#f5d085] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Match Instantáneo SNE
            </p>
            <h4 className="text-xs font-extrabold text-white uppercase truncate max-w-[250px]">
              {puesto} {folio ? `• #${folio}` : ''}
            </h4>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-white/75 hover:text-white hover:bg-white/10 p-1 rounded-lg transition-colors cursor-pointer"
          title="Cerrar notificación"
          aria-label="Cerrar panel de match instantáneo"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Cuerpo del panel */}
      <div className="p-4 space-y-3.5 bg-gradient-to-b from-emerald-50/40 to-white">
        {total > 0 ? (
          <>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#235b4e] border border-emerald-200 flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <p className="text-sm text-slate-700 leading-snug">
                ¡Excelente! Encontramos{' '}
                <strong className="text-[#235b4e] font-black">
                  {total} {total === 1 ? 'candidato' : 'candidatos'}
                </strong>{' '}
                en la base del SNE Chiapas que podrían coincidir con esta vacante.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onVerCandidatos();
                }}
                className="flex-1 min-w-[170px] bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs px-3.5 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5 text-[#f5d085]" />
                <span>Ver Candidatos Compatibles</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onEnviarCartera) {
                    onEnviarCartera();
                  } else {
                    onVerCandidatos();
                  }
                }}
                className="bg-amber-50 hover:bg-amber-100 text-[#7c5c22] border border-[#bc955c] font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-[#bc955c]" />
                <span>Enviar a Cartera</span>
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#bc955c] border border-amber-200 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="space-y-2 flex-1">
              <p className="text-xs font-bold text-slate-800">
                Vacante publicada sin coincidencias inmediatas
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cuando un candidato se registre con este perfil, el sistema te notificará automáticamente.
              </p>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[11px] font-bold text-[#235b4e] hover:underline cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
