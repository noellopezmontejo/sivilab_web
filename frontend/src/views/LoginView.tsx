import React from 'react';
import { useAppContext } from '../context/AppContext';
import { BuscadorOtpLoginForm } from '../components/BuscadorOtpLoginForm';
import { AdminOtpLoginForm } from '../components/AdminOtpLoginForm';

export default function LoginView() {
  const {
    loginForm,
    setLoginForm,
    handleLoginSubmit,
    handleBuscadorOtpSuccess,
    handleAdminOtpSuccess,
    loginError,
    loginLoading,
    setLoginError
  } = useAppContext();

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4 animate-fade-in text-slate-800 text-left w-full">
      <div className="bg-white rounded-lg border border-gob-border max-w-sm w-full p-6 space-y-4 shadow-xl">
        <div className="flex justify-between items-center border-b border-gob-border pb-3">
          <h3 className="text-lg font-bold text-[#611232]">Iniciar Sesión</h3>
        </div>

        <div className="space-y-4 text-xs font-semibold">
          <div className="flex flex-col gap-1 mb-4">
            <label className="text-slate-500 uppercase text-[10px] font-bold">Tipo de Cuenta</label>
            <select 
              value={loginForm.type}
              onChange={(e) => setLoginForm({ ...loginForm, type: e.target.value as any })}
              className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-semibold"
            >
              <option value="internal">Interno (Consejero / Administrador / Estadística)</option>
              <option value="buscador">Externo - Buscador de Empleo (Código por Correo + CURP)</option>
              <option value="empresa">Externo - Empresa Empleadora</option>
            </select>
          </div>

          {loginForm.type === 'buscador' ? (
            <BuscadorOtpLoginForm
              onSuccess={handleBuscadorOtpSuccess}
              onCancel={() => setLoginError(null)}
            />
          ) : loginForm.type === 'internal' ? (
            <AdminOtpLoginForm
              onSuccess={handleAdminOtpSuccess}
              onCancel={() => setLoginError(null)}
            />
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs font-semibold">
              {loginError && (
                <div className="bg-red-50 text-red-700 p-2.5 rounded border border-red-200 text-xs font-medium">
                  {loginError}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Usuario / Correo / CURP</label>
                <input 
                  type="text" 
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                  placeholder={loginForm.type === 'empresa' ? 'RFC o correo de empresa' : 'Ej. admin o correo'}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Contraseña</label>
                <input 
                  type="password" 
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gob-border">
                <button 
                  type="submit"
                  disabled={loginLoading}
                  className="w-full bg-[#6f1827] hover:bg-[#53111d] disabled:bg-[#6f1827]/50 text-white font-bold text-xs uppercase tracking-wider px-4 py-3 rounded transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2"
                >
                  {loginLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Ingresando...
                    </>
                  ) : 'Ingresar al Portal'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
