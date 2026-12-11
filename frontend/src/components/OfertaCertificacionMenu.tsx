import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Building2, Check, ChevronDown, Lock, RotateCcw, ShieldCheck, Users } from 'lucide-react';

export type EmpresaCertificacionTipo = 'BUET' | 'BOLSA_INTERNA' | null;

export interface OfertaCertificacionMenuProps {
  vacante: any;
  isOpen: boolean;
  isWorking?: boolean;
  onToggle: () => void;
  onSelectStatus: (newStatus: number) => void;
  compact?: boolean;
  align?: 'left' | 'right';
  empresaCertificacion?: EmpresaCertificacionTipo;
}

export function OfertaCertificacionMenu({
  vacante,
  isOpen,
  isWorking = false,
  onToggle,
  onSelectStatus,
  compact = false,
  align = 'right',
  empresaCertificacion,
}: OfertaCertificacionMenuProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const estatus = Number(vacante?.estatus ?? 1);
  const hasCertificacion = estatus === 8 || estatus === 7 || estatus === 9;

  const resolvedEmpresaCert: EmpresaCertificacionTipo =
    empresaCertificacion !== undefined
      ? empresaCertificacion
      : vacante?.empresaCertificacionTipo === 'BOLSA_INTERNA'
        ? 'BOLSA_INTERNA'
        : vacante?.empresaVerificada || vacante?.empresaCertificacionTipo === 'BUET'
          ? 'BUET'
          : null;

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const menuWidth = 304;
      const estimatedMenuHeight = hasCertificacion ? 340 : 280;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;

      let left = align === 'left' ? rect.left : rect.right - menuWidth;
      if (left < 12) left = 12;
      if (left + menuWidth > window.innerWidth - 12) {
        left = window.innerWidth - menuWidth - 12;
      }

      const top = openUp ? rect.top - 8 : rect.bottom + 8;
      setCoords({ top, left, openUp });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, align, hasCertificacion]);

  const triggerConfig =
    estatus === 8
      ? {
          label: compact ? 'BUET (8)' : 'Certificación: BUET',
          className:
            'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border border-amber-400/50 shadow-sm',
          icon: <Award className="w-3.5 h-3.5 text-amber-100 fill-amber-100 shrink-0" />,
        }
      : estatus === 7
        ? {
            label: compact ? 'Colocación (7)' : 'Certificación: Solo Colocación',
            className:
              'bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-500/50 shadow-sm',
            icon: <Users className="w-3.5 h-3.5 text-indigo-100 shrink-0" />,
          }
        : estatus === 9
          ? {
              label: compact ? 'Bolsa Interna (9)' : 'Certificación: Bolsa Interna',
              className:
                'bg-[#13322e] hover:bg-[#1a433d] text-[#e8cf9b] border border-[#bc955c]/50 shadow-sm',
              icon: <Building2 className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />,
            }
          : {
              label: compact ? 'Certificación' : 'Certificación',
              className:
                'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500/40 shadow-xs',
              icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-100 shrink-0" />,
            };

  const canBuet = resolvedEmpresaCert === 'BUET';
  const canSoloColocacion = resolvedEmpresaCert === 'BUET' || resolvedEmpresaCert === 'BOLSA_INTERNA';

  const subItems = [
    {
      status: 8,
      title: 'BUET',
      badge: 'Estatus 8',
      desc: canBuet
        ? 'Sello Oficial y difusión federal en BUET'
        : 'Requiere empresa certificada en BUET',
      allowed: canBuet,
      icon: <Award className="w-4 h-4 text-amber-600" />,
      iconBg: 'bg-amber-50 border-amber-200',
      activeBg: 'bg-amber-50/80 border-amber-300',
      badgeCls: 'bg-amber-100 text-amber-900',
    },
    {
      status: 7,
      title: 'Solo Colocación',
      badge: 'Estatus 7',
      desc: canSoloColocacion
        ? 'Vinculación exclusiva por consejero SNE'
        : 'Requiere empresa certificada (BUET o Bolsa Interna)',
      allowed: canSoloColocacion,
      icon: <Users className="w-4 h-4 text-indigo-600" />,
      iconBg: 'bg-indigo-50 border-indigo-200',
      activeBg: 'bg-indigo-50/80 border-indigo-300',
      badgeCls: 'bg-indigo-100 text-indigo-800',
    },
  ];

  const menuContent = isOpen ? (
    <div
      data-cert-menu="true"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        transform: coords.openUp ? 'translateY(-100%)' : undefined,
      }}
      className="w-[304px] rounded-2xl bg-white shadow-2xl border border-slate-200/90 py-2 z-[9999] animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="px-3.5 py-1.5 border-b border-slate-100 flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          Certificación de Oferta
        </span>
        <span className="text-[10px] font-mono font-semibold text-slate-400">
          #{vacante.id || vacante.cveVacante}
        </span>
      </div>

      {!resolvedEmpresaCert && (
        <div className="mx-2 mt-2 px-2.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900 font-semibold leading-snug">
          La empresa debe certificarse primero (<strong>BUET</strong> o <strong>Bolsa Interna</strong>) para habilitar la certificación de sus ofertas.
        </div>
      )}

      <div className="p-1.5 space-y-1">
        {subItems.map((sub) => {
          const isActive = estatus === sub.status;
          const isDisabled = isWorking || !sub.allowed;
          return (
            <button
              key={sub.status}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectStatus(sub.status)}
              className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all flex items-start gap-2.5 ${
                !sub.allowed
                  ? 'opacity-50 cursor-not-allowed bg-slate-50/70 border-slate-100'
                  : isActive
                    ? `${sub.activeBg} cursor-pointer`
                    : 'border-transparent hover:bg-slate-50 hover:border-slate-200/70 cursor-pointer'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${sub.iconBg}`}>
                {sub.allowed ? sub.icon : <Lock className="w-3.5 h-3.5 text-slate-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold text-slate-900">{sub.title}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${sub.badgeCls}`}>
                    {sub.badge}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                  {sub.desc}
                </p>
              </div>
              {isActive && <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />}
            </button>
          );
        })}
      </div>

      {hasCertificacion && (
        <div className="mt-1 pt-1.5 px-1.5 border-t border-slate-100">
          <button
            type="button"
            disabled={isWorking}
            onClick={() => onSelectStatus(1)}
            className="w-full text-left px-2.5 py-2 rounded-xl border border-transparent hover:bg-rose-50 hover:border-rose-200 transition-all cursor-pointer flex items-center gap-2.5 text-rose-700"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4 text-rose-600" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-extrabold block">Revocar Certificación</span>
              <span className="text-[10px] text-rose-600/80 font-medium block leading-tight">
                Regresar a Estatus 1 (Vigente)
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="relative inline-block text-left" data-cert-menu="true">
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        disabled={isWorking}
        className={`${compact ? 'px-2.5 py-1 rounded-lg text-[10px]' : 'px-3 py-1.5 rounded-lg text-[10px]'} font-black uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60 ${triggerConfig.className}`}
        title="Seleccionar tipo de certificación o revocar"
      >
        {triggerConfig.icon}
        <span>{triggerConfig.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {menuContent && typeof document !== 'undefined' ? createPortal(menuContent, document.body) : null}
    </div>
  );
}

export interface EmpresaCertificacionMenuProps {
  empresa: any;
  isOpen: boolean;
  isWorking?: boolean;
  onToggle: () => void;
  onSelectTipo: (tipo: 'BUET' | 'BOLSA_INTERNA' | 'REVOCAR') => void;
  compact?: boolean;
}

export function EmpresaCertificacionMenu({
  empresa,
  isOpen,
  isWorking = false,
  onToggle,
  onSelectTipo,
  compact = false,
}: EmpresaCertificacionMenuProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const certTipo: EmpresaCertificacionTipo = empresa?.publicarBUE
    ? 'BUET'
    : empresa?.certificacionTipo === 'BOLSA_INTERNA'
      ? 'BOLSA_INTERNA'
      : null;

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const menuWidth = 288;
      const estimatedMenuHeight = certTipo ? 270 : 210;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;

      let left = rect.right - menuWidth;
      if (left < 12) left = 12;
      if (left + menuWidth > window.innerWidth - 12) {
        left = window.innerWidth - menuWidth - 12;
      }

      const top = openUp ? rect.top - 8 : rect.bottom + 8;
      setCoords({ top, left, openUp });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, certTipo]);

  const triggerConfig =
    certTipo === 'BUET'
      ? {
          label: compact ? 'BUET' : 'Certificación: BUET',
          className:
            'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border border-amber-400/50 shadow-xs',
          icon: <Award className="w-3.5 h-3.5 text-amber-100 fill-amber-100 shrink-0" />,
        }
      : certTipo === 'BOLSA_INTERNA'
        ? {
            label: compact ? 'Bolsa Interna' : 'Certificación: Bolsa Interna',
            className:
              'bg-[#13322e] hover:bg-[#1a433d] text-[#e8cf9b] border border-[#bc955c]/50 shadow-xs',
            icon: <Building2 className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />,
          }
        : {
            label: compact ? 'Certificar' : 'Certificación Empresa',
            className:
              'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500/40 shadow-xs',
            icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-100 shrink-0" />,
          };

  const menuContent = isOpen ? (
    <div
      data-cert-menu="true"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        transform: coords.openUp ? 'translateY(-100%)' : undefined,
      }}
      className="w-72 rounded-2xl bg-white shadow-2xl border border-slate-200/90 py-2 z-[9999] animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="px-3.5 py-1.5 border-b border-slate-100 flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          Certificación de Empresa
        </span>
        <span className="text-[10px] font-mono font-semibold text-slate-400">
          #{empresa.id || empresa.cveEmpresa}
        </span>
      </div>

      <div className="p-1.5 space-y-1">
        <button
          type="button"
          disabled={isWorking}
          onClick={() => onSelectTipo('BUET')}
          className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
            certTipo === 'BUET'
              ? 'bg-amber-50/80 border-amber-300'
              : 'border-transparent hover:bg-slate-50 hover:border-slate-200/70'
          }`}
        >
          <div className="w-8 h-8 rounded-lg border bg-amber-50 border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-extrabold text-slate-900 block">BUET</span>
            <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
              Envía al Buzón BUET; permite ofertas BUET o Solo Colocación
            </p>
          </div>
          {certTipo === 'BUET' && <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />}
        </button>

        <button
          type="button"
          disabled={isWorking}
          onClick={() => onSelectTipo('BOLSA_INTERNA')}
          className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
            certTipo === 'BOLSA_INTERNA'
              ? 'bg-emerald-50/80 border-emerald-300'
              : 'border-transparent hover:bg-slate-50 hover:border-slate-200/70'
          }`}
        >
          <div className="w-8 h-8 rounded-lg border bg-emerald-50 border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
            <Building2 className="w-4 h-4 text-[#235b4e]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-extrabold text-slate-900 block">Bolsa Interna</span>
            <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
              Uso interno SIVILAB; sus ofertas solo pueden ser Solo Colocación
            </p>
          </div>
          {certTipo === 'BOLSA_INTERNA' && <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />}
        </button>
      </div>

      {certTipo && (
        <div className="mt-1 pt-1.5 px-1.5 border-t border-slate-100">
          <button
            type="button"
            disabled={isWorking}
            onClick={() => onSelectTipo('REVOCAR')}
            className="w-full text-left px-2.5 py-2 rounded-xl border border-transparent hover:bg-rose-50 hover:border-rose-200 transition-all cursor-pointer flex items-center gap-2.5 text-rose-700"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4 text-rose-600" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-extrabold block">Revocar Certificación</span>
              <span className="text-[10px] text-rose-600/80 font-medium block leading-tight">
                Quitar certificación de la empresa
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="relative inline-block text-left" data-cert-menu="true">
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        disabled={isWorking}
        className={`${compact ? 'px-2.5 py-1.5 rounded-lg text-[10px]' : 'px-3 py-1.5 rounded-xl text-xs'} font-black uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60 ${triggerConfig.className}`}
        title="Seleccionar certificación de empresa (BUET o Bolsa Interna) o revocar"
      >
        {triggerConfig.icon}
        <span>{triggerConfig.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {menuContent && typeof document !== 'undefined' ? createPortal(menuContent, document.body) : null}
    </div>
  );
}
