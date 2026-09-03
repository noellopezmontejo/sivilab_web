import React, { useState, useEffect } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../services/api';
import { Info, CheckCircle2 } from 'lucide-react';

interface InclusiveJobTitleInputProps {
  value: string;
  onChange: (value: string) => void;
  token: string;
  placeholder?: string;
  className?: string;
  idOcupacion?: number; // Added to trigger dictionary lookup
  onActividadesSuggestion?: (actividades: string) => void; // Optional callback for activities
  isReadOnly?: boolean;
}

export const InclusiveJobTitleInput: React.FC<InclusiveJobTitleInputProps> = ({ value, onChange, token, placeholder, className, idOcupacion, onActividadesSuggestion, isReadOnly }) => {
  const [suggestionInclusivo, setSuggestionInclusivo] = useState<string | null>(null);
  const [suggestionNeutro, setSuggestionNeutro] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(false);
  
  const debouncedValue = useDebounce(value, 400);

  useEffect(() => {
    // Reset if occupation changes
    setDismissed(false);
  }, [idOcupacion]);

  useEffect(() => {
    if (dismissed || isReadOnly) {
      setSuggestionInclusivo(null);
      setSuggestionNeutro(null);
      return;
    }

    const checkInclusivity = async () => {
      try {
        if (idOcupacion) {
          // Usar el diccionario de la base de datos (con lazy loading/generación si es nuevo)
          const response = await api.getOcupacionDiccionario(token, idOcupacion, debouncedValue);
          
          let hasSugs = false;
          if (response && response.puestosInclusivos && response.puestosInclusivos.toLowerCase() !== debouncedValue.toLowerCase()) {
            setSuggestionInclusivo(response.puestosInclusivos);
            hasSugs = true;
          } else {
            setSuggestionInclusivo(null);
          }

          if (response && response.denominacionesNeutras && response.denominacionesNeutras.toLowerCase() !== debouncedValue.toLowerCase()) {
            setSuggestionNeutro(response.denominacionesNeutras);
            hasSugs = true;
          } else {
            setSuggestionNeutro(null);
          }

          if (hasSugs && response.descripcionActividades && onActividadesSuggestion) {
            onActividadesSuggestion(response.descripcionActividades);
          }

          if (!hasSugs && debouncedValue.length >= 3) {
             // Fallback al endpoint original si no hay nada en el diccionario
             fallbackNLP();
          }
        } else if (debouncedValue && debouncedValue.length >= 3) {
           fallbackNLP();
        } else {
          setSuggestionInclusivo(null);
          setSuggestionNeutro(null);
        }
      } catch (err) {
        console.error("Error fetching inclusive suggestion:", err);
        // Fallback
        if (debouncedValue && debouncedValue.length >= 3) fallbackNLP();
      }
    };

    const fallbackNLP = async () => {
      try {
        const response = await api.getInclusividadSugerencia(token, debouncedValue);
        if (response && response.sugerencia && response.sugerencia.toLowerCase() !== debouncedValue.toLowerCase()) {
          setSuggestionNeutro(response.sugerencia);
          setSuggestionInclusivo(null);
        } else {
          setSuggestionInclusivo(null);
          setSuggestionNeutro(null);
        }
      } catch(e) {
        setSuggestionInclusivo(null);
        setSuggestionNeutro(null);
      }
    };

    checkInclusivity();
  }, [debouncedValue, token, dismissed, idOcupacion]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  const handleApplySuggestion = (sug: string) => {
    onChange(sug);
    setSuggestionInclusivo(null);
    setSuggestionNeutro(null);
    setDismissed(true);
  };

  const handleDismiss = () => {
    setSuggestionInclusivo(null);
    setSuggestionNeutro(null);
    setDismissed(true);
  };

  return (
    <div className="relative w-full">
      <input
        type="text"
        placeholder={placeholder}
        className={className}
        value={value}
        onChange={handleInputChange}
      />
      
      {!isReadOnly && (suggestionInclusivo || suggestionNeutro) && !dismissed && (
        <div className="absolute z-10 w-full mt-1 bg-amber-50 border border-amber-200 shadow-md rounded-md p-3 flex flex-col gap-2">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-amber-900 font-medium">Sugerencias del Diccionario de Ocupaciones</p>
              <p className="text-[11px] text-amber-700 leading-tight mb-2">
                Mejora la redacción de tu oferta utilizando un lenguaje inclusivo:
              </p>
              <div className="flex flex-col gap-1.5 mt-1">
                {suggestionNeutro && (
                  <button
                    type="button"
                    onClick={() => handleApplySuggestion(suggestionNeutro)}
                    className="text-left px-2 py-1.5 text-[11px] bg-white border border-amber-300 text-amber-800 rounded hover:bg-amber-100 flex items-center justify-between transition-colors"
                  >
                    <span>Denominación neutra: <span className="font-bold">"{suggestionNeutro}"</span></span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                  </button>
                )}
                {suggestionInclusivo && (
                  <button
                    type="button"
                    onClick={() => handleApplySuggestion(suggestionInclusivo)}
                    className="text-left px-2 py-1.5 text-[11px] bg-white border border-amber-300 text-amber-800 rounded hover:bg-amber-100 flex items-center justify-between transition-colors"
                  >
                    <span>Puesto inclusivo: <span className="font-bold">"{suggestionInclusivo}"</span></span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                  </button>
                )}
              </div>
            </div>
            <button 
              type="button" 
              onClick={handleDismiss}
              className="text-amber-500 hover:text-amber-700 focus:outline-none flex-shrink-0"
              title="Ignorar sugerencia"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
