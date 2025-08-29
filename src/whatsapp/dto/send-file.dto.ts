import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class EnviarArchivoDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @IsNotEmpty({ message: 'El número de destino es obligatorio.' })
    @IsString({ message: 'El número de destino debe ser texto.' })
    numeroDestino: string;

    @IsNotEmpty({ message: 'La URL o ruta del archivo es obligatoria.' })
    @IsString({ message: 'El archivo debe ser un texto válido (URL o ruta).' })
    urlArchivo: string;

    @IsOptional()
    @IsString({ message: 'El título o descripción debe ser texto válido.' })
    descripcion?: string;
}
