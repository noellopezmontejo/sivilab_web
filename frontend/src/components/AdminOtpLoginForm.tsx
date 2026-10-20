import React, { useState } from 'react';
import { api } from '../services/api';
import { Mail, ArrowRight, CheckCircle2, AlertCircle, RefreshCw, Clock } from 'lucide-react';

interface AdminOtpLoginFormProps {
  onSuccess: (data: { accessToken: string; user: any }) => void;
  onCancel: () => void;
}

export const AdminOtpLoginForm: React.FC<AdminOtpLoginFormProps> = ({ onSuccess, onCancel }) => {
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduleMessage, setScheduleMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [codeDemo, setCodeDemo] = useState<string | null>(null);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Por favor ingrese su Correo Electrónico institucional.');
      return;
    }
    setLoading(true);
    setError(null);
    setScheduleMessage(null);
    setInfoMessage(null);
    try {
      const res = await api.requestAdminCode(email.trim());
      setStep('verify');
      setInfoMessage(`Se ha enviado un código de seguridad a ${email.trim()}.`);
      if (res.codeDemo) {
        setCodeDemo(res.codeDemo);
      }
    } catch (err: any) {
      setError(err.message || 'No se encontró un usuario con ese correo o está inactivo.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || code.trim().length < 6) {
      setError('Ingrese el código de 6 dígitos completo.');
      return;
    }
    setLoading(true);
    setError(null);
    setScheduleMessage(null);
    try {
      const res = await api.verifyAdminCode(email.trim(), code.trim());
      if (res && (res.success === false || res.isScheduleRestriction)) {
        setScheduleMessage(res.message || 'Se encuentra fuera del horario permitido para su rol (08:00 a 16:00 horas).');
        return;
      }
      onSuccess(res);
    } catch (err: any) {
      if (err.isScheduleRestriction || (err.message && err.message.toLowerCase().includes('horario'))) {
        setScheduleMessage(err.message || 'Se encuentra fuera del horario permitido para su rol (08:00 a 16:00 horas).');
      } else {
        setError(err.message || 'Código de verificación incorrecto.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-xs font-semibold">
      {scheduleMessage && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3.5 rounded-lg text-xs flex items-start gap-2.5 shadow-sm">
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-amber-950 uppercase tracking-wide text-[11px] mb-0.5">Acceso fuera de horario</p>
            <p className="leading-relaxed font-normal">{scheduleMessage}</p>
          </div>
        </div>
      )}

      {error && !scheduleMessage && (
        <div className="bg-rose-50 text-rose-700 p-3 rounded border border-rose-200 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {infoMessage && (
        <div className="bg-emerald-50 text-emerald-800 p-3 rounded border border-emerald-200 text-xs font-medium flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{infoMessage}</span>
          </div>
          {codeDemo && (
            <div className="mt-1 p-2 bg-white rounded border border-emerald-300 text-center font-mono font-bold text-sm text-[#235b4e]">
              Código Demo Generado: <span className="underline">{codeDemo}</span>
            </div>
          )}
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div className="bg-slate-50 p-3 rounded border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
            Ingresa tu <strong>Correo Electrónico Oficial</strong> para acceder al panel administrativo. Te enviaremos un código de seguridad de 6 dígitos.
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-slate-700 font-bold uppercase text-[10px] flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#235b4e]" /> Correo Electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="p-2.5 border border-slate-300 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
              placeholder="ejemplo@sivilab.gob.mx"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onCancel}
              className="border border-slate-300 hover:bg-slate-50 font-bold text-xs uppercase px-4 py-2.5 rounded transition-all cursor-pointer text-slate-600 bg-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#235b4e] hover:bg-[#4d0e28] disabled:bg-[#235b4e]/50 text-white font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> <span>Verificando...</span>
                </>
              ) : (
                <>
                  <span>Enviar Código</span> <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <div className="bg-amber-50 p-3 rounded border border-amber-200 text-amber-900 text-[11px]">
            Ingresa el código de 6 dígitos que fue enviado a tu correo.
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-slate-700 font-bold uppercase text-[10px] text-center">
              Código de Verificación (6 dígitos)
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.trim());
                if (error) setError(null);
                if (scheduleMessage) setScheduleMessage(null);
              }}
              maxLength={6}
              className="p-3 border-2 border-[#235b4e] rounded focus:outline-none text-slate-800 text-center font-mono font-black text-xl tracking-widest bg-white"
              placeholder="123456"
              autoFocus
              required
            />
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => { setStep('request'); setError(null); setScheduleMessage(null); }}
              className="text-slate-500 hover:text-slate-700 font-bold text-xs cursor-pointer underline"
            >
              ← Volver e intentar de nuevo
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-700/50 text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> <span>Autenticando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> <span>Entrar al Panel</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
