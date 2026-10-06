-- Agregar nuevo origen de prospecto: Vía Telefónica
IF NOT EXISTS (SELECT 1 FROM Cat_OrigenProspecto WHERE Descripcion = 'Vía Telefónica')
BEGIN
    INSERT INTO Cat_OrigenProspecto (Descripcion) VALUES ('Vía Telefónica');
END
GO
