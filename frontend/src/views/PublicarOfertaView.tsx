// frontend/src/views/PublicarOfertaView.tsx
// Estrategia 3: Formulario Exprés de Empresa — /publicar-oferta
// Permite a empresas registrar una vacante sin necesidad de cuenta.
// Acceso público, sin autenticación requerida.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Users,
  DollarSign,
  FileText,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Tag,
  User
} from 'lucide-react';
import { api } from '../services/api';

// ── Colores institucionales SNE Chiapas ──────────────────────
const SNE_GREEN = '#235b4e';
const SNE_GOLD  = '#bc955c';

// ── Municipios principales de Chiapas ────────────────────────
const MUNICIPIOS_CHIAPAS = [
  'Tuxtla Gutiérrez',
  'San Cristóbal de las Casas',
  'Tapachula',
  'Comitán de Domínguez',
  'Ocosingo',
  'Palenque',
  'Villaflores',
  'Arriaga',
  'Tonalá',
  'Pichucalco',
  'Cintalapa',
  'Chiapa de Corzo',
  'Reforma',
  'Huixtla',
  'Mapastepec',
  'Otro'
];

// ── Giros / Ramos empresariales ───────────────────────────────
const GIROS_EMPRESA = [
  'Agropecuario / Ganadero',
  'Comercio al por mayor',
  'Comercio al por menor',
  'Construcción',
  'Educación',
  'Gobierno / Sector Público',
  'Hotelería y Turismo',
  'Industria Manufacturera',
  'Maquila / Textil',
  'Restaurantes y Alimentos',
  'Salud y Medicina',
  'Servicios Financieros',
  'Servicios Profesionales',
  'Tecnologías de la Información',
  'Transporte y Logística',
  'Otro'
];

// ── Tipos de formulario ───────────────────────────────────────
interface FormStep1 {
  nombreEmpresa: string;
  giro: string;
  contactoNombre: string;
  telefono: string;
  email: string;
}

interface FormStep2 {
  puestoOfrecido: string;
  municipio: string;
  salario: string;
  noPlazas: string;
  descripcion: string;
}

interface InputFieldProps {
  label: string;
  id: string;
  type?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  icon?: React.ReactNode;
  maxLength?: number;
}

// ── Componente: Campo de entrada reutilizable ─────────────────
function InputField({ label, id, type = 'text', value, onChange, placeholder, required, icon, maxLength }: InputFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            {icon}
          </div>
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          className={`w-full border border-slate-200 rounded-lg py-2.5 pr-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 transition-all ${icon ? 'pl-9' : 'pl-3'}`}
          style={{ '--tw-ring-color': SNE_GREEN + '40' } as React.CSSProperties}
          onFocus={e => e.currentTarget.style.borderColor = SNE_GREEN}
          onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'}
        />
      </div>
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  id: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  required?: boolean;
  icon?: React.ReactNode;
  placeholder?: string;
}

