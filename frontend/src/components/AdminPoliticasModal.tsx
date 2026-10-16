import React, { useState, useEffect } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { api } from '../services/api';
import Swal from 'sweetalert2';

interface AdminPoliticasModalProps {
  onClose: () => void;
}

export const AdminPoliticasModal: React.FC<AdminPoliticasModalProps> = ({ onClose }) => {
  const [politicasHtml, setPoliticasHtml] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPoliticas();
  }, []);

  const fetchPoliticas = async () => {
    try {
      const res = await api.getPoliticas();
      if (res && res.success) {
        setPoliticasHtml(res.politicas || '');
      }
    } catch (err) {
      console.error(err);
      setError('Error al cargar las políticas.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await api.updatePoliticas(politicasHtml);
      if (res && res.success) {
        Swal.fire({
          icon: 'success',
          title: 'Políticas Guardadas',
          text: 'Las políticas y condiciones han sido actualizadas exitosamente.',
          confirmButtonColor: '#235b4e'
        });
        onClose();
      } else {
        throw new Error('Error al guardar');
      }
    } catch (err) {
      console.error(err);
      setError('Ocurrió un error al intentar guardar las políticas.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 animate-fade-in text-slate-800 text-left">
      <div className="bg-[#f5f5f7] rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col relative max-h-[90vh]">
        
        <div className="bg-gradient-to-r from-[#235b4e] to-[#7a163e] p-6 flex justify-between items-center shrink-0">
          <h2 className="text-xl font-black text-white">Editar Políticas y Condiciones</h2>
          <button onClick={onClose} className="text-white/80 hover:text-white font-bold text-sm tracking-widest outline-none">
            CERRAR ✕
          </button>
        </div>

        <div className="p-8 overflow-y-auto bg-white flex-1 flex flex-col gap-4">
          
          <p className="text-sm text-slate-500">
            Utiliza este editor para modificar las <strong>Políticas y Condiciones</strong> que se muestran a los buscadores y empleadores en el pie de página. Puedes aplicar formato, encabezados, y crear listas.
          </p>
          
          {error && (
            <div className="bg-rose-50 text-rose-600 p-3 rounded text-xs font-bold border border-rose-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-sm text-slate-400 py-10 text-center font-bold">Cargando contenido actual...</div>
          ) : (
            <div className="flex-1 min-h-[400px]">
              <ReactQuill 
                theme="snow" 
                value={politicasHtml} 
                onChange={setPoliticasHtml}
                className="h-72"
              />
            </div>
          )}
        </div>

        <div className="bg-slate-50 p-6 flex justify-end gap-3 border-t border-slate-200 shrink-0">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg text-sm font-bold text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer uppercase tracking-wider"
            disabled={saving}
          >
            Cancelar
          </button>
          <button 
            onClick={handleSave}
            disabled={saving || loading}
            className="px-6 py-2.5 rounded-lg text-sm font-bold text-white bg-[#bc955c] hover:bg-[#a37f4d] transition-colors cursor-pointer uppercase tracking-wider disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>

      </div>
    </div>
  );
};
