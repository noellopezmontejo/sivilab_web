import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Mail, CheckCircle2, AlertCircle, RefreshCw, Save, X } from 'lucide-react';

interface SmtpConfigModalProps {
  token: string;
  onClose: () => void;
}

export const SmtpConfigModal: React.FC<SmtpConfigModalProps> = ({ token, onClose }) => {
  const [config, setConfig] = useState({
    host: '',
    puerto: 587,
    usuario: '',
    contrasena: '',
    enableSsl: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [modoDemo, setModoDemo] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const [resSmtp, resDemo] = await Promise.all([
          api.getSmtpConfig(token),
          api.getModoDemoConfig(token)
        ]);
        setConfig(resSmtp);
        setModoDemo(resDemo.modoDemo);
        if (resSmtp.usuario) setTestEmail(resSmtp.usuario);
      } catch (err: any) {
        setError(err.message || 'Error al cargar la configuración SMTP.');
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, [token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await Promise.all([
        api.updateSmtpConfig(token, config),
        api.setModoDemoConfig(token, modoDemo)
      ]);
      setSuccess('Configuración y Modo Demo guardados exitosamente. Puedes probar el envío abajo.');
    } catch (err: any) {
      setError(err.message || 'Error al guardar la configuración.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!testEmail.trim()) {
      setError('Escribe un correo para recibir la prueba.');
      return;
    }
    setTesting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await api.testSmtpConfig(token, testEmail.trim());
      setSuccess(res.message || 'Correo de prueba enviado correctamente.');
    } catch (err: any) {
      setError(`Fallo de conexión SMTP: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded shadow-xl w-full max-w-md flex flex-col overflow-hidden">
        
        <div className="bg-[#235b4e] px-4 py-3 flex justify-between items-center text-white">
          <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
            <Mail className="w-4 h-4" /> Configuración SMTP
          </h2>
          <button onClick={onClose} className="hover:bg-white/10 p-1 rounded transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center p-8">
              <RefreshCw className="w-6 h-6 animate-spin text-[#235b4e]" />
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4 text-xs font-semibold">
              
              {error && (
                <div className="bg-rose-50 text-rose-700 p-3 rounded border border-rose-200 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                </div>
              )}

              {success && (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded border border-emerald-200 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> {success}
                </div>
              )}

              <div className="bg-slate-50 p-3 rounded border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
                Esta configuración es utilizada para enviar los códigos de verificación (OTP) a los usuarios y buscadores.
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col gap-1 col-span-2">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">Host SMTP</label>
                  <input
                    type="text"
                    value={config.host}
                    onChange={(e) => setConfig({ ...config, host: e.target.value })}
                    className="p-2 border border-slate-300 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    placeholder="smtp.gmail.com"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1 col-span-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">Puerto</label>
                  <input
                    type="number"
                    value={config.puerto}
                    onChange={(e) => setConfig({ ...config, puerto: Number(e.target.value) })}
                    className="p-2 border border-slate-300 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    placeholder="587"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-700 font-bold uppercase text-[10px]">Correo Electrónico (Usuario)</label>
                <input
                  type="email"
                  value={config.usuario}
                  onChange={(e) => setConfig({ ...config, usuario: e.target.value })}
                  className="p-2 border border-slate-300 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                  placeholder="ejemplo@gmail.com"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-700 font-bold uppercase text-[10px]">Contraseña / App Password</label>
                <input
                  type="password"
                  value={config.contrasena}
                  onChange={(e) => setConfig({ ...config, contrasena: e.target.value })}
                  className="p-2 border border-slate-300 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2 pb-2 border-b border-slate-100">
                <input
                  type="checkbox"
                  id="enableSsl"
                  checked={config.enableSsl}
                  onChange={(e) => setConfig({ ...config, enableSsl: e.target.checked })}
                  className="w-3.5 h-3.5 text-[#235b4e] rounded focus:ring-[#235b4e]"
                />
                <label htmlFor="enableSsl" className="text-slate-700 text-xs cursor-pointer select-none">
                  Habilitar SSL / TLS
                </label>
              </div>

              <div className="flex items-start gap-2 pt-1 pb-2">
                <input
                  type="checkbox"
                  id="modoDemo"
                  checked={modoDemo}
                  onChange={(e) => setModoDemo(e.target.checked)}
                  className="w-4 h-4 text-[#235b4e] rounded focus:ring-[#235b4e] mt-0.5"
                />
                <div className="flex flex-col">
                  <label htmlFor="modoDemo" className="text-slate-800 text-xs font-bold cursor-pointer select-none">
                    Habilitar Modo Demo (Bypass Correo)
                  </label>
                  <p className="text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">
                    Al activar esto, los códigos de verificación aparecerán en color verde en la pantalla de acceso.
                    Útil mientras reparas la configuración SMTP o no tienes internet. 
                  </p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 p-3 rounded mt-2">
                <div className="flex flex-col gap-2">
                  <label className="text-blue-800 font-bold uppercase text-[10px]">Correo de Prueba</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      className="p-2 border border-blue-300 rounded focus:outline-none focus:border-blue-500 text-slate-800 flex-1 text-xs"
                      placeholder="correo@para.probar"
                    />
                    <button
                      type="button"
                      onClick={handleTest}
                      disabled={testing || saving}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold uppercase text-[10px] flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      {testing ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
                      Probar Envío
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-300 rounded text-slate-600 hover:bg-slate-50 transition-colors uppercase text-xs font-bold"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={saving || testing}
                  className="px-4 py-2 bg-[#235b4e] hover:bg-[#4d0e28] text-white rounded transition-colors uppercase text-xs font-bold flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Guardar Cambios
                </button>
              </div>

            </form>
          )}
        </div>
      </div>
    </div>
  );
};
