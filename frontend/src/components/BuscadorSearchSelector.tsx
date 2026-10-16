import React, { useState, useEffect, useRef } from 'react';
import { Search, Loader2, X, User, ArrowRight, Phone, Mail, Hash, AlertCircle, Clock, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';

interface BuscadorSearchSelectorProps {
  onSelect?: (candidate: any) => void;
  placeholder?: string;
  className?: string;
  showRecent?: boolean;
  autoFocus?: boolean;
  id?: string;
}

export const BuscadorSearchSelector: React.FC<BuscadorSearchSelectorProps> = ({
  onSelect,
  placeholder = "Buscar candidato por Nombre(s), Apellidos, CURP o Folio...",
  className = "",
  showRecent = true,
  autoFocus = false,
  id = "buscador-search-input"
}) => {
  const {
    token,
    handleSelectProxyBuscador,
    recentBuscadores,
  } = useAppContext();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<any>(null);
  const activeReqIdRef = useRef<number>(0);

  // Debounced Search Execution with Race-Condition Guard
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsLoading(false);
      setSelectedIndex(-1);
      return;
    }

    setIsLoading(true);
    const reqId = ++activeReqIdRef.current;

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const data = await api.searchBuscadores(token, trimmed);
        if (reqId === activeReqIdRef.current) {
          setResults(Array.isArray(data) ? data : []);
          setIsLoading(false);
          setIsOpen(true);
          setSelectedIndex(-1);
        }
      } catch (err) {
        if (reqId === activeReqIdRef.current) {
          console.error("Error buscando candidatos:", err);
          setResults([]);
          setIsLoading(false);
        }
      }
    }, 280);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query, token]);

  // Click outside listener to close dropdown safely without losing search term
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (candidate: any) => {
    setIsOpen(false);
    if (onSelect) {
      onSelect(candidate);
    } else {
      handleSelectProxyBuscador(candidate);
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsLoading(false);
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' && (results.length > 0 || (query.length < 2 && recentBuscadores.length > 0))) {
        setIsOpen(true);
      }
      return;
    }

    const listLength = results.length > 0 ? results.length : (query.length < 2 ? recentBuscadores.length : 0);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < listLength - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : listLength - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < listLength) {
        const chosen = results.length > 0 ? results[selectedIndex] : recentBuscadores[selectedIndex];
        if (chosen) handleSelect(chosen);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const getInitials = (item: any) => {
    const n = item.nombre ? item.nombre.trim()[0] : '';
    const p = item.paterno ? item.paterno.trim()[0] : '';
    return (n + p).toUpperCase() || 'SB';
  };

  // Helper to highlight matched query words in candidate name
  const renderHighlightedName = (name: string) => {
    if (!query.trim()) return name;
    const tokens = query.trim().split(/\s+/).filter(t => t.length > 1);
    if (tokens.length === 0) return name;

    const regex = new RegExp(`(${tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    const parts = name.split(regex);

    return (
      <span>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <mark key={i} className="bg-amber-100 text-[#235b4e] font-black rounded-xs px-0.5">
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* ── Search Input Box ── */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors group-focus-within:text-[#235b4e] text-slate-400">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#235b4e]" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </div>

        <input
          id={id}
          ref={inputRef}
          type="text"
          value={query}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onFocus={() => {
            if (query.trim().length >= 2 || recentBuscadores.length > 0) {
              setIsOpen(true);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 hover:border-slate-300 focus:border-[#235b4e] focus:ring-2 focus:ring-[#235b4e]/10 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 shadow-xs transition-all outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
            title="Limpiar búsqueda"
          >
            <div className="p-1 rounded-full hover:bg-slate-100">
              <X className="w-4 h-4" />
            </div>
          </button>
        )}
      </div>

      {/* ── Dropdown Popover ── */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in-50 slide-in-from-top-2 duration-150 backdrop-blur-sm">
          {/* Header Bar */}
          <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <div className="flex items-center gap-1.5">
              {query.trim().length >= 2 ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>
                    {isLoading
                      ? 'Buscando en padrón de buscadores...'
                      : `${results.length} candidato${results.length === 1 ? '' : 's'} encontrado${results.length === 1 ? '' : 's'}`}
                  </span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 text-[#bc955c]" />
                  <span>Historial de candidatos recientes</span>
                </>
              )}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-slate-400">
              <span className="bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono shadow-2xs">↑↓ navegar</span>
              <span className="bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono shadow-2xs">↵ seleccionar</span>
              <span className="bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono shadow-2xs">esc cerrar</span>
            </div>
          </div>

          {/* Results List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100/80 scrollbar-thin scrollbar-thumb-slate-200">
            {/* Active Query Results */}
            {query.trim().length >= 2 ? (
              results.length > 0 ? (
                results.map((candidate: any, index: number) => {
                  const isSelected = index === selectedIndex;
                  const fullName = `${candidate.nombre || ''} ${candidate.paterno || ''} ${candidate.materno || ''}`.trim() || 'Sin Nombre Registrado';
                  const initials = getInitials(candidate);
                  const folio = candidate.folio || candidate.cveSolicitante || candidate.id;

                  return (
                    <div
                      key={candidate.id || candidate.cveSolicitante || index}
                      onClick={() => handleSelect(candidate)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`px-4 py-3 cursor-pointer transition-all flex items-center gap-3.5 ${
                        isSelected
                          ? 'bg-[#235b4e]/5 border-l-4 border-l-[#235b4e]'
                          : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                      }`}
                    >
                      {/* Avatar Initials */}
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#235b4e] to-[#801c3f] text-white font-bold flex items-center justify-center text-xs tracking-wider shrink-0 shadow-sm border border-[#bc955c]/30">
                        {initials}
                      </div>

                      {/* Main Candidate Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {renderHighlightedName(fullName)}
                          </p>
                          {candidate.email && (
                            <span className="text-[10px] text-slate-400 truncate max-w-[140px] sm:max-w-[200px] flex items-center gap-1 font-normal">
                              <Mail className="w-2.5 h-2.5 shrink-0" />
                              {candidate.email}
                            </span>
                          )}
                        </div>

                        {/* Meta Tags: CURP, Folio, Telefono */}
                        <div className="mt-1 flex items-center gap-2 flex-wrap text-[10px]">
                          <span className="inline-flex items-center gap-1 font-mono font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/70">
                            <Hash className="w-2.5 h-2.5 text-amber-600" />
                            Folio: {folio}
                          </span>

                          {candidate.curp && (
                            <span className="inline-flex items-center gap-1 font-mono font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                              CURP: {candidate.curp}
                            </span>
                          )}

                          {candidate.telefono && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-slate-500 font-mono">
                              <Phone className="w-2.5 h-2.5" />
                              {candidate.telefono}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Pill */}
                      <div className="shrink-0 pl-2">
                        <button
                          type="button"
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#235b4e] text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 group-hover:bg-[#235b4e] group-hover:text-white'
                          }`}
                        >
                          <span>Gestionar</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : !isLoading ? (
                /* Empty state with helpful prompt */
                <div className="p-6 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      No se encontraron candidatos para "{query}"
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                      Intente buscando únicamente por primer nombre, apellidos, los 18 caracteres de la CURP o el folio numérico.
                    </p>
                  </div>
                </div>
              ) : (
                /* Loading skeleton */
                <div className="p-4 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0"></div>
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 bg-slate-200 rounded w-2/3"></div>
                        <div className="h-2.5 bg-slate-100 rounded w-1/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              /* Recent Candidates History */
              recentBuscadores && recentBuscadores.length > 0 ? (
                <div>
                  <div className="px-4 py-2 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Últimos candidatos atendidos
                  </div>
                  {recentBuscadores.map((candidate: any, index: number) => {
                    const isSelected = index === selectedIndex;
                    const fullName = `${candidate.nombre || ''} ${candidate.paterno || ''} ${candidate.materno || ''}`.trim() || 'Sin Nombre';
                    const initials = getInitials(candidate);
                    const folio = candidate.folio || candidate.cveSolicitante || candidate.id;

                    return (
                      <div
                        key={candidate.id || candidate.cveSolicitante || index}
                        onClick={() => handleSelect(candidate)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`px-4 py-2.5 cursor-pointer transition-all flex items-center gap-3 ${
                          isSelected ? 'bg-[#235b4e]/5 border-l-4 border-l-[#235b4e]' : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-[10px] tracking-wider shrink-0">
                          {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{fullName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            CURP: {candidate.curp || '—'} | Folio: {folio}
                          </p>
                        </div>
                        <div className="text-slate-400 hover:text-[#235b4e] transition-colors">
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 text-center text-slate-400 text-xs">
                  <Sparkles className="w-5 h-5 mx-auto mb-1 text-[#bc955c]" />
                  Escriba al menos 2 caracteres del nombre, apellidos, CURP o folio para buscar.
                </div>
              )
            )}
          </div>

          {/* Footer Guide */}
          <div className="px-4 py-2 bg-slate-50 text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-100">
            <span className="font-medium">Búsqueda inteligente: reconoce nombres compuestos y datos cruzados</span>
            <span className="font-mono text-[#235b4e] font-semibold">SIVILAB 2026</span>
          </div>
        </div>
      )}

      {/* Quick recent chips below input if showRecent is enabled and dropdown is closed */}
      {showRecent && !isOpen && recentBuscadores && recentBuscadores.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-bold text-[#235b4e] uppercase tracking-wider flex items-center gap-1 mr-1">
            <Clock className="w-3 h-3 text-[#bc955c]" />
            Recientes:
          </span>
          {recentBuscadores.slice(0, 5).map((b: any) => (
            <button
              key={b.id || b.cveSolicitante}
              type="button"
              onClick={() => handleSelect(b)}
              className="bg-white hover:bg-[#235b4e] text-slate-700 hover:text-white border border-slate-200 hover:border-[#235b4e] text-[10px] font-semibold py-0.5 px-2.5 rounded-full transition-all cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#bc955c]"></span>
              {b.nombre} {b.paterno}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
