import React from 'react';
import { CheckCircle } from 'lucide-react';

interface ModalPostulacionExitosaProps {
  mensaje: string;
  onClose: () => void;
}

export const ModalPostulacionExitosa: React.FC<ModalPostulacionExitosaProps> = ({ mensaje, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-fade-in text-slate-800 text-center">
      <div className="bg-white rounded-2xl border border-emerald-100 w-full max-w-sm p-8 shadow-2xl relative overflow-hidden transform transition-all scale-100 animate-[scaleIn_0.3s_ease-out]">
        
        {/* Decorative Background Bubble */}
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-emerald-50 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-teal-50 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse delay-700"></div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-6 bg-emerald-100 p-4 rounded-full shadow-inner">
            <CheckCircle className="w-16 h-16 text-emerald-600 animate-[bounce_1s_ease-in-out_infinite]" />
          </div>
          
          <h2 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">¡Postulación Exitosa!</h2>
          
          <p className="text-sm font-medium text-slate-600 mb-8 leading-relaxed">
            {mensaje || '¡Te has postulado con éxito a esta vacante! Nuestro equipo revisará tu perfil en breve.'}
          </p>
          
          <button 
            onClick={onClose}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white font-bold text-sm uppercase tracking-wider px-6 py-3.5 rounded-xl transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 cursor-pointer"
          >
            Aceptar y Continuar
          </button>
        </div>
      </div>
    </div>
  );
};
