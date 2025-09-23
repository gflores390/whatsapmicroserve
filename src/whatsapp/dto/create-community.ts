import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CrearComunidadDto {

    @ApiProperty({
        default: 'psg-session',
        description: 'Nombre de la sesión de WhatsApp.',
        example: 'psg-session-01',
        required: false,
    })
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;


    @ApiProperty({
        description: 'Nombre de la comunidad de WhatsApp a crear.',
        example: 'Comunidad de Prueba',
        required: true,
    })
    @IsNotEmpty({ message: 'El nombre de la comunidad es obligatorio.' })
    @IsString({ message: 'El nombre de la comunidad debe ser texto válido.' })
    nombreComunidad: string;

    @ApiProperty({
        description: 'Descripción de la comunidad (opcional).',
        example: 'Posgrado De La Universidad Pública De El Alto',
        required: false,
    })
    @IsOptional()
    @IsString({ message: 'La descripción debe ser texto válido.' })
    descripcion: string = 'Posgrado De La Universidad Pública De El Alto';

    @ApiProperty({
        description: 'IDs de los grupos que formarán parte de la comunidad.',
        example: ['1234567890-0987654321@g.us', '1234567890-0987654322@g.us'],
        required: true,
    })
    @IsArray({ message: 'Los grupos deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un grupo.' })
    groupsIds: string[];

}

export class DesactivaComunidadDto {
    @ApiProperty({
        default: 'psg-session',
        example: 'psg-session-01',
        description: 'Nombre de la sesión de WhatsApp.',
        required: false,
    })
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @ApiProperty({
        description: 'ID de la comunidad de WhatsApp a desactivar.',
        example: '1234567890-0987654321@g.us',
        required: true,
    })
    @IsNotEmpty({ message: 'El ID de la comunidad es obligatorio.' })
    @IsString({ message: 'El ID de la comunidad debe ser texto válido.' })
    communityId: string;
}