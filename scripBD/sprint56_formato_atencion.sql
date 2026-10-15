-- ============================================================================
-- Sprint 56: Configuración del Formato de Atención Institucional
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM [dbo].[ConfiguracionSistema] WHERE [Clave] = 'FORMATO_ATENCION_PARRAFO')
BEGIN
    INSERT INTO [dbo].[ConfiguracionSistema] ([Clave], [Valor])
    VALUES (
        'FORMATO_ATENCION_PARRAFO', 
        N'El Servicio Nacional de Empleo Chiapas, a través de la Dirección de Vinculación Laboral y sus Unidades Regionales, hace constar que la persona buscadora de empleo señalada en el presente documento acudió a las instalaciones correspondientes para recibir atención, orientación ocupacional y seguimiento integral en su vinculación e inserción al mercado laboral formal, de conformidad con los lineamientos institucionales y normatividad vigente.'
    );
END
ELSE
BEGIN
    UPDATE [dbo].[ConfiguracionSistema]
    SET [Valor] = N'El Servicio Nacional de Empleo Chiapas, a través de la Dirección de Vinculación Laboral y sus Unidades Regionales, hace constar que la persona buscadora de empleo señalada en el presente documento acudió a las instalaciones correspondientes para recibir atención, orientación ocupacional y seguimiento integral en su vinculación e inserción al mercado laboral formal, de conformidad con los lineamientos institucionales y normatividad vigente.'
    WHERE [Clave] = 'FORMATO_ATENCION_PARRAFO';
    PRINT 'FORMATO_ATENCION_PARRAFO actualizado en ConfiguracionSistema.';
END
GO