function SelectField({ label, id, value, onChange, options, required, icon, placeholder }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10">
            {icon}
          </div>
        )}
        <select
          id={id}
          value={value}
          onChange={e => onChange(e.target.value)}
          className={`w-full border border-slate-200 rounded-lg py-2.5 pr-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 transition-all appearance-none ${icon ? 'pl-9' : 'pl-3'}`}
          onFocus={e => e.currentTarget.style.borderColor = SNE_GREEN}
          onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'}
        >
          <option value="">{placeholder || 'Seleccionar...'}</option>
          {options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function PublicarOfertaView() {
  const [step, setStep]       = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [folio, setFolio]     = useState<string>('');

  const [form1, setForm1] = useState<FormStep1>({
    nombreEmpresa: '',
    giro: '',
    contactoNombre: '',
    telefono: '',
    email: ''
  });

  const [form2, setForm2] = useState<FormStep2>({
    puestoOfrecido: '',
    municipio: '',
    salario: '',
    noPlazas: '1',
    descripcion: ''
  });

  // ── Validaciones ────────────────────────────────────────────
  const validateStep1 = (): string | null => {
    if (!form1.nombreEmpresa.trim()) return 'El nombre de la empresa es requerido.';
    if (!form1.contactoNombre.trim()) return 'El nombre del contacto es requerido.';
    if (!form1.telefono.trim()) return 'El número de teléfono es requerido.';
    if (form1.telefono.trim().replace(/\D/g, '').length < 10) return 'El teléfono debe tener al menos 10 dígitos.';
    if (form1.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form1.email)) return 'El correo electrónico no es válido.';
    return null;
  };

  const validateStep2 = (): string | null => {
    if (!form2.puestoOfrecido.trim()) return 'El puesto ofrecido es requerido.';
    const plazas = parseInt(form2.noPlazas);
    if (isNaN(plazas) || plazas < 1) return 'El número de plazas debe ser al menos 1.';
    return null;
  };

  // ── Navegación entre pasos ──────────────────────────────────
  const handleNext = () => {
    setError(null);
    if (step === 1) {
      const err = validateStep1();
      if (err) { setError(err); return; }
      setStep(2);
    }
  };

  const handleBack = () => {
    setError(null);
    if (step === 2) setStep(1);
  };

  // ── Envío del formulario ────────────────────────────────────
  const handleSubmit = async () => {
    setError(null);
    const err = validateStep2();
    if (err) { setError(err); return; }

    setLoading(true);
    try {
      const dto = {
        nombreEmpresa:  form1.nombreEmpresa.trim(),
        contactoNombre: form1.contactoNombre.trim() || undefined,
        telefono:       form1.telefono.trim(),
        email:          form1.email.trim() || undefined,
        giro:           form1.giro || undefined,
        puestoOfrecido: form2.puestoOfrecido.trim() || undefined,
        municipio:      form2.municipio || undefined,
        salario:        form2.salario ? parseFloat(form2.salario) : undefined,
        noPlazas:       parseInt(form2.noPlazas) || 1,
        descripcion:    form2.descripcion.trim() || undefined
      };

      const result = await api.registrarSolicitudEmpresa(dto);
      setFolio(result.folio || 'EMP-PENDIENTE');
      setStep(3);
    } catch (e: any) {
      setError(e.message || 'Ocurrió un error al enviar la solicitud. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // ── Reiniciar formulario ────────────────────────────────────
  const handleReset = () => {
    setStep(1);
    setFolio('');
    setError(null);
    setForm1({ nombreEmpresa: '', giro: '', contactoNombre: '', telefono: '', email: '' });
    setForm2({ puestoOfrecido: '', municipio: '', salario: '', noPlazas: '1', descripcion: '' });
  };

  // ── Render: Indicador de pasos ──────────────────────────────
  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-3 mb-8">
      {[1, 2, 3].map((s, i) => (
        <div key={s} className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300"
            style={{
              backgroundColor: step === s ? SNE_GREEN : step > s ? SNE_GOLD : '#e2e8f0',
              color: step >= s ? 'white' : '#94a3b8'
            }}
          >
            {step > s ? <CheckCircle2 className="w-5 h-5" /> : s}
          </div>
          {i < 2 && (
            <div
              className="w-16 h-1 rounded-full transition-all duration-300"
              style={{ backgroundColor: step > s ? SNE_GOLD : '#e2e8f0' }}
            />
          )}
        </div>
      ))}
    </div>
  );

  const stepLabels = ['Datos de la Empresa', 'Datos de la Vacante', 'Confirmación'];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">

      {/* ── Header institucional ───────────────────────────── */}
      <header style={{ backgroundColor: SNE_GREEN }} className="shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shadow-md"
              style={{ backgroundColor: SNE_GOLD }}
            >
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-semibold uppercase tracking-widest">
                Servicio Nacional de Empleo · Chiapas
              </p>
              <h1 className="text-white text-xl font-black leading-tight">
                Publica tu Vacante
              </h1>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
            <CheckCircle2 className="w-4 h-4" style={{ color: SNE_GOLD }} />
            <span className="text-white text-xs font-semibold">Sin registro previo</span>
          </div>
        </div>
      </header>

      {/* ── Contenido principal ────────────────────────────── */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-10">

        {step < 3 && (
          <>
            {/* Título del paso actual */}
            <div className="text-center mb-6">
              <span
                className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-2"
                style={{ backgroundColor: SNE_GOLD + '20', color: SNE_GOLD }}
              >
                Paso {step} de 2
              </span>
              <h2 className="text-2xl font-black text-slate-800">{stepLabels[step - 1]}</h2>
              <p className="text-slate-500 text-sm mt-1">
                {step === 1
                  ? 'Dinos quién eres para que un consejero pueda contactarte.'
                  : 'Cuéntanos qué perfil estás buscando para tu empresa.'
                }
              </p>
            </div>

            <StepIndicator />
          </>
        )}

        {/* ── PASO 1: Datos de la Empresa ───────────────────── */}
        {step === 1 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-5">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <InputField
                  label="Nombre de la empresa"
                  id="nombreEmpresa"
                  value={form1.nombreEmpresa}
                  onChange={v => setForm1(f => ({ ...f, nombreEmpresa: v }))}
                  placeholder="Ej. Comercializadora Los Altos S.A."
                  required
                  icon={<Building2 className="w-4 h-4" />}
                  maxLength={200}
                />
              </div>

              <div className="md:col-span-2">
                <SelectField
                  label="Giro / Ramo de la empresa"
                  id="giro"
                  value={form1.giro}
                  onChange={v => setForm1(f => ({ ...f, giro: v }))}
                  options={GIROS_EMPRESA}
                  icon={<Tag className="w-4 h-4" />}
                  placeholder="Seleccionar giro..."
                />
              </div>

              <InputField
                label="Nombre del contacto"
                id="contactoNombre"
                value={form1.contactoNombre}
                onChange={v => setForm1(f => ({ ...f, contactoNombre: v }))}
                placeholder="Ej. María García López"
                required
                icon={<User className="w-4 h-4" />}
                maxLength={150}
              />

              <InputField
                label="Teléfono / WhatsApp"
                id="telefono"
                type="tel"
                value={form1.telefono}
                onChange={v => setForm1(f => ({ ...f, telefono: v }))}
                placeholder="Ej. 9611234567"
                required
                icon={<Phone className="w-4 h-4" />}
                maxLength={20}
              />

              <div className="md:col-span-2">
                <InputField
                  label="Correo electrónico"
                  id="email"
                  type="email"
                  value={form1.email}
                  onChange={v => setForm1(f => ({ ...f, email: v }))}
                  placeholder="contacto@miempresa.com"
                  icon={<Mail className="w-4 h-4" />}
                  maxLength={150}
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm flex items-center gap-2">
                <span className="font-bold">⚠</span> {error}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-90 transition-all"
                style={{ backgroundColor: SNE_GREEN }}
              >
                Siguiente
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── PASO 2: Datos de la Vacante ───────────────────── */}
        {step === 2 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-5">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <InputField
                  label="Puesto ofrecido"
                  id="puestoOfrecido"
                  value={form2.puestoOfrecido}
                  onChange={v => setForm2(f => ({ ...f, puestoOfrecido: v }))}
                  placeholder="Ej. Auxiliar de Ventas, Operador de Producción..."
                  required
                  icon={<Briefcase className="w-4 h-4" />}
                  maxLength={200}
                />
              </div>

              <SelectField
                label="Municipio"
                id="municipio"
                value={form2.municipio}
                onChange={v => setForm2(f => ({ ...f, municipio: v }))}
                options={MUNICIPIOS_CHIAPAS}
                icon={<MapPin className="w-4 h-4" />}
                placeholder="Seleccionar municipio..."
              />

              <InputField
                label="Salario mensual (MXN)"
                id="salario"
                type="number"
                value={form2.salario}
                onChange={v => setForm2(f => ({ ...f, salario: v }))}
                placeholder="Ej. 7500"
                icon={<DollarSign className="w-4 h-4" />}
              />

              <div className="md:col-span-2">
                <InputField
                  label="Número de plazas disponibles"
                  id="noPlazas"
                  type="number"
                  value={form2.noPlazas}
                  onChange={v => setForm2(f => ({ ...f, noPlazas: v }))}
                  placeholder="1"
                  required
                  icon={<Users className="w-4 h-4" />}
                />
              </div>

              <div className="md:col-span-2 flex flex-col gap-1">
                <label htmlFor="descripcion" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Descripción del puesto / Requisitos
                </label>
                <textarea
                  id="descripcion"
                  rows={4}
                  value={form2.descripcion}
                  onChange={e => setForm2(f => ({ ...f, descripcion: e.target.value }))}
                  placeholder="Escolaridad requerida, horario, prestaciones, funciones principales..."
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm text-slate-800 bg-white focus:outline-none resize-none transition-all"
                  onFocus={e => e.currentTarget.style.borderColor = SNE_GREEN}
                  onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'}
                  maxLength={2000}
                />
                <p className="text-xs text-slate-400 text-right">{form2.descripcion.length}/2000</p>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm flex items-center gap-2">
                <span className="font-bold">⚠</span> {error}
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-slate-600 font-bold text-sm border border-slate-200 hover:bg-slate-50 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-90 transition-all disabled:opacity-70"
                style={{ backgroundColor: SNE_GREEN }}
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>
                ) : (
                  <><CheckCircle2 className="w-4 h-4" /> Enviar Solicitud</>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── PASO 3: Confirmación / Éxito ──────────────────── */}
        {step === 3 && (
          <div className="text-center space-y-6">
            {/* Icono de éxito */}
            <div className="flex justify-center">
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center shadow-xl"
                style={{ backgroundColor: SNE_GREEN }}
              >
                <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
            </div>

            <div>
              <h2 className="text-3xl font-black text-slate-800 mb-2">¡Solicitud recibida!</h2>
              <p className="text-slate-500 text-base max-w-md mx-auto">
                Tu solicitud de publicación de vacante ha sido registrada exitosamente en el
                <span className="font-bold" style={{ color: SNE_GREEN }}> SNE Chiapas</span>.
              </p>
            </div>

            {/* Folio */}
            <div
              className="inline-block rounded-2xl px-8 py-5 shadow-sm border"
              style={{ backgroundColor: SNE_GOLD + '12', borderColor: SNE_GOLD + '40' }}
            >
              <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: SNE_GOLD }}>
                Folio de solicitud
              </p>
              <p className="text-3xl font-black tracking-widest" style={{ color: SNE_GREEN }}>
                {folio}
              </p>
              <p className="text-xs text-slate-500 mt-1">Guarda este folio para dar seguimiento</p>
            </div>

            {/* Mensaje de seguimiento */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 max-w-md mx-auto text-left space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: SNE_GREEN + '15' }}
                >
                  <Phone className="w-4 h-4" style={{ color: SNE_GREEN }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">¿Qué sigue?</p>
                  <p className="text-sm text-slate-500">
                    Un consejero del <span className="font-semibold">SNE Chiapas</span> se pondrá en
                    contacto contigo en un plazo de <span className="font-bold">24 horas</span> para
                    validar y publicar tu vacante en la Bolsa de Trabajo.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: SNE_GOLD + '20' }}
                >
                  <FileText className="w-4 h-4" style={{ color: SNE_GOLD }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Servicio gratuito</p>
                  <p className="text-sm text-slate-500">
                    La publicación de vacantes a través del SNE es completamente gratuita
                    para las empresas empleadoras de Chiapas.
                  </p>
                </div>
              </div>
            </div>

            {/* Botones de acción */}
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center pt-2">
              <Link
                to={`/seguimiento-empresa/${encodeURIComponent(folio)}`}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-90 transition-all"
                style={{ backgroundColor: SNE_GOLD }}
              >
                <CheckCircle2 className="w-4 h-4" />
                Consultar Estatus de mi Solicitud
              </Link>
              <button
                onClick={handleReset}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-90 transition-all"
                style={{ backgroundColor: SNE_GREEN }}
              >
                <RefreshCw className="w-4 h-4" />
                Publicar otra vacante
              </button>
              <Link
                to="/vacantes"
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm border hover:bg-slate-50 transition-all"
                style={{ borderColor: SNE_GREEN + '50', color: SNE_GREEN }}
              >
                <Briefcase className="w-4 h-4" />
                Ver bolsa de trabajo
              </Link>
            </div>
          </div>
        )}

      </main>

      {/* ── Footer institucional ───────────────────────────── */}
      <footer className="border-t border-slate-200 py-6 mt-auto">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Servicio Nacional de Empleo · Chiapas · STPS
            <span className="mx-2">·</span>
            Servicio gratuito para empresas empleadoras
          </p>
        </div>
      </footer>

    </div>
  );
}
