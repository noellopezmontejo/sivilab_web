import React, { useState, useEffect } from 'react';
import { X, MessageCircle, Send, ChevronRight, RotateCcw } from 'lucide-react';

export interface PlantillaWhatsApp {
  id: number;
  titulo: string;
  descripcion: string;
  texto: string;
  campos: string[];
}

const PLANTILLAS_WHATSAPP: PlantillaWhatsApp[] = [
  {
    id: 1,
    titulo: 'Para candidato postulado por QR',
    descripcion: 'Para candidatos que se postularon escaneando código QR',
    texto: 'Hola {Nombre}, te contactamos del Servicio Nacional de Empleo (SNE) Chiapas. Vimos tu postulación para el puesto de {Puesto} en {Empresa}. ¿Tienes disponibilidad para una entrevista esta semana? Estamos aquí para apoyarte.',
    campos: ['Nombre', 'Puesto', 'Empresa', 'Telefono'],
  },
  {
    id: 2,
    titulo: 'Para candidato buscador registrado',
    descripcion: 'Para buscadores de empleo con vacante disponible',
    texto: 'Hola {Nombre}, el SNE Chiapas te informa que tenemos una vacante disponible que podría interesarte: {Puesto} en {Empresa}, con salario de ${Salario} mensuales en {Municipio}. ¿Deseas postularte? Escríbenos.',
    campos: ['Nombre', 'Puesto', 'Empresa', 'Salario', 'Municipio', 'Telefono'],
  },
  {
    id: 3,
    titulo: 'Para empresa empleadora',
    descripcion: 'Para contactar a empresas con candidatos validados',
    texto: 'Estimado/a {ContactoEmpresa}, le contactamos del SNE Chiapas. Hemos identificado candidatos validados que se perfilan para su vacante de {Puesto}. ¿Podemos coordinar entrevistas esta semana? Nuestros servicios son completamente gratuitos para su empresa.',
    campos: ['ContactoEmpresa', 'Puesto', 'Empresa', 'Telefono'],
  },
  {
    id: 4,
    titulo: 'Recordatorio de entrevista',
    descripcion: 'Recordatorio previo a entrevista programada',
    texto: 'Hola {Nombre}, te recordamos que tienes una entrevista programada para el puesto de {Puesto} en {Empresa}. Si tienes alguna duda, comunícate con tu consejero del SNE. ¡Mucho éxito!',
    campos: ['Nombre', 'Puesto', 'Empresa', 'Telefono'],
  },
  {
    id: 5,
    titulo: 'Felicitación por colocación',
    descripcion: 'Para candidatos que han sido colocados exitosamente',
    texto: 'Hola {Nombre}, ¡Felicidades! El SNE Chiapas te informa que has sido registrado como colocado en {Empresa} para el puesto de {Puesto}. ¡Mucho éxito en esta nueva etapa laboral! Recuerda que siempre puedes volver al SNE.',
    campos: ['Nombre', 'Puesto', 'Empresa', 'Telefono'],
  },
];

const ALL_FIELDS = ['Nombre', 'ContactoEmpresa', 'Puesto', 'Empresa', 'Telefono', 'Salario', 'Municipio'];

const CAMPO_LABELS: Record<string, string> = {
  Nombre: 'Nombre del candidato',
  ContactoEmpresa: 'Contacto de la empresa',
  Puesto: 'Puesto / Vacante',
  Empresa: 'Empresa',
  Telefono: 'Teléfono (10 dígitos)',
  Salario: 'Salario mensual',
  Municipio: 'Municipio',
};

function buildPreview(texto: string, valores: Record<string, string>): string {
  let resultado = texto;
  Object.entries(valores).forEach(([key, val]) => {
    resultado = resultado.replace(new RegExp(`\\{${key}\\}`, 'g'), val || `{${key}}`);
  });
  return resultado;
}

interface WhatsAppPlantillasModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTemplate?: PlantillaWhatsApp | null;
  onSelectTemplate?: (template: PlantillaWhatsApp) => void;
  initialData?: {
    nombre?: string;
    contactoEmpresa?: string;
    puesto?: string;
    empresa?: string;
    telefono?: string;
    salario?: string;
    municipio?: string;
  };
}

