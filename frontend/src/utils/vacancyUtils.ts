export const parseVacancyToForm = (v: any) => {
    let conocimientosText = '';
    let competenciasList: string[] = v.competenciasList || [];
    let habilidadesList: string[] = [];

    if (v.habilidades) {
      const parts = v.habilidades.split('\n\n');
      for (const part of parts) {
        if (part.startsWith('Competencias: ')) {
          if (!competenciasList || competenciasList.length === 0) {
            competenciasList = part.replace('Competencias: ', '').split(', ').map((s: string) => s.trim()).filter(Boolean);
          }
        } else if (part.startsWith('Habilidades: ')) {
          habilidadesList = part.replace('Habilidades: ', '').split(', ').map((s: string) => s.trim()).filter(Boolean);
        } else if (part.startsWith('Conocimiento y Habilidades:\n')) {
          conocimientosText = (conocimientosText ? conocimientosText + '\n\n' : '') + part.replace('Conocimiento y Habilidades:\n', '');
        } else if (part.startsWith('Prestaciones:\n') || part.startsWith('Observaciones:\n')) {
          // ignorar encabezados antiguos
        } else {
          conocimientosText = (conocimientosText ? conocimientosText + '\n\n' : '') + part;
        }
      }
    }

    let parsedHorarioDe = '09:00';
    let parsedHorarioA = '18:00';
    const horarioStr = v.horarioEntrevista || v.horarioEntr || '';
    if (horarioStr.includes(' - ')) {
      const partsH = horarioStr.split(' - ');
      if (partsH.length === 2) {
        parsedHorarioDe = partsH[0].trim();
        parsedHorarioA = partsH[1].trim();
      }
    }

    let parsedDiasSeleccionados: string[] = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const diasStr = v.diasEntrevista || v.diaEntr || '';
    if (diasStr) {
      parsedDiasSeleccionados = diasStr.split(', ').map((s: string) => s.trim()).filter(Boolean);
    }

    let parsedDiasTipo = v.diasLaboralesTipo;
    if (!parsedDiasTipo) {
      if (parsedDiasSeleccionados.length === 7) parsedDiasTipo = 'Todos los días';
      else if (parsedDiasSeleccionados.length === 5 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].every(d => parsedDiasSeleccionados.includes(d))) parsedDiasTipo = 'Lunes a Viernes';
      else if (parsedDiasSeleccionados.length === 6 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].every(d => parsedDiasSeleccionados.includes(d))) parsedDiasTipo = 'Lunes a Sábado';
      else parsedDiasTipo = 'Sólo algunos días';
    }

    const inferred = (v.puestoOfrecido ? (() => {
      const p = (v.puestoOfrecido || '').toUpperCase();
      if (/PARRILLERO|COCIN|CHEF|MESER|BARTENDER|ALIMENTO|REPOSTER|HOTEL|TURISMO|CAMARER/.test(p)) {
        return { idClasificacion: 14, idOcup: 124 };
      }
      if (/VENTA|PROMOTOR|CAJER|ASESOR COMERCIAL|EJECUTIVO DE VENTAS|MOSTRADOR/.test(p)) {
        return { idClasificacion: 19, idOcup: 147 };
      }
      if (/ADMINISTR|SECRETAR|RECEPCION|ASISTENTE|OFICINA/.test(p)) {
        return { idClasificacion: 1, idOcup: 1 };
      }
      if (/CHOFER|CONDUCTOR|REPARTIDOR|LOGISTIC|BODEGA|ALMACEN/.test(p)) {
        return { idClasificacion: 21, idOcup: 140 };
      }
      if (/LIMPIEZA|MANTENIMIENTO|VIGILANTE|SEGURIDAD|CONSERJE|INTENDEN|OFICIOS/.test(p)) {
        return { idClasificacion: 27, idOcup: 155 };
      }
      if (/SISTEMAS|PROGRAMAD|DESARROLLAD|TECNOLOG|INFORMATIC|SOPORTE/.test(p)) {
        return { idClasificacion: 24, idOcup: 152 };
      }
      if (/CONTAD|AUDITOR|FINANZ/.test(p)) {
        return { idClasificacion: 8, idOcup: 50 };
      }
      return { idClasificacion: 27, idOcup: 155 };
    })() : { idClasificacion: 27, idOcup: 155 });

    const finalClasif = Number(v.idClasificacionOcupacion || v.cveClasificacionOcupacion) || inferred.idClasificacion;
    const finalOcup = Number(v.idOcupacion || v.cveOcupacion) || inferred.idOcup;

    const jornadaFromMods = (v.modalidades || []).find((m: string) =>
      ['Tiempo completo', 'Medio tiempo', 'Fines de semana', 'Teletrabajo', 'Modalidad mixta'].some(j => m.startsWith(j))
    );
    const parsedJornadaLaboral = jornadaFromMods
      ? (jornadaFromMods.startsWith('Modalidad mixta') ? 'Modalidad mixta (presencial y teletrabajo)' : jornadaFromMods)
      : (v.jornadaLaboral || 'Tiempo completo');

    return {
      id: v.id || v.cveVacante,
      cveVacante: v.id || v.cveVacante,
      puestoOfrecido: v.puestoOfrecido || '',
      idClasificacionOcupacion: finalClasif,
      idOcupacion: finalOcup,
      noPlazas: v.noPlazas || 1,
      maxPostulaciones: v.maxPostulaciones && Number(v.maxPostulaciones) > 0 ? Number(v.maxPostulaciones) : '',
      salario: v.salario || 0,
      idEscolaridadMin: v.cveEscolaridadMin || 2,
      idEscolaridadMax: v.cveEscolaridadMax || 5,
      edadMin: v.edadMin || 18,
      edadMax: v.edadMax || 60,
      idMunicipio: v.cveMunicipio || 1,
      idEstado: v.cveEstado || 30,
      horarioDe: parsedHorarioDe,
      horarioA: parsedHorarioA,
      diasLaboralesTipo: parsedDiasTipo,
      diasSeleccionados: parsedDiasSeleccionados,
      aclaracionesHorario: v.aclaracionesHorario || '',
      habilidades: conocimientosText || v.habilidades || v.competencias || (v.puestoOfrecido ? `Conocimientos técnicos y destrezas para el desempeño de ${v.puestoOfrecido}.` : ''),
      competencias: competenciasList,
      competenciasList: competenciasList,
      habilidadesList: habilidadesList,
      constanciaDocumento: v.constanciaDocumento || v.documentoAcredita || 'No cuenta con constancia',
      idiomasList: Array.isArray(v.idiomas)
        ? v.idiomas.map((i: any, idx: number) => ({
            id: i.id || Date.now() + idx,
            idioma: i.idioma || '',
            nivel: i.nivel || '',
            certificacion: i.certificacion || '',
            urlCertificacion: i.urlCertificacion || ''
          }))
        : [],
      modalidades: v.modalidades || ['Presencial'],

      fechaRegistro: v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      folioSilap: v.folioSilap || v.folioSIISNE || v.noVacante || '',
      tipoVacante: v.tipoVacante || 'Normal',
      tipoContrato: v.tipoContrato || 'Permanente',
      turnoLaboral: v.turnoLaboral || 'Matutino',
      causaOrigen: v.causaOrigen || 'Reposición de Personal',
      horarioDeCompleto: parsedHorarioDe,
      horarioACompleto: parsedHorarioA,
      edoCivil: v.edoCivil || 'Indistinto',
      genero: v.genero || 'Indistinto',
      licenciaManejo: (!v.licenciaManejo || v.licenciaManejo === 'Ninguna') ? 'No requerida' : v.licenciaManejo,
      jornadaLaboral: parsedJornadaLaboral,
      cartilla: v.cartilla || 'No requerida',
      disponibilidadViajar: v.modalidades?.includes('Disponibilidad para Viajar') || false,
      disponibilidadRadicarFuera: v.modalidades?.includes('Disponibilidad para Radicar Fuera') || false,
      licenciaMotociclista: v.modalidades?.includes('Licencia de Motociclista') || false,
      pasaporte: v.modalidades?.includes('Pasaporte') || false,
      describeOferta: v.resumenOferta || v.describeOferta || (v.actividades ? v.actividades.substring(0, 300) : `Puesto de ${v.puestoOfrecido || 'colaborador'} con funciones operativas en la empresa.`),
      actividadesRealizar: v.actividadesRealizar || v.actividades || `Realizar las funciones y tareas encomendadas para el puesto de ${v.puestoOfrecido || 'colaborador'}.`,
      otrasPrestaciones: v.otrasPrestaciones || '',
      vigencia: v.vigencia || (v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
      estatus: v.estatus || 1,
      experienciaAños: v.experienciaAños || 'Sin experiencia',
      experienciaPuesto: v.experienciaPuesto || 'Ninguna / Prácticas',
      comoEnteroSne: v.comoEnteroSne || 'Redes Sociales',
      discapacidades: v.discapacidades || [],
      tipoDiscapacidadSeleccionada: 'Ninguna',
      observacionDiscapacidad: v.observacionDiscapacidad || '',
      observaciones: v.observaciones || '',

      prestacionesLey: v.prestacionesLey !== undefined ? v.prestacionesLey : true,
      capacitacionEntrenamiento: v.capacitacionEntrenamiento !== undefined ? v.capacitacionEntrenamiento : false,
      posibilidadesPlanta: v.posibilidadesPlanta !== undefined ? v.posibilidadesPlanta : false,
      posibilidadesPromocion: v.posibilidadesPromocion !== undefined ? v.posibilidadesPromocion : false,

      ubicacionCP: v.cpUbicacion ? String(v.cpUbicacion) : '',
      ubicacionEstado: v.cveEstado || 30,
      ubicacionMunicipio: v.cveMunicipio || 1,
      ubicacionEstadoNombre: v.cveEstado === 7 ? 'Chiapas' : (v.cveEstado === 30 ? 'Veracruz' : ''),
      ubicacionMunicipioNombre: v.municipio?.nombre || '',
      ubicacionColonia: v.ubicacionColonia || v.colonia || 'Centro',
      ubicacionCalleNum: v.ubicacionCalleNum || v.direccion || '',
      ubicacionNuevaColonia: '',
      isNuevaColoniaChecked: false,
      ubicacionLocalidad: v.cveLocalidad || null,

      empresaNombre: v.empresa?.nombre || '',
      empresaTelefono: v.empresa?.telefono || '',
      empresaDireccion: v.empresa?.direccion || '',
      solicitaNombre: v.solicitaNombre || v.empresa?.psServicio || '',
      solicitaPuesto: v.solicitaPuesto || v.empresa?.puestoPSS || '',
      entrevistaNombre: v.entrevistaNombre || v.empresa?.entrevistador || '',
      entrevistaPuesto: v.entrevistaPuesto || v.empresa?.puestoEntr || '',
      horarioEntrevista: `${parsedHorarioDe} - ${parsedHorarioA}`,
      diasEntrevista: parsedDiasSeleccionados.join(', '),
      ubicacionTelefono: v.ubicacionTelefono || v.empresa?.telefono || '',
      ubicacionCorreo: v.ubicacionCorreo || v.empresa?.email || ''
    };
};

