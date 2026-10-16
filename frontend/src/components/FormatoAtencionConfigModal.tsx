import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { X, Save, FileText, CheckCircle, Eye, Printer, Building2, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { FormatoAtencionModal } from './FormatoAtencionModal';

interface FormatoAtencionConfigModalProps {
  token: string;
  isOpen: boolean;
  onClose: () => void;
}

export const FormatoAtencionConfigModal: React.FC<FormatoAtencionConfigModalProps> = ({
  token,
  isOpen,
  onClose
}) => {
  const [secretaria, setSecretaria] = useState('');
  const [dependencia, setDependencia] = useState('');
  const [direccion, setDireccion] = useState('');
  const [parrafo, setParrafo] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      api.getFormatoAtencionConfig(token)
        .then(res => {
          if (res) {
            setSecretaria(res.secretaria || 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO');
            setDependencia(res.dependencia || 'SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS');
            setDireccion(res.direccion || 'DIRECCIÓN DE VINCULACIÓN LABORAL');
            setParrafo(res.parrafo || 'El Servicio Nacional de Empleo Chiapas, a través de sus oficinas y personal de consejería laboral, hace constar la atención y orientación personalizada brindada a la persona buscadora de empleo, documentando las acciones de vinculación, concertación y acuerdos alcanzados durante la sesión de atención ciudadana para facilitar su inserción en el mercado laboral formal.');
          }
        })
        .catch(err => {
          console.error(err);
          toast.error('Error al cargar la configuración del formato.');
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, token]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!parrafo.trim()) {
      toast.error('El primer párrafo no puede estar vacío.');
      return;
    }

    setSaving(true);
    try {
      await api.setFormatoAtencionConfig(token, {
        parrafo,
        secretaria,
        dependencia,
        direccion
      });
      toast.success('Configuración del Formato de Atención guardada con éxito.');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Error al guardar la configuración.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setParrafo(
      'El Servicio Nacional de Empleo Chiapas, a través de sus oficinas y personal de consejería laboral, hace constar la atención y orientación personalizada brindada a la persona buscadora de empleo, documentando las acciones de vinculación, concertación y acuerdos alcanzados durante la sesión de atención ciudadana para facilitar su inserción en el mercado laboral formal.'
    );
    toast.info('Texto predeterminado restaurado en el editor. Haz clic en Guardar para confirmar.');
  };

  // Sample mock data for previewing the format
  const sampleData = {
    cveAtencion: '1024',
    fecha: new Date().toISOString(),
    hora: '11:30 AM',
    observacion: 'Se brindó asesoría y perfilamiento laboral presencial. Se revisaron sus competencias para el puesto de Ejecutivo de Ventas y se canalizó a dos vacantes activas en la bolsa digital SIVILAB. Se acuerda seguimiento en un plazo de 7 días hábiles.',
    consejero: 'Lic. María Elena Velázquez',
    consejeroCargo: 'Consejera de Empleo y Perfilamiento Laboral',
    buscadorId: 450,
    buscadorNombre: 'Juan Carlos Morales Aguilar',
    curp: 'MOAJ880415HCSLRN02',
    folio: 'SNE-2026-0450',
    telefono: '961-123-4567',
    email: 'juan.morales@correo.com',
    unidadOperativa: 'Unidad Regional Tuxtla Gutiérrez'
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 text-slate-800 text-left overflow-y-auto">
        <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col overflow-hidden my-auto animate-fade-in border border-slate-200">
          
          {/* Header */}
          <div className="bg-[#235b4e] text-white p-5 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white border border-white/20 shadow-inner">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base uppercase tracking-wider">Configuración del Formato de Atención</h2>
                <p className="text-xs text-rose-200 mt-0.5">Define los textos institucionales y el párrafo inicial que se imprimirán en las atenciones.</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content */}
          <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
            
            {loading ? (
              <div className="py-12 text-center text-slate-400 font-medium">
                Cargando configuración institucional...
              </div>
            ) : (
              <>
                {/* 1. Textos del Encabezado */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-bold uppercase text-[#235b4e] flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      1. Textos del Encabezado Membretado
                    </span>
                    <span className="text-[10px] text-slate-400">Logos y membrete oficial</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Secretaría (Línea 1)</label>
                      <input
                        type="text"
                        value={secretaria}
                        onChange={(e) => setSecretaria(e.target.value)}
                        className="w-full border border-slate-300 rounded p-2 text-xs font-medium focus:border-[#235b4e] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Dependencia (Línea 2)</label>
                      <input
                        type="text"
                        value={dependencia}
                        onChange={(e) => setDependencia(e.target.value)}
                        className="w-full border border-slate-300 rounded p-2 text-xs font-medium focus:border-[#235b4e] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Dirección (Línea 3)</label>
                      <input
                        type="text"
                        value={direccion}
                        onChange={(e) => setDireccion(e.target.value)}
                        className="w-full border border-slate-300 rounded p-2 text-xs font-medium focus:border-[#235b4e] outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Primer Párrafo Configurable */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold uppercase text-slate-800 tracking-wider block">
                        2. Primer Párrafo (Texto Introductorio del Formato)
                      </label>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Este párrafo fundamenta legal y operativamente la atención que el consejero brindó al buscador de empleo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetDefault}
                      className="text-[10px] font-bold uppercase text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                    >
                      Restaurar Texto Sugerido
                    </button>
                  </div>

                  <textarea
                    rows={5}
                    value={parrafo}
                    onChange={(e) => setParrafo(e.target.value)}
                    placeholder="Escriba aquí el texto oficial del primer párrafo..."
                    className="w-full border-2 border-slate-200 focus:border-[#235b4e] rounded-xl p-4 text-xs sm:text-sm leading-relaxed text-slate-800 outline-none transition-all shadow-inner"
                  />
                  
                  <div className="flex justify-between items-center text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                      Se adaptará automáticamente con alineación justificada en la hoja membretada.
                    </span>
                    <span className="font-mono">{parrafo.length} caracteres</span>
                  </div>
                </div>

                {/* 3. Vista previa del formato */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase">Vista Previa del Formato Oficial</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Comprueba cómo se visualizarán los logos, encabezados, párrafo y firmas con datos de prueba.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPreviewModal(true)}
                    className="bg-white border border-slate-300 hover:border-[#235b4e] hover:text-[#235b4e] text-slate-700 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Ver Vista Previa</span>
                  </button>
                </div>
              </>
            )}

          </div>

          {/* Footer Controls */}
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-between items-center">
            <button
              type="button"
              onClick={onClose}
              className="border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Cancelar
            </button>
            
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Simular Impresión</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving || loading}
                className="bg-[#235b4e] hover:bg-[#7e1741] disabled:opacity-50 text-white px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Modal de Vista Previa en Vivo */}
      {showPreviewModal && (
        <FormatoAtencionModal
          token={token}
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          data={{
            ...sampleData,
            observacion: sampleData.observacion
          }}
        />
      )}
    </>
  );
};
