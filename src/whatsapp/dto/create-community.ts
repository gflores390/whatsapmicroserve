import { IsArray, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CrearComunidadDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @IsNotEmpty({ message: 'El nombre de la comunidad es obligatorio.' })
    @IsString({ message: 'El nombre de la comunidad debe ser texto válido.' })
    nombreComunidad: string;

    @IsOptional()
    @IsString({ message: 'La descripción debe ser texto válido.' })
    descripcion: string = 'Posgrado De La Universidad Pública De El Alto';

    @IsArray({ message: 'Los grupos deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un grupo.' })
    groupsIds: string[];

}

export class DesactivaComunidadDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @IsNotEmpty({ message: 'El ID de la comunidad es obligatorio.' })
    @IsString({ message: 'El ID de la comunidad debe ser texto válido.' })
    communityId: string;
}