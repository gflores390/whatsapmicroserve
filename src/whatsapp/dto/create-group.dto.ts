import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString, IsNumber, IsBoolean } from 'class-validator';

export class CrearGrupoDto {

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
        default: 591,
        description: 'Código de país para los números de los participantes y administradores.',
        required: false,
    })
    @IsOptional()
    @IsNumber({}, { message: 'El código de país debe ser un número.' })
    codigoPais?: number = 591;

    @ApiProperty({
        description: 'Nombre del grupo de WhatsApp a crear.',
        example: 'Grupo de Prueba',
        required: true,
    })
    @IsNotEmpty({ message: 'El nombre del grupo es obligatorio.' })
    @IsString({ message: 'El nombre del grupo debe ser texto válido.' })
    nombreGrupo: string;

    @ApiProperty({
        description: 'Descripción del grupo (opcional).',
        example: 'Este es un grupo de prueba creado desde la API.',
        required: false,
    })
    @IsOptional()
    @IsString({ message: 'La descripción debe ser texto válido.' })
    descripcion?: string;

    @ApiProperty({
        description: 'Lista de números de teléfono de los participantes (sin código de país ni espacios).',
        example: ['71234567', '79876543'],
        required: true,
        isArray: true,
        type: [String],
    })
    @IsArray({ message: 'Los participantes deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un participante.' })
    participantes: string[];

    @ApiProperty({
        description: 'Lista de números de teléfono de los administradores (sin código de país ni espacios).',
        example: ['71234567'],
        required: true,
        isArray: true,
        type: [String],
    })
    @IsArray({ message: 'Los administradores deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un administrador.' })
    administradores: string[];

    @ApiProperty({
        description: 'Indica si el creador debe salir del grupo después de crearlo.',
        example: false,
        required: false,
        default: false,
    })
    @IsOptional()
    @IsBoolean({ message: 'El campo salir debe ser un valor booleano.' })
    salir?: boolean = false;
}

export class AgregarParticipantesDto {
    @ApiProperty({
        default: 'psg-session',
        example: 'psg-session-01',
        description: 'Nombre de la sesión de WhatsApp.',
        required: false,
    })
    @IsOptional()
    @IsString()
    sesion?: string;

    @ApiProperty({
        description: 'ID del grupo de WhatsApp al que se agregarán los participantes.',
        example: '1234567890-0987654321@g.us',
        required: true,
    })
    @IsNotEmpty()
    @IsString()
    idGrupo: string; // ID del grupo existente

    @ApiProperty({
        description: 'Lista de números de teléfono de los participantes a agregar (sin código de país ni espacios).',
        example: ['71234567', '79876543'],
        required: true,
        isArray: true,
        type: [String],
    })
    @IsArray()
    @IsNotEmpty()
    participantes: string[];

    @ApiProperty({
        description: 'Nombre del grupo (opcional, para cambiar el nombre del grupo).',
        example: 'Nuevo Nombre del Grupo',
        required: false,
    })
    @IsOptional()
    @IsString()
    nombreGrupo?: string;

    @ApiProperty({
        description: 'Descripción del grupo (opcional, para cambiar la descripción del grupo).',
        example: 'Nueva descripción del grupo.',
        required: false,
    })
    @IsOptional()
    @IsString()
    enlaceGrupo?: string;

    @ApiProperty({
        default: 591,
        description: 'Código de país para los números de los participantes.',
        required: false,
    })
    @IsOptional()
    @IsNumber()
    codigoPais?: number; // por defecto 591
}


export class PromoteParticipantDto {
    @ApiProperty({
        default: 'psg-session',
        example: 'psg-session-01',
        description: 'Nombre de la sesión de WhatsApp.',
        required: false,
    })
    @IsOptional()
    @IsString()
    sesion?: string;

    @ApiProperty({
        description: 'ID del grupo de WhatsApp donde se promoverá al participante.',
        example: '1234567890-0987654321@g.us',
        required: true,
    })
    @IsString()
    @IsNotEmpty()
    idGrupo: string;

    @ApiProperty({
        description: 'Número de teléfono del participante a promover (sin código de país ni espacios).',
        example: '71234567@g.us',
        required: true,
    })
    @IsString()
    @IsNotEmpty()
    participantId: string;
}