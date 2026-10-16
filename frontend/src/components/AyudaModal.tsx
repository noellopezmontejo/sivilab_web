import React, { useState } from 'react';
import { Phone, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';

interface AyudaModalProps {
  onClose: () => void;
}

export const AyudaModal: React.FC<AyudaModalProps> = ({ onClose }) => {
  const [formData, setFormData] = useState({
    asunto: 'Consejería y diagnóstico personalizado',
    nombreCompleto: '',
    correoElectronico: '',
    mensaje: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [captchaChecked, setCaptchaChecked] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaChecked) {
      toast.error('Por favor, confirme que es humano marcando la casilla de hCaptcha.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.registrarAyuda(formData);
      if (res && res.success) {
        setSuccess(true);
      } else {
        toast.error('Ocurrió un error al enviar el mensaje');
      }
    } catch (err) {
      toast.error('No se pudo enviar el mensaje. Intente más tarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 animate-fade-in">
      <div className="bg-[#f7f9f8] rounded w-full max-w-5xl overflow-hidden flex flex-col relative max-h-[95vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-6 text-slate-400 hover:text-slate-700 font-bold text-xl outline-none z-10">
          ✕
        </button>

        <div className="p-8 md:p-12 w-full">
          <h2 className="text-[28px] text-slate-800 mb-2">¿Necesitas ayuda?</h2>
          <p className="text-slate-600 mb-6 text-[15px]">Envíanos un mensaje o visítanos en alguna de nuestras oficinas</p>
          
          <ul className="list-disc pl-6 mb-8 text-[15px] text-slate-700 space-y-1">
            <li>Consejería y diagnóstico personalizado</li>
            <li>Asesoría para búsqueda de candidatos</li>
          </ul>

          {/* Fake hCaptcha */}
          <div className="flex justify-center mb-10">
            <div className="flex items-center justify-between border border-slate-300 rounded-sm bg-[#fafafa] w-[300px] p-3 shadow-sm">
              <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCaptchaChecked(!captchaChecked)}>
                <div className={`w-7 h-7 border-2 rounded-sm flex items-center justify-center transition-colors ${captchaChecked ? 'border-[#bc955c] bg-[#bc955c]' : 'border-slate-300 bg-white'}`}>
                  {captchaChecked && <ShieldCheck className="w-5 h-5 text-white" />}
                </div>
                <span className="text-sm text-slate-700">Soy humano</span>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-[9px] text-slate-500 mt-1 flex flex-col items-center">
                  <div className="w-6 h-6 mb-1 bg-cyan-600 rounded-sm grid grid-cols-2 grid-rows-2 gap-[1px] p-[2px]">
                    <div className="bg-white rounded-sm"></div><div className="bg-white rounded-sm"></div>
                    <div className="bg-white rounded-sm"></div><div className="bg-white rounded-sm"></div>
                  </div>
                  <span>hCaptcha</span>
                  <span className="text-[7px]">Privacidad - Condiciones</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 shadow-sm">
            <div className="flex flex-col md:flex-row gap-10">
              
              {/* Panel Izquierdo */}
              <div className="md:w-1/2 flex flex-col">
                <h3 className="text-[18px] text-slate-800 mb-4 border-b border-slate-200 pb-3">Asesoría personalizada</h3>
                <div className="bg-[#e2eadc] flex-grow rounded p-8 flex flex-col items-center justify-center text-center relative overflow-hidden h-[400px]">
                  
                  {/* Ilustration */}
                  <div className="relative w-48 h-48 mb-8 flex items-center justify-center">
                    {/* Background circle */}
                    <div className="absolute inset-0 bg-[#6b968a] rounded-full w-48 h-48"></div>
                    
                    {/* Hand (back part) */}
                    <div className="absolute bottom-[-20px] right-[0px] w-24 h-32 bg-[#cda98e] transform rotate-[-20deg] rounded-tl-[40px] z-0"></div>
                    
                    {/* Phone */}
                    <div className="relative w-24 h-40 bg-[#444] rounded border-4 border-[#333] flex flex-col items-center justify-center shadow-lg z-10 overflow-hidden">
                      <div className="w-full h-full bg-white relative">
                         <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-[#222] rounded-full"></div>
                         <div className="absolute inset-0 flex items-center justify-center">
                           <div className="w-12 h-12 bg-[#0d4a3b] rounded-full flex items-center justify-center">
                             <Phone className="w-6 h-6 text-white fill-current" />
                           </div>
                         </div>
                      </div>
                    </div>
                    
                    {/* Thumb wrapping phone */}
                    <div className="absolute bottom-[20px] left-[45px] w-12 h-20 bg-[#cda98e] transform -rotate-12 rounded-t-full z-20 shadow-[-2px_-2px_4px_rgba(0,0,0,0.1)] border-t border-l border-white/20"></div>
                    {/* Hand base front */}
                    <div className="absolute bottom-[-40px] right-[-10px] w-32 h-32 bg-[#cda98e] transform rotate-[-15deg] z-20"></div>
                  </div>

                  <h3 className="text-[22px] font-bold text-slate-800 mb-2 z-30">¿Tienes dudas?</h3>
                  <p className="text-slate-700 text-[15px] z-30">No te preocupes, estamos para apoyarte</p>
                </div>
              </div>

              {/* Formulario Derecho */}
              <div className="md:w-1/2 flex flex-col">
                <h3 className="text-[18px] text-slate-800 mb-4 border-b border-slate-200 pb-3">Envíanos un mensaje</h3>
                
                {success ? (
                  <div className="bg-green-50 border border-green-200 text-green-800 p-8 flex flex-col items-center text-center gap-4 flex-grow justify-center">
                    <ShieldCheck className="w-16 h-16 text-green-500" />
                    <div>
                      <p className="font-bold text-lg">¡Mensaje enviado con éxito!</p>
                      <p className="text-sm mt-2">Nos pondremos en contacto contigo lo antes posible.</p>
                    </div>
                    <button onClick={onClose} className="mt-4 bg-[#235b4e] hover:bg-[#1a473d] text-white px-8 py-2 rounded font-bold transition-colors">
                      Cerrar
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-grow">
                    <div>
                      <label className="block text-[14px] text-slate-700 mb-1">Asunto*</label>
                      <select
                        required
                        value={formData.asunto}
                        onChange={(e) => setFormData({ ...formData, asunto: e.target.value })}
                        className="w-full border border-slate-300 rounded p-2 text-sm outline-none bg-white focus:border-slate-400 focus:ring-0"
                      >
                        <option value="Consejería personalizada">Consejería personalizada</option>
                        <option value="Asesoría para empresas">Asesoría para empresas</option>
                        <option value="Soporte técnico">Soporte técnico</option>
                        <option value="Otro">Otro</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[14px] text-slate-700 mb-1">Nombre completo*</label>
                      <input
                        type="text"
                        required
                        value={formData.nombreCompleto}
                        onChange={(e) => setFormData({ ...formData, nombreCompleto: e.target.value })}
                        className="w-full border border-slate-300 rounded p-2 text-sm outline-none bg-white focus:border-slate-400 focus:ring-0"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] text-slate-700 mb-1">Correo electrónico*</label>
                      <input
                        type="email"
                        required
                        value={formData.correoElectronico}
                        onChange={(e) => setFormData({ ...formData, correoElectronico: e.target.value })}
                        className="w-full border border-slate-300 rounded p-2 text-sm outline-none bg-white focus:border-slate-400 focus:ring-0"
                      />
                    </div>
                    <div className="flex-grow flex flex-col">
                      <label className="block text-[14px] text-slate-700 mb-1">Mensaje*</label>
                      <textarea
                        required
                        value={formData.mensaje}
                        onChange={(e) => setFormData({ ...formData, mensaje: e.target.value })}
                        className="w-full flex-grow border border-slate-300 rounded p-2 text-sm outline-none bg-white focus:border-slate-400 focus:ring-0 resize-none min-h-[90px]"
                      ></textarea>
                    </div>
                    <div className="flex justify-end mt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="bg-[#115041] hover:bg-[#0a3a2f] text-white px-8 py-2 rounded text-sm transition-colors disabled:opacity-50"
                      >
                        {loading ? 'Enviando...' : 'Enviar mensaje'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