export interface LicenciaManejoOption {
  id: number;
  descripcion: string;
  grupo: 'General' | 'Locales / Estatales' | 'Federales (SICT)';
}

export const LICENCIAS_MANEJO_MEXICO: LicenciaManejoOption[] = [
  { id: 3, descripcion: 'Ninguna', grupo: 'General' },
  { id: 2, descripcion: 'Estatal', grupo: 'Locales / Estatales' },
  { id: 4, descripcion: 'Automovilista (Particular / Tipo A)', grupo: 'Locales / Estatales' },
  { id: 5, descripcion: 'Motociclista (Tipo M / D)', grupo: 'Locales / Estatales' },
  { id: 6, descripcion: 'Chofer Particular', grupo: 'Locales / Estatales' },
  { id: 7, descripcion: 'Chofer Servicio Público / Transporte (Tipo B)', grupo: 'Locales / Estatales' },
  { id: 8, descripcion: 'Chofer de Carga Local (Tipo C)', grupo: 'Locales / Estatales' },
  { id: 9, descripcion: 'Permiso Provisional (Menor de Edad)', grupo: 'Locales / Estatales' },
  { id: 1, descripcion: 'Federal', grupo: 'Federales (SICT)' },
  { id: 10, descripcion: 'Federal Tipo A (Pasajeros y Privado)', grupo: 'Federales (SICT)' },
  { id: 11, descripcion: 'Federal Tipo B (Carga General y Especializada)', grupo: 'Federales (SICT)' },
  { id: 12, descripcion: 'Federal Tipo C (2 o más Ejes, sin Mat. Pel.)', grupo: 'Federales (SICT)' },
  { id: 13, descripcion: 'Federal Tipo D (Turismo / Chofer-Guía)', grupo: 'Federales (SICT)' },
  { id: 14, descripcion: 'Federal Tipo E (Mat. Peligrosos / Doble Art.)', grupo: 'Federales (SICT)' },
  { id: 15, descripcion: 'Federal Tipo F (Puertos y Aeropuertos)', grupo: 'Federales (SICT)' },
  { id: 16, descripcion: 'Federal Internacional', grupo: 'Federales (SICT)' },
];

