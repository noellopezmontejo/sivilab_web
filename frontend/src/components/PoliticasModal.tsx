import React, { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { api } from '../services/api';
import { sanitizeHtml } from '../utils/sanitizeHtml';

interface PoliticasModalProps {
  onClose: () => void;
}

export const PoliticasModal: React.FC<PoliticasModalProps> = ({ onClose }) => {
  const [politicasHtml, setPoliticasHtml] = useState('<div class="p-4 text-center text-slate-500">Cargando políticas...</div>');

  useEffect(() => {
    const fetchPoliticas = async () => {
      try {
        const res = await api.getPoliticas();
        if (res && res.success) {
          setPoliticasHtml(res.politicas || '<p>No hay políticas configuradas en el sistema aún.</p>');
        }
      } catch (err) {
        console.error('Error fetching politicas:', err);
        setPoliticasHtml('<p class="text-red-500">Error al cargar las políticas. Por favor, intente más tarde.</p>');
      }
    };
    
    fetchPoliticas();
  }, []);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 animate-fade-in">
      <div className="bg-[#f5f5f7] rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col relative max-h-[90vh]">
        <div className="bg-gradient-to-r from-[#235b4e] to-[#7a163e] p-6 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-[#bc955c]" />
            <h2 className="text-2xl font-black text-white">Políticas y Condiciones</h2>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white font-bold text-sm tracking-widest outline-none">
            CERRAR ✕
          </button>
        </div>
        <div className="p-8 overflow-y-auto bg-white flex-1 relative">
           <div 
             className="text-slate-700 leading-relaxed space-y-4"
             style={{
               /* Agregar estilos básicos para el HTML inyectado en caso de no tener Typography */
               fontFamily: 'inherit'
             }}
             dangerouslySetInnerHTML={{ __html: sanitizeHtml(politicasHtml) }} 
           />
        </div>
      </div>
    </div>
  );
};