export function WhatsAppPlantillasModal({
  isOpen,
  onClose,
  selectedTemplate,
  onSelectTemplate,
  initialData,
}: WhatsAppPlantillasModalProps) {
  const [internalPlantilla, setInternalPlantilla] = useState<PlantillaWhatsApp>(
    selectedTemplate || PLANTILLAS_WHATSAPP[0]
  );

  const activePlantilla = selectedTemplate || internalPlantilla;

  const [valores, setValores] = useState<Record<string, string>>({
    Nombre: initialData?.nombre || '',
    ContactoEmpresa: initialData?.contactoEmpresa || '',
    Puesto: initialData?.puesto || '',
    Empresa: initialData?.empresa || '',
    Telefono: initialData?.telefono || '',
    Salario: initialData?.salario || '',
    Municipio: initialData?.municipio || '',
  });

  const [editableMessage, setEditableMessage] = useState<string>(() =>
    buildPreview(activePlantilla.texto, valores)
  );
  const [isManuallyEdited, setIsManuallyEdited] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setValores((prev) => ({
          ...prev,
          Nombre: initialData.nombre ?? prev.Nombre,
          ContactoEmpresa: initialData.contactoEmpresa ?? prev.ContactoEmpresa,
          Puesto: initialData.puesto ?? prev.Puesto,
          Empresa: initialData.empresa ?? prev.Empresa,
          Telefono: initialData.telefono ?? prev.Telefono,
          Salario: initialData.salario ?? prev.Salario,
          Municipio: initialData.municipio ?? prev.Municipio,
        }));
      }
      if (!selectedTemplate && onSelectTemplate) {
        onSelectTemplate(PLANTILLAS_WHATSAPP[0]);
      }
    }
  }, [isOpen, initialData, selectedTemplate, onSelectTemplate]);

  useEffect(() => {
    if (!isManuallyEdited) {
      setEditableMessage(buildPreview(activePlantilla.texto, valores));
    }
  }, [activePlantilla, valores, isManuallyEdited]);

  if (!isOpen) return null;

  const handleSelectPlantilla = (p: PlantillaWhatsApp) => {
    setInternalPlantilla(p);
    onSelectTemplate?.(p);
    setIsManuallyEdited(false);
    setEditableMessage(buildPreview(p.texto, valores));
  };

  const handleResetMessage = () => {
    setIsManuallyEdited(false);
    setEditableMessage(buildPreview(activePlantilla.texto, valores));
  };

  const handleOpenWhatsApp = () => {
    const tel = (valores.Telefono || '').replace(/\D/g, '');
    if (!tel || tel.length < 10) {
      alert('Por favor ingresa un teléfono válido de 10 dígitos.');
      return;
    }
    const cleanTel = tel.length > 10 && tel.startsWith('52') ? tel.slice(2) : tel;
    const encoded = encodeURIComponent(editableMessage);
    window.open(`https://wa.me/52${cleanTel}?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-[#235b4e] to-[#1a473d] text-white rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="bg-white/15 border border-[#bc955c]/50 rounded-xl p-2">
              <MessageCircle className="w-5 h-5 text-[#bc955c]" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Plantillas WhatsApp para Consejeros</h2>
              <p className="text-xs text-emerald-100">SNE Chiapas · Comunicación directa con candidatos y empresas</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-0">
          {/* Lista de plantillas en el lado izquierdo */}
          <div className="w-full md:w-72 border-b md:border-b-0 md:border-r border-slate-200 overflow-y-auto bg-slate-50 flex-shrink-0">
            <div className="p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                Plantillas disponibles ({PLANTILLAS_WHATSAPP.length})
              </p>
              {PLANTILLAS_WHATSAPP.map((p) => {
                const isSelected = activePlantilla.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPlantilla(p)}
                    className={`w-full text-left rounded-xl px-3 py-3 mb-2 transition-all border cursor-pointer ${
                      isSelected
                        ? 'bg-[#235b4e] text-white border-[#235b4e] shadow-md'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#235b4e]/60 hover:bg-emerald-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <p className={`text-xs font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                        {p.id}. {p.titulo}
                      </p>
                      {isSelected && <ChevronRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[#bc955c]" />}
                    </div>
                    <p className={`text-[11px] mt-1 leading-tight ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                      {p.descripcion}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panel derecho: campos + preview editable */}
          <div className="flex-1 flex flex-col overflow-hidden min-w-0">
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Campos de personalización */}
                <div>
                  <h3 className="text-sm font-bold text-[#235b4e] mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#bc955c]" />
                    Campos dinámicos
                  </h3>
                  <div className="space-y-3">
                    {ALL_FIELDS.map((campo) => {
                      const isRelevant = activePlantilla.campos.includes(campo);
                      return (
                        <div key={campo} className={isRelevant ? '' : 'opacity-65'}>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            {CAMPO_LABELS[campo] || campo}
                            {campo === 'Telefono' && <span className="ml-1 text-red-500">*</span>}
                            {isRelevant && campo !== 'Telefono' && (
                              <span className="ml-1.5 text-[10px] font-bold text-[#235b4e] bg-emerald-50 px-1.5 py-0.5 rounded">
                                En uso
                              </span>
                            )}
                          </label>
                          <input
                            type={campo === 'Salario' ? 'number' : campo === 'Telefono' ? 'tel' : 'text'}
                            value={valores[campo] || ''}
                            onChange={(e) => {
                              setIsManuallyEdited(false);
                              setValores((prev) => ({ ...prev, [campo]: e.target.value }));
                            }}
                            placeholder={
                              campo === 'Telefono'
                                ? 'Ej. 9611234567 (10 dígitos)'
                                : `Ingresa ${(CAMPO_LABELS[campo] || campo).toLowerCase()}`
                            }
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] transition-colors"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Preview editable del mensaje */}
                <div className="flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-[#235b4e] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#25D366]" />
                      Vista previa editable
                    </h3>
                    {isManuallyEdited && (
                      <button
                        type="button"
                        onClick={handleResetMessage}
                        className="text-xs text-[#235b4e] hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restaurar plantilla
                      </button>
                    )}
                  </div>

                  <div className="bg-[#e9fbe5] rounded-2xl p-4 border border-green-200 shadow-inner flex-1 flex flex-col">
                    {/* Cabecera tipo WhatsApp */}
                    <div className="bg-[#235b4e] rounded-xl px-4 py-2.5 mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#bc955c] flex items-center justify-center text-white font-bold text-xs">
                          SNE
                        </div>
                        <div>
                          <p className="text-white text-xs font-bold">SNE Chiapas</p>
                          <p className="text-emerald-100 text-[10px]">Consejero de Empleo · En línea</p>
                        </div>
                      </div>
                      <span className="text-[10px] text-emerald-100 bg-white/10 px-2 py-0.5 rounded-full">
                        Editable
                      </span>
                    </div>

                    <textarea
                      value={editableMessage}
                      onChange={(e) => {
                        setIsManuallyEdited(true);
                        setEditableMessage(e.target.value);
                      }}
                      rows={8}
                      className="w-full flex-1 bg-white rounded-xl rounded-tl-none px-4 py-3 shadow-sm text-sm text-slate-700 leading-relaxed border border-emerald-200/80 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 resize-none"
                    />
                    <div className="flex items-center justify-between mt-2 px-1">
                      <span className="text-[10px] text-slate-500">
                        Puedes editar el texto directamente antes de enviar
                      </span>
                      <span className="text-[10px] text-slate-500">ahora · ✓✓</span>
                    </div>
                  </div>

                  {/* Teléfono destino */}
                  <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-500">Número destino:</p>
                      <p className="text-sm font-bold text-slate-800">
                        {valores.Telefono
                          ? `+52 ${valores.Telefono.replace(/\D/g, '')}`
                          : <span className="text-slate-400 font-normal">Ingresa el teléfono (10 dígitos)</span>}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#235b4e] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      wa.me/52
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer con botón */}
            <div className="border-t border-slate-200 px-6 py-4 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Se abrirá <code className="bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-700">wa.me/52...</code> con el mensaje prellenado.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="px-6 py-2 bg-[#25D366] hover:bg-[#1ebe59] text-white font-bold text-sm rounded-xl transition-colors shadow-md inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Abrir WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WhatsAppPlantillasModal;
