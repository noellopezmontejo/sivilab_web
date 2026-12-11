import React, { useEffect } from 'react';
import { X, Shield } from 'lucide-react';

export interface InstitutionalModalProps {
  isOpen?: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  tag?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full';
  maxHeight?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  isInline?: boolean;
  closeOnBackdropClick?: boolean;
}

const maxWidthMap: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
  '6xl': 'max-w-6xl',
  '7xl': 'max-w-7xl',
  full: 'max-w-[96vw]'
};

export const InstitutionalModal: React.FC<InstitutionalModalProps> = ({
  isOpen = true,
  onClose,
  title,
  subtitle,
  icon,
  tag = 'ESTADO DE CHIAPAS • SIVILAB BOLSA DIGITAL DE EMPLEO',
  headerExtra,
  footer,
  maxWidth = '4xl',
  maxHeight = 'max-h-[92vh]',
  children,
  className = '',
  bodyClassName = '',
  isInline = false,
  closeOnBackdropClick = false
}) => {
  // Manejo de tecla Escape
  useEffect(() => {
    if (isInline || !isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInline, isOpen, onClose]);

  if (!isOpen && !isInline) return null;

  const resolvedMaxWidth = isInline ? 'max-w-full' : (maxWidthMap[maxWidth] || 'max-w-4xl');

  const modalContent = (
    <div
      className={`modal-shell-chiapas flex flex-col w-full ${resolvedMaxWidth} ${isInline ? '' : maxHeight} ${isInline ? 'shadow-md' : 'shadow-2xl'} overflow-hidden text-left font-sans animate-in fade-in zoom-in-95 duration-200 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Pleca Dorada Institucional Superior */}
      <div className="modal-pleca-gold" />

      {/* 2. Encabezado Ejecutivo Institucional */}
      <div className="modal-header-chiapas px-4 py-3.5 sm:px-6 sm:py-4.5 flex items-start sm:items-center justify-between gap-3 sm:gap-4 shrink-0 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          {/* Insignia / Contenedor de Icono con Relieve Satinado */}
          <div className="modal-icon-badge w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-inner">
            {icon || <Shield className="w-5 h-5 text-[#f5d085]" />}
          </div>

          <div className="min-w-0 flex-1">
            {/* Cintillo Superior */}
            {tag && (
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[9px] font-black tracking-[0.22em] text-[#bc955c] uppercase leading-none drop-shadow-xs">
                  {tag}
                </span>
              </div>
            )}

            {/* Título y Badges */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
              <h2 className="text-sm sm:text-lg md:text-xl font-black tracking-tight text-white m-0 break-words">
                {title}
              </h2>
              {headerExtra}
            </div>

            {/* Subtítulo */}
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-emerald-100/85 font-medium mt-0.5 m-0 break-words">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Botón de Cierre Elegante */}
        <button
          type="button"
          onClick={onClose}
          className="modal-btn-close-chiapas w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer shadow-xs ml-2"
          title="Cerrar ventana"
          aria-label="Cerrar ventana"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* 3. Cuerpo del Modal */}
      <div className={`flex-1 overflow-y-auto form-scroll-container bg-[#f8faf9] text-slate-800 ${bodyClassName}`}>
        {children}
      </div>

      {/* 4. Pie de Modal Ejecutivo (Opcional) */}
      {footer && (
        <div className="bg-white/95 backdrop-blur-xs border-t border-slate-200/90 px-4 sm:px-6 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-inner">
          {footer}
        </div>
      )}
    </div>
  );

  if (isInline) {
    return modalContent;
  }

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-5 md:p-6 modal-backdrop-chiapas overflow-y-auto"
      onClick={closeOnBackdropClick ? onClose : undefined}
    >
      {modalContent}
    </div>
  );
};

export default InstitutionalModal;
