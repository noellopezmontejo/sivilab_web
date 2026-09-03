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

    return {
      id: v.id || v.cveVacante,
      cveVacante: v.id || v.cveVacante,
      puestoOfrecido: v.puestoOfrecido || '',
      idOcupacion: v.cveOcupacion || 2281,
      noPlazas: v.noPlazas || 1,
      salario: v.salario || 0,
      idEscolaridadMin: v.cveEscolaridadMin || 5,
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
      habilidades: conocimientosText,
      competenciasList: competenciasList,
      habilidadesList: habilidadesList,
      modalidades: v.modalidades || ['Presencial'],

      fechaRegistro: v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      folioSilap: v.folioSilap || '',
      tipoVacante: v.tipoVacante || 'Normal',
      tipoContrato: v.tipoContrato || 'Planta',
      turnoLaboral: v.turnoLaboral || 'Matutino',
      causaOrigen: v.causaOrigen || 'Nueva Creación',
      horarioDeCompleto: parsedHorarioDe,
      horarioACompleto: parsedHorarioA,
      edoCivil: v.edoCivil || 'Indistinto',
      genero: v.genero || 'Indistinto',
      licenciaManejo: v.licenciaManejo || 'No requerida',
      cartilla: v.cartilla || 'No requerida',
      disponibilidadViajar: v.modalidades?.includes('Disponibilidad para Viajar') || false,
      disponibilidadRadicarFuera: v.modalidades?.includes('Disponibilidad para Radicar Fuera') || false,
      licenciaMotociclista: v.modalidades?.includes('Licencia de Motociclista') || false,
      pasaporte: v.modalidades?.includes('Pasaporte') || false,
      describeOferta: v.resumenOferta || v.describeOferta || '',
      actividadesRealizar: v.actividadesRealizar || v.actividades || '',
      otrasPrestaciones: v.otrasPrestaciones || '',
      vigencia: v.vigencia || (v.createdAt ? new Date(v.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
      estatus: v.estatus || 1,
      experienciaAños: v.experienciaAños || 'Sin experiencia',
      experienciaPuesto: v.experienciaPuesto || 'Ninguna',
      comoEnteroSne: v.comoEnteroSne || 'Redes Sociales',
      discapacidades: v.discapacidades || [],
      tipoDiscapacidadSeleccionada: 'Ninguna',
      observaciones: v.observaciones || '',

      prestacionesLey: v.prestacionesLey !== undefined ? v.prestacionesLey : true,
      capacitacionEntrenamiento: v.capacitacionEntrenamiento !== undefined ? v.capacitacionEntrenamiento : false,
      posibilidadesPlanta: v.posibilidadesPlanta !== undefined ? v.posibilidadesPlanta : false,
      posibilidadesPromocion: v.posibilidadesPromocion !== undefined ? v.posibilidadesPromocion : false,

      ubicacionCP: v.cpUbicacion ? String(v.cpUbicacion) : '',
      ubicacionEstado: v.cveEstado || 30,
      ubicacionMunicipio: v.cveMunicipio || 1,
      ubicacionEstadoNombre: v.cveEstado === 30 ? 'Veracruz' : '',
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