export const isOfertaVerificadaBuet = (v: any): boolean =>
  Boolean(v?.publicarBUE || v?.PublicarBUE || Number(v?.estatus ?? v?.Estatus) === 8);

export const isOfertaCertificada = (v: any): boolean => {
  const est = Number(v?.estatus ?? v?.Estatus ?? 1);
  return Boolean(v?.publicarBUE || v?.PublicarBUE || est === 8 || est === 7 || est === 9);
};

export const isCandidatoVerificadoBuet = (c: any): boolean =>
  Boolean(c?.publicarBUE || c?.PublicarBUE);

export const getCanalizacionBuetError = (vacante: any, candidato: any): string | null => {
  const ofertaOk = isOfertaCertificada(vacante);
  const candidatoOk = isCandidatoVerificadoBuet(candidato);
  if (!ofertaOk && !candidatoOk) {
    return 'No se puede canalizar o postular: la oferta debe tener certificación (BUET, Solo Colocación o Bolsa Interna) y el candidato debe contar con certificado BUET.';
  }
  if (!ofertaOk) {
    return 'No se puede canalizar o postular: la oferta debe contar con certificación (BUET, Solo Colocación o Bolsa Interna).';
  }
  if (!candidatoOk) {
    return 'No se puede canalizar o postular: el candidato debe contar con el certificado BUET.';
  }
  return null;
};

