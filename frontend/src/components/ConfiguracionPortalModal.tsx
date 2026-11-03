import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

interface ConfiguracionPortalModalProps {
  token: string;
  onClose: () => void;
}

export const ConfiguracionPortalModal: React.FC<ConfiguracionPortalModalProps> = ({ token, onClose }) => {
  const [mensaje, setMensaje] = useState('');
  const [habilitarPostulacion, setHabilitarPostulacion] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${api.baseUrl}/Configuracion/mensaje-postulacion`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(async r => {
        if (!r.ok) throw new Error('Error al obtener la configuración');
        return r.json();
      })
      .then(data => {
        setMensaje(data.mensajePostulacion || '');
        if (data.habilitarPostulacion !== undefined) {
            setHabilitarPostulacion(data.habilitarPostulacion);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError('Error al cargar la configuración.');
        setLoading(false);
      });
  }, [token]);

  const handleSave = () => {
    setSaving(true);
    setError(null);
    fetch(`${api.baseUrl}/Configuracion/mensaje-postulacion`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        mensajePostulacion: mensaje,
        habilitarPostulacion: habilitarPostulacion 
      })
    })
      .then(r => {
        if (!r.ok) throw new Error('Error al guardar');
        return r.json();
      })
      .then(() => {
        setSaving(false);
        onClose();
        alert('Configuración guardada correctamente.');
      })
      .catch(() => {
        setError('Hubo un problema al guardar la configuración.');
        setSaving(false);
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left">
      <div className="bg-white rounded-lg border border-gob-border w-full max-w-lg p-6 space-y-4 shadow-xl">
        <div className="flex justify-between items-center border-b border-gob-border pb-3">
          <h3 className="text-lg font-bold text-[#235b4e]">Configuración del Portal</h3>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 text-rose-600 p-3 rounded text-xs font-bold border border-rose-200">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Mensaje Premium de Postulación (Buscadores)
            </label>
            <p className="text-[10px] text-slate-500 mb-2 leading-tight">
              Este mensaje aparecerá en un recuadro de éxito animado (modal premium) cuando un buscador se postule a una vacante.
            </p>
            {loading ? (
              <div className="text-xs text-slate-400 py-4">Cargando...</div>
            ) : (
              <textarea
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                rows={4}
                className="w-full border border-gob-border rounded p-2 text-sm focus:outline-none focus:border-[#235b4e]"
                placeholder="Ej. ¡Te has postulado con éxito a esta vacante!"
              />
            )}
          </div>
          
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-0.5">
                    Activar/Desactivar Postulación
                </label>
                <p className="text-[10px] text-slate-500 max-w-sm leading-tight">
                    Si desactivas esta opción, el botón "Postularme" no guardará la postulación, pero seguirá mostrando el mensaje configurado arriba.
                </p>
            </div>
            {loading ? (
                <div className="text-xs text-slate-400">...</div>
            ) : (
                <label className="relative inline-flex items-center cursor-pointer">
                <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={habilitarPostulacion}
                    onChange={(e) => setHabilitarPostulacion(e.target.checked)}
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-gob-border mt-4">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded transition-colors uppercase cursor-pointer"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSave}
            disabled={loading || saving}
            className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold text-xs uppercase px-5 py-2 rounded transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>
    </div>
  );
};
