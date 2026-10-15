import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { X, Upload, Save, Image as ImageIcon } from 'lucide-react';

interface ReportesConfigModalProps {
  token: string;
  onClose: () => void;
}

export const ReportesConfigModal: React.FC<ReportesConfigModalProps> = ({ token, onClose }) => {
  const [reportes, setReportes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoIzq, setLogoIzq] = useState<File | null>(null);
  const [logoDer, setLogoDer] = useState<File | null>(null);
  const [pleca, setPleca] = useState<File | null>(null);
  const [favicon, setFavicon] = useState<File | null>(null);
  const [previewIzq, setPreviewIzq] = useState<string>(`${api.assetsUrl}/uploads/logos/logo_izq.png?t=${Date.now()}`);
  const [previewDer, setPreviewDer] = useState<string>(`${api.assetsUrl}/uploads/logos/logo_der.png?t=${Date.now()}`);
  const [previewPleca, setPreviewPleca] = useState<string>(`${api.assetsUrl}/uploads/logos/pleca.png?t=${Date.now()}`);
  const [previewFavicon, setPreviewFavicon] = useState<string>(`${api.assetsUrl}/uploads/logos/favicon.png?t=${Date.now()}`);
  const [secretaria, setSecretaria] = useState('');
  const [dependencia, setDependencia] = useState('');
  const [direccion, setDireccion] = useState('');
  const [formatoAtencionParrafo, setFormatoAtencionParrafo] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getReportesConfig(token);
      setReportes(data);
      
      const pdfHeaders = await api.getPdfHeadersConfig(token);
      if (pdfHeaders) {
        setSecretaria(pdfHeaders.secretaria || '');
        setDependencia(pdfHeaders.dependencia || '');
        setDireccion(pdfHeaders.direccion || '');
        setFormatoAtencionParrafo(pdfHeaders.formatoAtencionParrafo || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (clave: string, currentStatus: boolean, plecaPosicion: string) => {
    try {
      setReportes(prev => prev.map(r => r.clave === clave ? { ...r, usaLogos: !currentStatus, plecaPosicion } : r));
      await api.updateReporteConfig(token, clave, !currentStatus, plecaPosicion);
    } catch (err) {
      console.error('Error al actualizar', err);
      // Revertir
      setReportes(prev => prev.map(r => r.clave === clave ? { ...r, usaLogos: currentStatus, plecaPosicion } : r));
    }
  };

  const handlePositionChange = async (clave: string, usaLogos: boolean, newPosicion: string) => {
    try {
      setReportes(prev => prev.map(r => r.clave === clave ? { ...r, plecaPosicion: newPosicion } : r));
      await api.updateReporteConfig(token, clave, usaLogos, newPosicion);
    } catch (err) {
      console.error('Error al actualizar posición', err);
      // Fallaría silenciosamente la vista o se podría revertir, pero lo mantendremos simple
      loadData();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, lado: 'izq' | 'der' | 'pleca' | 'favicon') => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      if (lado === 'izq') {
        setLogoIzq(file);
        setPreviewIzq(previewUrl);
      } else if (lado === 'der') {
        setLogoDer(file);
        setPreviewDer(previewUrl);
      } else if (lado === 'pleca') {
        setPleca(file);
        setPreviewPleca(previewUrl);
      } else {
        setFavicon(file);
        setPreviewFavicon(previewUrl);
      }
    }
  };

  const handleSaveLogos = async () => {
    setSaving(true);
    try {
      await api.setPdfHeadersConfig(token, { 
        secretaria, 
        dependencia, 
        direccion,
        formatoAtencionParrafo 
      });

      if (logoIzq || logoDer || pleca || favicon) {
        await api.uploadReporteLogos(token, logoIzq, logoDer, pleca, favicon);
        // Forzar recarga de imágenes cacheables si no cambiamos el objeto URL
        if (!logoIzq) setPreviewIzq(`${api.assetsUrl}/uploads/logos/logo_izq.png?t=${new Date().getTime()}`);
        if (!logoDer) setPreviewDer(`${api.assetsUrl}/uploads/logos/logo_der.png?t=${new Date().getTime()}`);
        if (!pleca) setPreviewPleca(`${api.assetsUrl}/uploads/logos/pleca.png?t=${new Date().getTime()}`);
        if (!favicon) setPreviewFavicon(`${api.assetsUrl}/uploads/logos/favicon.png?t=${new Date().getTime()}`);
        
        setLogoIzq(null);
        setLogoDer(null);
        setPleca(null);
        setFavicon(null);
      }
      alert('Configuración guardada correctamente.');
    } catch (err) {
      console.error(err);
      alert('Ocurrió un error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-slate-800 text-left">
      <div className="bg-slate-100 w-full max-w-4xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="bg-slate-800 text-white p-4 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-lg">Configuración de Reportes (Logos Oficiales)</h2>
            <p className="text-xs text-slate-300">Administra las imágenes institucionales y su visibilidad en el sistema.</p>
          </div>
          <button 
            onClick={onClose}
            className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          {/* Zona de Subida de Logos */}
          <div className="bg-white p-6 rounded-lg border border-gob-border shadow-sm">
            <h3 className="font-bold text-[#611232] border-b border-gob-border pb-2 mb-6">1. Subir Logos Oficiales</h3>
            <p className="text-xs text-slate-500 mb-6">Estas imágenes reemplazarán a los escudos de texto predeterminados en todos los reportes habilitados. Se recomiendan imágenes PNG con fondo transparente.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Logo Izquierdo */}
              <div className="flex flex-col items-center p-6 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors relative group">
                <p className="font-bold text-xs uppercase mb-4 text-slate-600">Logo Izquierdo (Federal)</p>
                <div className="w-48 h-32 bg-white border border-slate-200 flex items-center justify-center rounded overflow-hidden shadow-sm mb-4">
                  <img 
                    src={previewIzq} 
                    alt="Logo Izquierdo" 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIzIiB5PSIzIiB3aWR0aD0iMTgiIGhlaWdodD0iMTgiIHJ4PSIyIiByeT0iMiI+PC9yZWN0PjxjaXJjbGUgY3g9IjguNSIgY3k9IjguNSIgcj0iMS41Ij48L2NpcmNsZT48cG9seWxpbmUgcG9pbnRzPSIyMSAxNSAxNiAxMCA1IDIxIj48L3BvbHlsaW5lPjwvc3ZnPg=='; }}
                  />
                </div>
                <input 
                  type="file" 
                  accept="image/png, image/jpeg" 
                  className="hidden" 
                  id="logoIzqInput" 
                  onChange={(e) => handleFileChange(e, 'izq')} 
                />
                <label 
                  htmlFor="logoIzqInput"
                  className="cursor-pointer bg-white border border-gob-border px-4 py-2 text-xs font-bold rounded shadow-sm text-slate-700 hover:border-[#4a90e2] flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" /> Seleccionar Imagen
                </label>
              </div>

              {/* Logo Derecho */}
              <div className="flex flex-col items-center p-6 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors relative group">
                <p className="font-bold text-xs uppercase mb-4 text-slate-600">Logo Derecho (Estatal)</p>
                <div className="w-48 h-32 bg-white border border-slate-200 flex items-center justify-center rounded overflow-hidden shadow-sm mb-4">
                  <img 
                    src={previewDer} 
                    alt="Logo Derecho" 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIzIiB5PSIzIiB3aWR0aD0iMTgiIGhlaWdodD0iMTgiIHJ4PSIyIiByeT0iMiI+PC9yZWN0PjxjaXJjbGUgY3g9IjguNSIgY3k9IjguNSIgcj0iMS41Ij48L2NpcmNsZT48cG9seWxpbmUgcG9pbnRzPSIyMSAxNSAxNiAxMCA1IDIxIj48L3BvbHlsaW5lPjwvc3ZnPg=='; }}
                  />
                </div>
                <input 
                  type="file" 
                  accept="image/png, image/jpeg" 
                  className="hidden" 
                  id="logoDerInput" 
                  onChange={(e) => handleFileChange(e, 'der')} 
                />
                <label 
                  htmlFor="logoDerInput"
                  className="cursor-pointer bg-white border border-gob-border px-4 py-2 text-xs font-bold rounded shadow-sm text-slate-700 hover:border-[#4a90e2] flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" /> Seleccionar Imagen
                </label>
              </div>
            </div>

            {/* Pleca Inferior / Superior */}
            <div className="mt-8 flex flex-col items-center p-6 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors relative group w-full">
              <p className="font-bold text-xs uppercase mb-4 text-slate-600">Pleca (Encabezado / Pie de Página)</p>
              <div className="w-full h-16 bg-white border border-slate-200 flex items-center justify-center rounded overflow-hidden shadow-sm mb-4">
                <img 
                  src={previewPleca} 
                  alt="Pleca" 
                  className="max-w-full max-h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIzIiB5PSIzIiB3aWR0aD0iMTgiIGhlaWdodD0iMTgiIHJ4PSIyIiByeT0iMiI+PC9yZWN0PjxjaXJjbGUgY3g9IjguNSIgY3k9IjguNSIgcj0iMS41Ij48L2NpcmNsZT48cG9seWxpbmUgcG9pbnRzPSIyMSAxNSAxNiAxMCA1IDIxIj48L3BvbHlsaW5lPjwvc3ZnPg=='; }}
                />
              </div>
              <input 
                type="file" 
                accept="image/png, image/jpeg" 
                className="hidden" 
                id="plecaInput" 
                onChange={(e) => handleFileChange(e, 'pleca')} 
              />
              <label 
                htmlFor="plecaInput"
                className="cursor-pointer bg-white border border-gob-border px-4 py-2 text-xs font-bold rounded shadow-sm text-slate-700 hover:border-[#4a90e2] flex items-center gap-2"
              >
                <Upload className="w-4 h-4" /> Seleccionar Imagen
              </label>
            </div>

            {/* Ícono de la Aplicación (Favicon) */}
            <div className="mt-8 flex flex-col items-center p-6 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors relative group w-full">
              <p className="font-bold text-xs uppercase mb-4 text-slate-600">Ícono de la Aplicación (Favicon)</p>
              <div className="w-16 h-16 bg-white border border-slate-200 flex items-center justify-center rounded-xl overflow-hidden shadow-sm mb-4">
                <img 
                  src={previewFavicon} 
                  alt="Favicon" 
                  className="max-w-full max-h-full object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIzIiB5PSIzIiB3aWR0aD0iMTgiIGhlaWdodD0iMTgiIHJ4PSIyIiByeT0iMiI+PC9yZWN0PjxjaXJjbGUgY3g9IjguNSIgY3k9IjguNSIgcj0iMS41Ij48L2NpcmNsZT48cG9seWxpbmUgcG9pbnRzPSIyMSAxNSAxNiAxMCA1IDIxIj48L3BvbHlsaW5lPjwvc3ZnPg=='; }}
                />
              </div>
              <input 
                type="file" 
                accept="image/png, image/x-icon, image/jpeg" 
                className="hidden" 
                id="faviconInput" 
                onChange={(e) => handleFileChange(e, 'favicon')} 
              />
              <label 
                htmlFor="faviconInput"
                className="cursor-pointer bg-white border border-gob-border px-4 py-2 text-xs font-bold rounded shadow-sm text-slate-700 hover:border-[#4a90e2] flex items-center gap-2"
              >
                <Upload className="w-4 h-4" /> Seleccionar Imagen
              </label>
            </div>

            <div className="mt-8 pt-8 border-t border-gob-border">
              <h4 className="font-bold text-xs uppercase mb-4 text-slate-600">Textos del Encabezado (Central)</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Secretaría (Línea 1)</label>
                  <input 
                    type="text" 
                    value={secretaria} 
                    onChange={e => setSecretaria(e.target.value)} 
                    className="w-full border border-slate-300 rounded p-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Ej. SECRETARÍA DE ECONOMÍA"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Dependencia (Línea 2)</label>
                  <input 
                    type="text" 
                    value={dependencia} 
                    onChange={e => setDependencia(e.target.value)} 
                    className="w-full border border-slate-300 rounded p-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Ej. SERVICIO NACIONAL DE EMPLEO"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Dirección (Línea 3)</label>
                  <input 
                    type="text" 
                    value={direccion} 
                    onChange={e => setDireccion(e.target.value)} 
                    className="w-full border border-slate-300 rounded p-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Ej. DIRECCIÓN GENERAL"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSaveLogos}
                disabled={saving}
                className="bg-[#611232] hover:bg-[#4a0d25] disabled:opacity-50 text-white px-6 py-2 rounded text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-md"
              >
                <Save className="w-4 h-4" /> {saving ? 'Guardando...' : 'Guardar Configuración'}
              </button>
            </div>
          </div>

          {/* Configuración de Reportes */}
          <div className="bg-white p-6 rounded-lg border border-gob-border shadow-sm">
            <h3 className="font-bold text-[#611232] border-b border-gob-border pb-2 mb-6">2. Aplicar a Reportes</h3>
            <p className="text-xs text-slate-500 mb-6">Enciende los interruptores de los reportes en los que desees que aparezcan las imágenes oficiales en lugar de los escudos de texto genéricos.</p>
            
            {loading ? (
              <div className="py-8 text-center text-slate-500 font-medium">Cargando configuración...</div>
            ) : reportes.length === 0 ? (
              <div className="py-8 text-center text-slate-500 font-medium bg-slate-50 rounded border border-dashed border-slate-300">
                No hay configuraciones de reportes en la base de datos. Pídele a TI que ejecute los scripts de migración.
              </div>
            ) : (
              <div className="space-y-4">
                {reportes.map((reporte) => (
                  <div key={reporte.clave} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">{reporte.nombre}</h4>
                      <p className="text-xs text-slate-500 font-mono mt-1">ID: {reporte.clave}</p>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      {/* Pleca Position Dropdown */}
                      {reporte.usaLogos && (
                        <select 
                          className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-700 outline-none focus:border-[#611232]"
                          value={reporte.plecaPosicion || 'PIE'}
                          onChange={(e) => handlePositionChange(reporte.clave, reporte.usaLogos, e.target.value)}
                        >
                          <option value="ENCABEZADO">Pleca en Encabezado</option>
                          <option value="PIE">Pleca en Pie de pág.</option>
                        </select>
                      )}
                      
                      {/* Toggle Switch */}
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={reporte.usaLogos} 
                          onChange={() => handleToggle(reporte.clave, reporte.usaLogos, reporte.plecaPosicion || 'PIE')}
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                        <span className="ml-3 text-xs font-bold text-slate-700 w-16">
                          {reporte.usaLogos ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Configuración del Formato de Atención */}
          <div className="bg-white p-6 rounded-lg border border-gob-border shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-gob-border pb-2">
              <div>
                <h3 className="font-bold text-[#611232]">3. Formato de Atención Institucional</h3>
                <p className="text-xs text-slate-500">Configura el texto introductorio oficial que aparecerá en el primer párrafo del Formato de Atención impreso o exportado a PDF.</p>
              </div>
              <span className="text-[10px] font-mono bg-[#611232]/10 text-[#611232] px-2.5 py-1 rounded font-bold uppercase">
                Módulo Oficial
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Primer Párrafo del Formato de Atención:
              </label>
              <textarea
                rows={4}
                value={formatoAtencionParrafo}
                onChange={(e) => setFormatoAtencionParrafo(e.target.value)}
                placeholder="Escriba aquí el texto oficial que encabeza el Formato de Atención..."
                className="w-full border border-slate-300 rounded-lg p-3 text-xs leading-relaxed focus:border-[#611232] focus:ring-1 focus:ring-[#611232] outline-none transition-all text-slate-800"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                <span>Este texto se incluye en los formatos generados para las personas atendidas.</span>
                <span>{formatoAtencionParrafo.length} caracteres</span>
              </div>
            </div>

            {/* Vista previa en miniatura */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Vista previa del párrafo en el documento:
              </span>
              <p className="text-xs text-slate-700 italic leading-relaxed border-l-2 border-[#611232] pl-3 py-1">
                "{formatoAtencionParrafo || 'Sin texto configurado actualmente.'}"
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveLogos}
                disabled={saving}
                className="bg-[#611232] hover:bg-[#4a0d25] disabled:opacity-50 text-white px-6 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shadow-md"
              >
                <Save className="w-4 h-4" /> {saving ? 'Guardando...' : 'Guardar Todo'}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