const parseBuzonJsonPayload = (item: any): any => {
  let raw: any = {};
  try {
    raw = typeof item?.jsonData === 'string' ? JSON.parse(item.jsonData) : (item?.jsonData || {});
  } catch {
    raw = {};
  }
  return raw?.payload && typeof raw.payload === 'object' ? raw.payload : raw;
};

export const mapBuetVacanteToForm = (
  item: any,
  empresasList: any[] = [],
  buzonItems: any[] = []
): any => {
  const p = parseBuzonJsonPayload(item);
  const todayStr = new Date().toISOString().split('T')[0];
  const defaultVigencia = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const empresaUuid = String(p.empresa_id || '').trim().toLowerCase();
  let matchedEmpresa = empresaUuid
    ? empresasList.find((e: any) => String(e?.noEmpresa || '').trim().toLowerCase() === empresaUuid)
    : undefined;

  if (!matchedEmpresa && empresaUuid && buzonItems.length > 0) {
    const buzonEmp = buzonItems.find((b: any) => {
      if ((b?.tipoEntidad || '').toUpperCase() !== 'EMPRESA') return false;
      const bp = parseBuzonJsonPayload(b);
      return String(bp?.id || b?.entidadIdOrigen || '').trim().toLowerCase() === empresaUuid;
    });
    if (buzonEmp) {
      const bp = parseBuzonJsonPayload(buzonEmp);
      const bueStr = buzonEmp.idBue ? String(buzonEmp.idBue) : '';
      const rfcStr = String(bp?.rfc || '').trim().toUpperCase();
      matchedEmpresa = empresasList.find((e: any) =>
        (bueStr && String(e?.folioSIISNE || '').trim() === bueStr) ||
        (rfcStr && String(e?.rfc || '').trim().toUpperCase() === rfcStr)
      );
    }
  }

  const habilidadesArr = Array.isArray(p.habilidades_json)
    ? p.habilidades_json.map((h: any) => h?.nombre || h?.tipo || h?.area_tecnica || '').filter(Boolean)
    : [];

  const competenciasArr = Array.isArray(p.competencias_json)
    ? p.competencias_json.map((c: any) => (typeof c === 'string' ? c : c?.nombre || '')).filter(Boolean)
    : [];

  return {
    puestoOfrecido: p.puesto_nombre || p.titulo || p.puesto || item?.referencia || '',
    idClasificacionOcupacion: Number(p.clasificacion_ocupacion_id || p.cveClasificacionOcupacion || 0),
    idOcupacion: Number(p.ocupacion_id || p.cveOcupacion || 2281),
    noPlazas: Number(p.plaza_disponible ?? p.numero_plazas ?? 1),
    salario: Number(p.salario_mensual ?? p.salario ?? 0),
    idEscolaridadMin: Number(p.escolaridad_min_id || p.escolaridad_id || 5),
    idEscolaridadMax: Number(p.escolaridad_max_id || p.escolaridad_id || 5),
    edadMin: Number(p.edad_minima ?? 18),
    edadMax: Number(p.edad_maxima ?? 65),
    idMunicipio: Number(p.municipio_id || p.cveMunicipio || 1),
    idEstado: Number(p.estado_id || p.cveEstado || 7),
    horarioDe: p.horario_de || '09:00',
    horarioA: p.horario_a || '18:00',
    diasLaboralesTipo: p.dias_laborales || 'Lunes a Viernes',
    diasSeleccionados: Array.isArray(p.dias_seleccionados) && p.dias_seleccionados.length > 0
      ? p.dias_seleccionados
      : ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
    aclaracionesHorario: p.aclaraciones_horario || '',
    habilidades: p.otros_requisitos || p.habilidades || '',
    competenciasList: competenciasArr,
    habilidadesList: habilidadesArr,
    modalidades: Array.isArray(p.modalidades) && p.modalidades.length > 0 ? p.modalidades : ['Presencial'],

    fechaRegistro: p.fecha_registro ? String(p.fecha_registro).split('T')[0] : todayStr,
    folioSilap: p.folio || p.id || (item?.idBue ? String(item.idBue) : ''),
    tipoVacante: p.tipo_vacante || 'Normal',
    tipoContrato: p.tipo_contrato || 'Planta',
    turnoLaboral: p.turno_laboral || 'Matutino',
    causaOrigen: p.causa_origen || 'BUET / Interoperabilidad',
    horarioDeCompleto: p.horario_de || '09:00',
    horarioACompleto: p.horario_a || '18:00',
    edoCivil: p.edo_civil || 'Indistinto',
    genero: p.genero || 'Indistinto',
    licenciaManejo: p.licencia_manejo || 'No requerida',
    cartilla: p.cartilla || 'No requerida',
    disponibilidadViajar: Boolean(p.disponibilidad_viajar),
    disponibilidadRadicarFuera: Boolean(p.disponibilidad_radicar),
    licenciaMotociclista: false,
    pasaporte: false,
    describeOferta: p.descripcion_act || p.descripcion || '',
    actividadesRealizar: p.descripcion_act || p.funciones || p.descripcion || '',
    otrasPrestaciones: p.otras_prestaciones || '',
    vigencia: p.fecha_vigencia ? String(p.fecha_vigencia).split('T')[0] : defaultVigencia,
    estatus: 1,
    experienciaAños: p.experiencia_anios ? `${p.experiencia_anios} año(s)` : (p.experiencia || 'Sin experiencia'),
    experienciaPuesto: p.experiencia_puesto || 'Ninguna',
    comoEnteroSne: 'Buzón BUET',
    discapacidades: p.discapacitados ? [p.tipo_discapacidad || 'General'] : [],
    tipoDiscapacidadSeleccionada: 'Ninguna',
    observaciones: p.otros_requisitos || p.observaciones || '',

    prestacionesLey: p.prestaciones_ley !== undefined ? Boolean(p.prestaciones_ley) : true,
    capacitacionEntrenamiento: Boolean(p.capacitacion),
    posibilidadesPlanta: Boolean(p.posibilidades_planta),
    posibilidadesPromocion: Boolean(p.posibilidades_promocion),

    ubicacionCP: p.codigo_postal ? String(p.codigo_postal) : (p.cp ? String(p.cp) : (matchedEmpresa?.codigoPostal ? String(matchedEmpresa.codigoPostal) : '')),
    ubicacionEstado: Number(p.estado_id || matchedEmpresa?.cveEstados || 7),
    ubicacionMunicipio: Number(p.municipio_id || matchedEmpresa?.cveMunicipios || 1),
    ubicacionEstadoNombre: p.estado_nombre || 'Chiapas',
    ubicacionMunicipioNombre: p.municipio_nombre || '',
    ubicacionColonia: p.colonia || 'Centro',
    ubicacionCalleNum: p.direccion || p.calle || matchedEmpresa?.direccion || '',
    ubicacionNuevaColonia: '',
    isNuevaColoniaChecked: false,
    ubicacionLocalidad: p.localidad_id || matchedEmpresa?.cveLocalidad || null,

    empresaNombre: matchedEmpresa?.nombre || p.empresa_nombre || p.empresa || (p.empresa_id ? `Empresa BUET (${p.empresa_id})` : ''),
    empresaTelefono: matchedEmpresa?.telefono || p.telefono_contacto || p.telefono || '',
    empresaDireccion: matchedEmpresa?.direccion || p.direccion || '',
    solicitaNombre: matchedEmpresa?.psServicio || p.contacto_nombre || '',
    solicitaPuesto: matchedEmpresa?.puestoPSS || p.contacto_puesto || '',
    entrevistaNombre: matchedEmpresa?.entrevistador || matchedEmpresa?.psServicio || p.entrevistador || p.contacto_nombre || '',
    entrevistaPuesto: matchedEmpresa?.puestoEntr || matchedEmpresa?.puestoPSS || p.puesto_entrevistador || p.contacto_puesto || '',
    horarioEntrevista: matchedEmpresa?.horarioEntr || `${p.horario_de || '09:00'} - ${p.horario_a || '18:00'}`,
    diasEntrevista: matchedEmpresa?.diaEntr || p.dias_entrevista || 'Lunes a Viernes',
    ubicacionTelefono: matchedEmpresa?.telefono || p.telefono_contacto || p.telefono || '',
    ubicacionCorreo: matchedEmpresa?.email || p.email_contacto || p.email || ''
  };
};

