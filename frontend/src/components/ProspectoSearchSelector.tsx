import React, { useState, useEffect, useRef } from 'react';
import { Search, User, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';

interface ProspectoSearchSelectorProps {
  onSelect: (prospecto: any) => void;
  placeholder?: string;
}

export const ProspectoSearchSelector: React.FC<ProspectoSearchSelectorProps> = ({ 
  onSelect, 
  placeholder = "Buscar prospecto por Nombre o Apellidos..." 
}) => {
  const { token } = useAppContext();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [allProspectos, setAllProspectos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Fetch all prospectos once on mount
  useEffect(() => {
    const fetchAll = async () => {
      if (!token) return;
      setLoading(true);
      try {
        // Fetch ALL prospectos (activos and inactivos) just in case
        const response = await api.getProspectos(token, undefined, false);
        if (response && response.success) {
          setAllProspectos(response.prospectos || []);
        }
      } catch (e) {
        console.error("Error fetching prospectos", e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [token]);

  // Local filtering based on query
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const searchTerm = query.toLowerCase();
    const filtered = allProspectos.filter(p => {
      const nombreCompleto = `${p.nombre || p.Nombre || ''} ${p.apellidos || p.Apellidos || ''}`.toLowerCase();
      const id = String(p.idProspecto || p.IdProspecto);
      return nombreCompleto.includes(searchTerm) || id === searchTerm;
    });

    setResults(filtered.slice(0, 10)); // Limit to 10 results
    setIsOpen(true);
  }, [query, allProspectos]);

  // Handle clicking outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (prospecto: any) => {
    setQuery(`${prospecto.nombre || prospecto.Nombre} ${prospecto.apellidos || prospecto.Apellidos}`);
    setIsOpen(false);
    onSelect(prospecto);
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <input
          type="text"
          className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-gray-100 focus:border-[#bc955c] outline-none transition-colors"
          placeholder={loading ? "Cargando catálogo..." : placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (query.trim() && results.length > 0) setIsOpen(true); }}
          disabled={loading}
        />
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
      </div>

      {isOpen && (
        <div className="absolute z-[110] w-full mt-2 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden max-h-72 overflow-y-auto">
          {results.length > 0 ? (
            <ul className="divide-y divide-gray-50">
              {results.map((prospecto) => {
                const id = prospecto.idProspecto || prospecto.IdProspecto;
                const nombreCompleto = `${prospecto.nombre || prospecto.Nombre} ${prospecto.apellidos || prospecto.Apellidos}`;
                const tel = prospecto.telefono || prospecto.Telefono || 'Sin Teléfono';
                
                return (
                  <li 
                    key={id}
                    onClick={() => handleSelect(prospecto)}
                    className="p-4 hover:bg-amber-50 cursor-pointer transition-colors group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-[#bc955c]/20 group-hover:text-[#bc955c] transition-colors">
                          <User className="w-5 h-5 text-gray-400 group-hover:text-[#bc955c]" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-800 text-sm">{nombreCompleto}</p>
                          <p className="text-xs text-gray-500 font-mono mt-0.5">
                            ID: {id} • {tel}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-gray-100 text-gray-600 rounded">
                          {prospecto.origenDescripcion || prospecto.OrigenDescripcion || 'Prospecto'}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-2">
              <AlertCircle className="w-8 h-8 text-gray-300" />
              <p className="text-sm font-semibold">No se encontraron prospectos</p>
              <p className="text-xs text-gray-400">Verifique el nombre o ID ingresado.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
