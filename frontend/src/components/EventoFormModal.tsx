import React, { useState, useEffect } from 'react';
import { X, Save, Upload } from 'lucide-react';
import { api } from '../services/api';

interface EventoFormModalProps {
  token: string;
  evento?: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EventoFormModal({ token, evento, onClose, onSuccess }: EventoFormModalProps) {
  const [formData, setFormData] = useState({
    descripcion: '',
    fechaEvento: '',
    cveUnOperativa: '',
    imagenUrl: '',
    observaciones: '',
    vigente: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unidadesOperativas, setUnidadesOperativas] = useState<any[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    if (evento) {
      setFormData({
        descripcion: evento.descripcion || '',
        fechaEvento: evento.fechaEvento ? new Date(evento.fechaEvento).toISOString().slice(0, 16) : '',
        cveUnOperativa: evento.cveUnOperativa || '',
        imagenUrl: evento.imagenUrl || '',
        observaciones: evento.observaciones || '',
        vigente: evento.vigente !== undefined ? evento.vigente : true
      });
    }

    const fetchUnidades = async () => {
      try {
        const uos = await api.getUnidadesOperativas(token);
        setUnidadesOperativas(uos || []);
      } catch (err) {
        console.error('Error fetching unidades operativas:', err);
      }
    };
    fetchUnidades();
  }, [evento, token]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      // Create local preview
      const previewUrl = URL.createObjectURL(file);
      setFormData(prev => ({ ...prev, imagenUrl: previewUrl }));
    }
  };

  const getPreviewImgUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('blob:')) return url;
    if (url.includes('localhost:5128')) {
      return url.replace('http://localhost:5128', api.assetsUrl);
    }
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${api.assetsUrl}${cleanPath}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let finalImageUrl = formData.imagenUrl;
      
      if (imageFile) {
        const uploadRes = await api.uploadEventoImagen(token, imageFile);
        finalImageUrl = uploadRes.url;
      }

      const payload = {
        ...formData,
        imagenUrl: finalImageUrl,
        cveUnOperativa: formData.cveUnOperativa ? parseInt(formData.cveUnOperativa) : null
      };

      if (evento) {
        await api.updateEvento(token, evento.cveEvento, { ...evento, ...payload });
      } else {
        await api.createEvento(token, payload);
      }
      onSuccess();
    } catch (err: any) {
      console.error('Error saving evento:', err);
      setError(err.message || 'Error al guardar el evento. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
          <h2 className="text-xl font-bold text-[#235b4e]">
            {evento ? 'Editar Evento' : 'Nuevo Evento'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-200">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
              {error}
            </div>
          )}

          <form id="eventoForm" onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Nombre / Descripción del Evento *</label>
              <input
                type="text"
                name="descripcion"
                value={formData.descripcion}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#bc955c] focus:border-[#bc955c] outline-none transition-all"
                placeholder="Ej. Feria de Empleo 2026"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Fecha y Hora del Evento *</label>
                <input
                  type="datetime-local"
                  name="fechaEvento"
                  value={formData.fechaEvento}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#bc955c] focus:border-[#bc955c] outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Unidad Operativa</label>
                <select
                  name="cveUnOperativa"
                  value={formData.cveUnOperativa}
                  onChange={handleChange as any}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#bc955c] focus:border-[#bc955c] outline-none transition-all"
                >
                  <option value="">-- Selecciona una Unidad Operativa --</option>
                  {unidadesOperativas.map((uo: any) => (
                    <option key={uo.id || uo.cveUnOperativa} value={uo.id || uo.cveUnOperativa}>
                      {uo.nombreUnidad || uo.nombre || uo.descripcion}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center bg-slate-50/50">
              <label className="block text-sm font-bold text-slate-600 mb-4 uppercase tracking-wider">Imagen del Evento</label>
              
              <div className="bg-white border border-slate-200 rounded-lg p-2 mb-6 shadow-sm flex items-center justify-center min-h-[120px] w-full max-w-[280px]">
                {formData.imagenUrl ? (
                  <img 
                    src={getPreviewImgUrl(formData.imagenUrl)} 
                    alt="Vista previa" 
                    className="max-h-32 object-contain" 
                    onError={(e) => (e.currentTarget.style.display = 'none')} 
                  />
                ) : (
                  <div className="text-slate-400 text-sm font-medium">Sin imagen seleccionada</div>
                )}
              </div>

              <label className="cursor-pointer border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold py-2 px-6 rounded-lg shadow-sm flex items-center gap-2 transition-all">
                <Upload size={18} />
                Seleccionar Imagen
                <input
                  type="file"
                  accept="image/*"
                  name="imagenFile"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Lugar y Observaciones</label>
              <textarea
                name="observaciones"
                value={formData.observaciones}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#bc955c] focus:border-[#bc955c] outline-none transition-all resize-none"
                placeholder="Lugar del evento, requisitos adicionales, etc."
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="vigente"
                name="vigente"
                checked={formData.vigente}
                onChange={handleChange as any}
                className="w-5 h-5 text-[#bc955c] border-slate-300 rounded focus:ring-[#bc955c]"
              />
              <label htmlFor="vigente" className="text-sm font-semibold text-slate-700">
                Evento Vigente (Visible para inscripciones)
              </label>
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 border border-slate-300 text-slate-600 rounded-lg font-medium hover:bg-slate-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="eventoForm"
            disabled={loading}
            className="px-6 py-2 bg-[#10b981] hover:bg-[#059669] text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <><Save size={20} /> Guardar</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