export const mapBuetCandidatoToForms = (item: any) => {
  const p = parseBuzonJsonPayload(item);
  const fullName = [p.nombre, p.apellido_paterno || p.paterno, p.apellido_materno || p.materno]
    .filter(Boolean)
    .join(' ') || p.nombreCompleto || item?.referencia || 'Candidato BUET';

  const habilidadesTexto = Array.isArray(p.habilidades_json)
    ? p.habilidades_json
        .map((h: any) => `${h?.tipo || h?.area_tecnica || h?.nombre || 'Habilidad'}${h?.rango_experiencia ? ` (${h.rango_experiencia})` : ''}${h?.descripcion ? `: ${h.descripcion}` : ''}`)
        .join('\n')
    : (p.habilidades || p.conocimientos || '');

  const profileFormData = {
    id: 0,
    nombre: p.nombre || '',
    paterno: p.apellido_paterno || p.paterno || '',
    materno: p.apellido_materno || p.materno || '',
    curp: p.curp || '',
    rfc: p.rfc || '',
    nss: p.nss || '',
    email: p.email || '',
    telefono: p.telefono || '',
    fechanac: p.fecha_nacimiento ? String(p.fecha_nacimiento).split('T')[0] : '',
    edad: p.edad || '',
    cveSexo: p.sexo_id ?? 1,
    cveEdoCivil: p.estado_civil_id ?? 1,
    cveNacionalidad: p.nacionalidad_id ?? 1,
    cvePaisOrigen: p.pais_origen_id ?? 1,
    cveEstado: p.estado_id ?? 7,
    cveMunicipio: p.municipio_id ?? 1,
    cp: p.codigo_postal ? String(p.codigo_postal) : (p.cp ? String(p.cp) : ''),
    colonia: p.colonia || '',
    direccion: p.direccion_completa || p.direccion || p.calle || '',
    localizacion: p.localidad || '',
    cveEscolaridad: p.escolaridad_id ?? 5,
    cveCarreras: p.carrera_id ?? null,
    cveEscuela: p.escuela_id ?? null,
    otrosestudios: p.otros_estudios || '',
    dependientes: p.dependencia_economica ?? 0,
    ingresomensual: p.salario_pretendido ?? p.salario ?? '',
    observacionDiscapacidad: p.discapacidad ? (p.tipo_discapacidad || 'Sí') : '',
    folioSiisne: p.folio || (item?.idBue ? String(item.idBue) : ''),
    publicarBUE: true,
    solPuestoSol: p.puesto_deseado || p.puesto_sol || p.ocupacion_deseada || p.puesto || '',
    solSalario: p.salario_pretendido ?? p.salario ?? '',
    solConocimiento: habilidadesTexto,
    solViajar: p.disponibilidad_movilidad ? 1 : 0,
    solRadicar: p.disponibilidad_radicar ? 1 : 0,
    solExperiencia: p.experiencia_años ?? p.experiencia_anios ?? 0,
    solCveOcupacion: p.ocupacion_id ?? null,
    solCveClasificacionOcupacion: p.clasificacion_ocupacion_id ?? 0,
    solFechaDisponible: p.fecha_disponible ? String(p.fecha_disponible).split('T')[0] : new Date().toISOString().split('T')[0]
  };

  const solicitudPreview = {
    cveSolicitud: 0,
    estatus: 1,
    puestoSol: profileFormData.solPuestoSol || 'Por definir',
    conocimientoyHabilidades: habilidadesTexto,
    salario: profileFormData.solSalario,
    viajar: profileFormData.solViajar,
    radicar: profileFormData.solRadicar,
    cveTipoEmp: p.tipo_empleo_id ?? 1,
    cveExperiencia: p.experiencia_id ?? 1,
    cveOcupacion: profileFormData.solCveOcupacion,
    cveClasificacionOcupacion: profileFormData.solCveClasificacionOcupacion,
    fechaSolicitud: p.fecha_registro ? String(p.fecha_registro).split('T')[0] : new Date().toISOString().split('T')[0]
  };

  return { fullName, profileFormData, solicitudPreview };
};
