import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Briefcase,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  GraduationCap,
  Users,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  X,
  Phone,
  Mail,
  ShieldCheck,
  Send,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Info,
  Building2,
  FileCheck2,
  Share2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { generarCvPdf } from '../utils/generarCvPdf';

const CHIAPAS_MUNICIPIOS = [
  'Tuxtla Gutiérrez',
  'Tapachula',
  'San Cristóbal de Las Casas',
  'Comitán de Domínguez',
  'Chiapa de Corzo',
  'Palenque',
  'Villaflores',
  'Ocozocoautla de Espinosa',
  'Berriozábal',
  'Tonalá',
  'Arriaga',
  'Huixtla',
  'Cintalapa',
  'Motozintla',
  'Las Margaritas',
  'Pichucalco',
  'Reforma',
  'Frontera Comalapa',
  'Venustiano Carranza',
  'Yajalón',
  'Ocosingo',
  'Simojovel',
  'Bochil',
  'Acala',
  'Socoltenango',
  'Otro Municipio de Chiapas'
];

const ESCOLARIDADES = [
  'Primaria',
  'Secundaria',
  'Bachillerato / Preparatoria',
  'Carrera Técnica / Técnico Superior',
  'Licenciatura / Ingeniería',
  'Maestría / Posgrado',
  'Sin estudios formales / Saber leer y escribir'
];

