import React, { useState } from 'react';
import { api } from '../services/api';

interface InstitutionalLogosProps {
  compact?: boolean;
  className?: string;
  showPleca?: boolean;
}

/**
 * Cabecera oficial con los logotipos reales configurados en la plataforma
 * (Apartado: Configuración de Reportes / Logos Oficiales):
 * - ${api.assetsUrl}/uploads/logos/logo_izq.png
 * - ${api.assetsUrl}/uploads/logos/logo_der.png
 */
export const InstitutionalLogos: React.FC<InstitutionalLogosProps> = ({
  compact = false,
  className = '',
  showPleca = false
}) => {
  const [izqError, setIzqError] = useState(false);
  const [derError, setDerError] = useState(false);
  const [plecaError, setPlecaError] = useState(false);

  const logoIzqUrl = `${api.assetsUrl}/uploads/logos/logo_izq.png`;
  const logoDerUrl = `${api.assetsUrl}/uploads/logos/logo_der.png`;
  const plecaUrl = `${api.assetsUrl}/uploads/logos/pleca.png`;

  return (
    <div className={`w-full ${className}`}>
      <div
        className={`flex items-center justify-between gap-4 ${
          compact ? 'pb-2.5 border-b-2 border-[#235b4e]/25' : 'pb-4 border-b-4 border-[#235b4e]'
        }`}
      >
        {/* Logo Oficial Izquierdo (Reporte Logos) */}
        <div className="flex items-center justify-start shrink-0">
          {!izqError ? (
            <img
              src={logoIzqUrl}
              alt="Logo Oficial Izquierdo SNE Chiapas"
              onError={() => setIzqError(true)}
              className={`object-contain ${compact ? 'h-10 max-w-[140px]' : 'h-16 max-w-[200px]'}`}
            />
          ) : (
            <div className="text-left">
              <span className="font-serif font-black text-[#691c32] text-lg block leading-none">
                Trabajo
              </span>
              <span className="text-[8px] font-bold uppercase text-slate-600">
                STPS · SNE
              </span>
            </div>
          )}
        </div>

        {/* Texto Institucional Central */}
        <div className="text-center px-2 flex-1 min-w-0">
          <span
            className={`font-black uppercase tracking-widest text-[#bc955c] block leading-tight ${
              compact ? 'text-[9px]' : 'text-[11px]'
            }`}
          >
            Gobierno del Estado de Chiapas
          </span>
          <span
            className={`font-black uppercase tracking-tight text-[#235b4e] block leading-tight mt-0.5 ${
              compact ? 'text-xs sm:text-sm' : 'text-lg sm:text-xl'
            }`}
          >
            Servicio Nacional de Empleo Chiapas
          </span>
          <span
            className={`font-bold uppercase text-slate-500 block leading-tight mt-0.5 ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
          >
            Bolsa Digital de Trabajo Oficial · SIVILAB
          </span>
        </div>

        {/* Logo Oficial Derecho (Reporte Logos) */}
        <div className="flex items-center justify-end shrink-0">
          {!derError ? (
            <img
              src={logoDerUrl}
              alt="Logo Oficial Derecho Gobierno de Chiapas"
              onError={() => setDerError(true)}
              className={`object-contain ${compact ? 'h-10 max-w-[140px]' : 'h-16 max-w-[200px]'}`}
            />
          ) : (
            <div className="text-right">
              <span className="font-black uppercase text-[#235b4e] text-[10px] block leading-tight">
                Gobierno de Chiapas
              </span>
              <span className="text-[8px] font-bold text-slate-500">
                Secretaría de Economía y del Trabajo
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Pleca institucional oficial (si se solicita) */}
      {showPleca && !plecaError && (
        <div className="mt-2 w-full">
          <img
            src={plecaUrl}
            alt="Pleca Institucional"
            onError={() => setPlecaError(true)}
            className="w-full h-auto max-h-10 object-contain mx-auto"
          />
        </div>
      )}
    </div>
  );
};