export default function OfertaPublicaView() {
  const { id, empresaId } = useParams<{ id?: string; empresaId?: string }>();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [vacante, setVacante] = useState<any>(null);
  const [empresaPublica, setEmpresaPublica] = useState<any>(null);
  const [ofertasCertificadas, setOfertasCertificadas] = useState<any[]>([]);

  // Formulario de Postulación
  const [nombre, setNombre] = useState<string>('');
  const [paterno, setPaterno] = useState<string>('');
  const [materno, setMaterno] = useState<string>('');
  const [telefono, setTelefono] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [curp, setCurp] = useState<string>('');
  const [municipio, setMunicipio] = useState<string>('');
  const [escolaridad, setEscolaridad] = useState<string>('');
  const [experiencia, setExperiencia] = useState<string>('');
  const [cvFile, setCvFile] = useState<File | null>(null);

  // Estado de envío y éxito
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const [postulacionResult, setPostulacionResult] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cargar datos de la vacante o de la empresa (QR genérico) al montar
  useEffect(() => {
    if (!id && !empresaId) {
      setError('Enlace de vacante o empresa inválido.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    if (empresaId) {
      api.getEmpresaPublicaConOfertas(empresaId)
        .then((res) => {
          setEmpresaPublica(res.empresa);
          const ofertas = Array.isArray(res.ofertas) ? res.ofertas : [];
          setOfertasCertificadas(ofertas);
          if (ofertas.length > 0) {
            setVacante(ofertas[0]);
            if (ofertas[0].municipioNombre && CHIAPAS_MUNICIPIOS.includes(ofertas[0].municipioNombre)) {
              setMunicipio(ofertas[0].municipioNombre);
            }
          } else {
            setError(`La empresa "${res.empresa?.nombre || 'seleccionada'}" no cuenta actualmente con ofertas certificadas vigentes para postulación.`);
          }
        })
        .catch((err) => {
          console.error('Error cargando ofertas de empresa pública:', err);
          setError(err.message || 'No se encontraron ofertas certificadas disponibles para esta empresa.');
        })
        .finally(() => {
          setLoading(false);
        });
      return;
    }

    api.getOfertaPublica(id!)
      .then((data) => {
        setVacante(data);
        // Pre-cargar municipio de la vacante como sugerencia
        if (data.municipioNombre && CHIAPAS_MUNICIPIOS.includes(data.municipioNombre)) {
          setMunicipio(data.municipioNombre);
        }
      })
      .catch((err) => {
        console.error('Error cargando vacante pública:', err);
        setError(err.message || 'La vacante solicitada no existe o ya no se encuentra disponible.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, empresaId]);

  // Manejar selección de archivo CV
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Validar 10MB
      if (file.size > 10 * 1024 * 1024) {
        setSubmitError('El archivo excede el tamaño máximo permitido de 10 MB.');
        return;
      }
      setCvFile(file);
      setSubmitError('');
    }
  };

  const handleRemoveFile = () => {
    setCvFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Enviar formulario
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    // Validaciones básicas
    if (!nombre.trim() || !paterno.trim()) {
      setSubmitError('Por favor ingresa tu nombre y primer apellido.');
      return;
    }

    const cleanTel = telefono.replace(/\D/g, '');
    if (cleanTel.length < 10) {
      setSubmitError('Por favor ingresa un número de teléfono o WhatsApp válido a 10 dígitos.');
      return;
    }

    if (!municipio) {
      setSubmitError('Por favor selecciona tu municipio de residencia.');
      return;
    }

    if (!escolaridad) {
      setSubmitError('Por favor selecciona tu nivel de escolaridad.');
      return;
    }

    if (!experiencia.trim()) {
      setSubmitError('Por favor redacta un breve resumen de tu experiencia o perfil laboral.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('IdentificadorVacante', String(vacante?.noVacante || vacante?.cveVacante || id));
      formData.append('Nombre', nombre.trim());
      formData.append('Paterno', paterno.trim());
      if (materno.trim()) formData.append('Materno', materno.trim());
      if (curp.trim()) formData.append('Curp', curp.trim().toUpperCase());
      formData.append('Telefono', cleanTel);
      if (email.trim()) formData.append('Email', email.trim().toLowerCase());
      formData.append('Municipio', municipio);
      formData.append('Escolaridad', escolaridad);
      formData.append('Experiencia', experiencia.trim());

      if (cvFile) {
        formData.append('CvArchivo', cvFile);
      }

      const res = await api.registrarPostulacionPublica(formData);

      setPostulacionResult(res);
      setSubmitSuccess(true);

      // Lanzar confeti festivo institucional
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#235b4e', '#bc955c', '#009887', '#10b981']
        });
      } catch (confettiErr) {
        // Ignorar si el navegador bloquea canvas
      }

      // Scroll arriba suave
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Error al enviar postulación:', err);
      setSubmitError(err.message || 'Ocurrió un error al enviar tu postulación. Inténtalo nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pantalla de Carga
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200 max-w-md w-full space-y-4">
          <div className="w-12 h-12 border-4 border-[#235b4e] border-t-transparent rounded-full animate-spin mx-auto" />
          <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">
            Cargando Oferta de Empleo
          </h3>
          <p className="text-xs text-slate-500">
            Conectando con el Servicio Nacional de Empleo Chiapas...
          </p>
        </div>
      </div>
    );
  }

  // Pantalla de Error / Vacante No Encontrada
  if (error || !vacante) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-rose-200 max-w-lg w-full space-y-4">
          <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-800">Oferta No Disponible</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {error || 'Esta oferta laboral ha vencido, fue cubierta o el enlace no es válido.'}
          </p>
          <div className="pt-4 border-t border-slate-100">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ir a SIVILAB Chiapas</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // PANTALLA DE ÉXITO (Estilo Google Forms)
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-200 py-10 px-4 sm:px-6 flex justify-center text-left">
        <div className="max-w-2xl w-full space-y-6">
          {/* Tarjeta de Agradecimiento */}
          <div className="bg-white rounded-2xl shadow-xl border-t-8 border-[#235b4e] overflow-hidden">
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Postulación Registrada
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                    ¡Gracias por postularte!
                  </h1>
                </div>
              </div>

              {/* Mensaje oficial tranquilizador */}
              <div className="p-5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-2 text-emerald-950">
                <p className="text-sm font-semibold leading-relaxed">
                  Tus datos han sido recibidos correctamente en el <strong className="font-bold">Servicio Nacional de Empleo (SNE) Chiapas</strong>.
                </p>
                <p className="text-xs text-emerald-850 leading-relaxed">
                  Personal oficial del SNE se pondrá en contacto contigo a través de llamada telefónica o WhatsApp al número{' '}
                  <strong className="font-bold font-mono text-emerald-950">{postulacionResult?.telefono || telefono}</strong> para coordinar tu proceso de entrevista y vinculación.
                </p>
              </div>

              {/* Ficha Resumen */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Resumen de tu Postulación
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Folio Único:</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">
                      {postulacionResult?.folio || 'SNE-QR-REGISTRADO'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Puesto Solicitado:</span>
                    <span className="font-bold text-slate-800">
                      {vacante.puestoOfrecido}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Candidato(a):</span>
                    <span className="font-semibold text-slate-800">
                      {nombre} {paterno} {materno}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Municipio:</span>
                    <span className="font-semibold text-slate-800">
                      {municipio}, Chiapas
                    </span>
                  </div>

                  {cvFile && (
                    <div className="sm:col-span-2 flex items-center gap-2 pt-1 border-t border-slate-200/60 text-slate-600">
                      <FileCheck2 className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs">
                        Currículum Vitae adjuntado: <strong className="text-slate-800">{cvFile.name}</strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Botones de acción */}
              <div className="pt-2 flex flex-col gap-3 border-t border-slate-100">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  {/* Imprimir ficha */}
                  <button
                    onClick={() => window.print()}
                    className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-2xs inline-flex items-center justify-center gap-2"
                  >
                    <FileText className="w-4 h-4 text-[#235b4e]" />
                    <span>Guardar / Imprimir Ficha</span>
                  </button>

                  {/* Descargar CV en PDF */}
                  <button
                    onClick={() =>
                      generarCvPdf({
                        nombre,
                        paterno,
                        materno: materno || undefined,
                        curp: curp || undefined,
                        telefono,
                        email: email || undefined,
                        municipio: municipio || undefined,
                        escolaridad: escolaridad || undefined,
                        experiencia: experiencia || undefined,
                        puestoSolicitado: vacante?.puestoOfrecido ?? '',
                        empresaNombre: vacante?.empresaNombre ?? undefined,
                        folioPostulacion: postulacionResult?.folio || 'SNE-QR-REGISTRADO',
                        fechaRegistro: new Date().toLocaleDateString('es-MX', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        }),
                      })
                    }
                    className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-emerald-50 text-[#235b4e] border-2 border-[#235b4e] font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-2xs inline-flex items-center justify-center gap-2"
                  >
                    <span>📄 Descargar mi CV (PDF)</span>
                  </button>

                  {/* Registrar otra postulación */}
                  <button
                    onClick={() => {
                      setSubmitSuccess(false);
                      setNombre('');
                      setPaterno('');
                      setMaterno('');
                      setTelefono('');
                      setEmail('');
                      setCurp('');
                      setExperiencia('');
                      setCvFile(null);
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm inline-flex items-center justify-center gap-2"
                  >
                    <span>Registrar otra postulación</span>
                  </button>

                  {/* Volver a la bolsa pública */}
                  <Link
                    to="/vacantes"
                    className="w-full sm:w-auto px-5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all inline-flex items-center justify-center gap-2"
                  >
                    <Briefcase className="w-4 h-4 text-[#bc955c]" />
                    <span>Ver más vacantes en Chiapas</span>
                  </Link>
                </div>

                {/* Mensaje informativo */}
                <p className="text-xs text-center text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 leading-snug">
                  💡 Tu CV fue generado con los datos que registraste. ¡Guárdalo y compártelo con más empleadores!
                </p>
              </div>
            </div>
          </div>

          {/* Pie institucional */}
          <div className="text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold">Servicio Nacional de Empleo · Gobierno del Estado de Chiapas</p>
            <p className="text-[11px] text-slate-400">Todos los servicios de vinculación laboral son 100% gratuitos y transparentes.</p>
          </div>
        </div>
      </div>
    );
  }

  // PANTALLA PRINCIPAL: OFERTA + FORMULARIO TIPO GOOGLE FORMS
  return (
    <div className="min-h-screen bg-slate-100 py-6 sm:py-10 px-3 sm:px-6 text-left">
      <div className="max-w-3xl mx-auto space-y-6">

        <div className="flex items-center justify-between">
          <Link
            to="/vacantes"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#235b4e] hover:text-[#1a473d] bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Explorar todas las vacantes en Chiapas</span>
          </Link>
          <Link
            to="/publicar-oferta"
            className="text-xs font-bold text-slate-600 hover:text-[#235b4e] transition-colors hidden sm:inline-block"
          >
            ¿Eres empresa? Publica gratis →
          </Link>
        </div>

        {/* 1. CABECERA INSTITUCIONAL ESTILO GOBIERNO / FORMULARIO */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-[#235b4e] via-[#1b473c] to-[#bc955c] p-6 sm:p-8 text-white relative">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-200 block">
                  Gobierno del Estado de Chiapas
                </span>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Servicio Nacional de Empleo Chiapas
                </h1>
                <p className="text-xs sm:text-sm text-emerald-100 font-medium">
                  Bolsa Digital de Trabajo Oficial · Formulario de Postulación Abierta
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/20 self-start sm:self-center shrink-0">
                <span className="text-[9px] uppercase font-bold text-emerald-200 block font-mono">Folio SNE</span>
                <span className="text-sm font-black font-mono">#{vacante.cveVacante}</span>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 bg-emerald-50/50 border-b border-emerald-100/80 flex items-center gap-3 text-xs text-[#235b4e]">
            <ShieldCheck className="w-5 h-5 text-[#235b4e] shrink-0" />
            <p className="leading-snug">
              Esta vacante está validada y registrada ante el Servicio Nacional de Empleo. Tu postulación es <strong className="font-bold">gratuita y directa</strong>.
            </p>
          </div>
        </div>

        {/* 2. TARJETA DETALLE DE LA OFERTA LABORAL */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide bg-emerald-100 text-[#235b4e]">
                  Vacante Vigente
                </span>
                <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#bc955c]" />
                  {vacante.municipioNombre}, Chiapas
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                {vacante.puestoOfrecido}
              </h2>
              <p className="text-sm font-bold text-slate-600 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-400" />
                {vacante.empresaNombre}
              </p>
            </div>

            {/* Salario */}
            <div className="bg-rose-50/70 border border-rose-200 p-3 sm:p-4 rounded-xl shrink-0 text-left sm:text-right">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 block">
                Salario Mensual Ofrecido
              </span>
              <span className="text-2xl font-black text-[#9f2241]">
                {vacante.salario ? `$${Number(vacante.salario).toLocaleString()} MXN` : 'A convenir'}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {vacante.noPlazas} {vacante.noPlazas === 1 ? 'plaza disponible' : 'plazas disponibles'}
              </span>
            </div>
          </div>

          {/* Requisitos y condiciones rápidas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-[#235b4e]" /> Escolaridad Mínima
              </span>
              <span className="text-xs font-bold text-slate-800 mt-1 block">
                {vacante.escolaridadMinima}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#235b4e]" /> Días y Horarios
              </span>
              <span className="text-xs font-bold text-slate-800 mt-1 block">
                {vacante.diasLaboralesTipo || 'Jornada Completa'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#235b4e]" /> Prestaciones
              </span>
              <span className="text-xs font-bold text-slate-800 mt-1 block">
                {vacante.prestacionesLey === 1 ? 'De Ley y Superiores' : (vacante.otrasPrest || 'Prestaciones de Ley')}
              </span>
            </div>
          </div>

          {/* Actividades y Descripción */}
          {(vacante.actividades || vacante.resumenOferta) && (
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-[#235b4e]" /> Actividades y Responsabilidades del Puesto
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/50 p-4 rounded-xl border border-slate-200/60">
                {vacante.actividades || vacante.resumenOferta}
              </p>
            </div>
          )}

          {/* Habilidades y Competencias */}
          {(vacante.habilidades || vacante.competencias) && (
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                Habilidades y Conocimientos Deseados
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {vacante.habilidades || vacante.competencias}
              </p>
            </div>
          )}
        </div>

        {/* 3. FORMULARIO DE POSTULACIÓN TIPO GOOGLE FORMS */}
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Selector de Oferta Certificada (cuando entra por QR Genérico de Empresa) */}
          {empresaPublica && ofertasCertificadas.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border-t-4 border-[#bc955c] border-x border-b border-slate-200 p-6 sm:p-8 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#bc955c]" />
                  <span>Elige la Oferta Certificada a la que deseas postularte</span>
                  <span className="text-rose-500 text-sm">*</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  <strong>{empresaPublica.nombre}</strong> tiene {ofertasCertificadas.length} oferta(s) certificada(s) vigente(s). Selecciona la vacante de tu interés:
                </p>
              </div>

              <select
                required
                value={String(vacante?.cveVacante || '')}
                onChange={(e) => {
                  const chosen = ofertasCertificadas.find((o) => String(o.cveVacante) === e.target.value);
                  if (chosen) setVacante(chosen);
                }}
                className="w-full px-3.5 py-3 rounded-xl border-2 border-[#235b4e]/30 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm font-bold text-slate-800 bg-white outline-none cursor-pointer"
              >
                {ofertasCertificadas.map((o) => (
                  <option key={o.cveVacante} value={String(o.cveVacante)}>
                    #{o.cveVacante} · {o.puestoOfrecido} — {o.salario ? `$${Number(o.salario).toLocaleString()} MXN` : 'Salario a convenir'} ({o.municipioNombre || 'Chiapas'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Bloque 1: Datos Personales */}
          <div className="bg-white rounded-2xl shadow-sm border-t-4 border-[#235b4e] border-x border-b border-slate-200 p-6 sm:p-8 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                <span>1. Datos Personales de Contacto</span>
                <span className="text-rose-500 text-sm">*</span>
              </h3>
              <p className="text-xs text-slate-500">
                Ingresa tus datos para que el personal del Servicio Nacional de Empleo pueda comunicarse contigo.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nombre(s) */}
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Nombre(s) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Juan Carlos"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none"
                />
              </div>

              {/* Primer Apellido */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Primer Apellido (Paterno) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Gómez"
                  value={paterno}
                  onChange={(e) => setPaterno(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none"
                />
              </div>

              {/* Segundo Apellido */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Segundo Apellido (Materno) <span className="text-slate-400 font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Ej. Pérez"
                  value={materno}
                  onChange={(e) => setMaterno(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none"
                />
              </div>

              {/* Teléfono / WhatsApp */}
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Teléfono Celular o WhatsApp <span className="text-rose-500">*</span></span>
                  <span className="text-[10px] text-slate-400 font-normal">10 dígitos</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    required
                    maxLength={15}
                    placeholder="Ej. 961 123 4567"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none font-mono"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  A este número te llamaremos o enviaremos mensaje oficial del SNE.
                </p>
              </div>

              {/* Correo Electrónico */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Correo Electrónico <span className="text-slate-400 font-normal">(Opcional)</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    placeholder="correo@ejemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none"
                  />
                </div>
              </div>

              {/* CURP */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  CURP <span className="text-slate-400 font-normal">(Opcional, 18 caracteres)</span>
                </label>
                <input
                  type="text"
                  maxLength={18}
                  placeholder="ABCD123456HDFRRN01"
                  value={curp}
                  onChange={(e) => setCurp(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none uppercase font-mono"
                />
              </div>

              {/* Municipio */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Municipio donde radicas <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none bg-white"
                >
                  <option value="">-- Selecciona Municipio --</option>
                  {CHIAPAS_MUNICIPIOS.map((mun) => (
                    <option key={mun} value={mun}>{mun}</option>
                  ))}
                </select>
              </div>

              {/* Escolaridad */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Nivel de Escolaridad <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={escolaridad}
                  onChange={(e) => setEscolaridad(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none bg-white"
                >
                  <option value="">-- Selecciona Escolaridad --</option>
                  {ESCOLARIDADES.map((esc) => (
                    <option key={esc} value={esc}>{esc}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Bloque 2: Experiencia y Perfil */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                <span>2. Experiencia y Perfil Laboral</span>
                <span className="text-rose-500 text-sm">*</span>
              </h3>
              <p className="text-xs text-slate-500">
                Cuéntanos brevemente sobre tus trabajos anteriores, qué actividades sabes realizar o por qué te interesa este puesto.
              </p>
            </div>

            <div className="space-y-1">
              <textarea
                required
                rows={4}
                placeholder="Ej. He trabajado 2 años como dependiente de mostrador y cajero, atención al cliente y manejo de inventarios..."
                value={experiencia}
                onChange={(e) => setExperiencia(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e] text-xs sm:text-sm text-slate-800 transition-all outline-none leading-relaxed"
              />
            </div>
          </div>

          {/* Bloque 3: Adjuntar Currículum Vitae (Opcional) */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base sm:text-lg font-black text-slate-800">
                  3. Currículum Vitae (CV)
                </h3>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Opcional
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Si cuentas con tu CV en archivo digital (PDF, Word o fotografía), adjúntalo aquí para agilizar tu entrevista.
              </p>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              className="hidden"
            />

            {cvFile ? (
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 truncate">
                  <div className="p-2.5 bg-emerald-100 text-[#235b4e] rounded-lg shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-bold text-slate-800 block truncate">
                      {cvFile.name}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {(cvFile.size / 1024 / 1024).toFixed(2)} MB · Archivo listo para enviar
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition-colors cursor-pointer shrink-0"
                  title="Quitar archivo"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-6 sm:p-8 border-2 border-dashed border-slate-300 hover:border-[#235b4e] rounded-xl bg-slate-50/50 hover:bg-emerald-50/20 text-center transition-all cursor-pointer space-y-2 group"
              >
                <div className="w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-emerald-100 text-slate-400 group-hover:text-[#235b4e] flex items-center justify-center mx-auto transition-colors">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs sm:text-sm font-bold text-slate-700 block">
                    Haz clic aquí para seleccionar tu archivo de CV
                  </span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Formatos permitidos: PDF, Word (.docx) o imágenes JPG/PNG (Máximo 10 MB)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Mensajes de error al enviar */}
          {submitError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-snug font-medium">{submitError}</p>
            </div>
          )}

          {/* Botón de Envío */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-4 px-6 rounded-2xl text-white font-black text-sm uppercase tracking-wider transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer ${
                isSubmitting
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#235b4e] to-[#bc955c] hover:opacity-95'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Enviando tu postulación...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Enviar mi Postulación al Servicio Nacional de Empleo</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-slate-500 leading-snug">
              Al hacer clic en enviar, confirmas que la información proporcionada es verídica y aceptas ser contactado(a) por el personal del SNE Chiapas para seguimiento a esta oferta.
            </p>
          </div>
        </form>

        {/* Pie Institucional */}
        <div className="text-center text-xs text-slate-400 pt-6 pb-8 space-y-1">
          <p className="font-bold text-slate-500">Servicio Nacional de Empleo · Estado de Chiapas</p>
          <p className="text-[11px]">Sistema de Información de Vinculación Laboral (SIVILAB) · Todos los derechos reservados</p>
        </div>
      </div>
    </div>
  );
}
