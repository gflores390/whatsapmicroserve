import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';

export class EnviarMensajeDto {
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
        default: 591,
        description: 'Código de país del número de destino.',
        required: false,
    })
    @IsOptional()
    @IsNumber({}, { message: 'El código de país debe ser un número.' })
    codigoPais?: number = 591; // por defecto Bolivia


    @ApiProperty({
        description: 'Número de teléfono del destinatario sin el código de país ni espacios.',
        example: '71234567',
        required: true,
    })
    @IsNotEmpty({ message: 'El número de destino es obligatorio.' })
    @IsString({ message: 'El número de destino debe ser texto.' })
    numeroDestino: string;

    @ApiProperty({
        description: 'Mensaje de texto a enviar.',
        example: 'Hola, este es un mensaje de prueba desde la API de WhatsApp.',
        required: true,
    })
    @IsNotEmpty({ message: 'El mensaje es obligatorio.' })
    @IsString({ message: 'El mensaje debe ser texto válido.' })
    mensaje: string;
}

export class EnviarMensajeGrupoDto {

    @ApiProperty({
        default: 'psg-session',
        description: 'Nombre de la sesión de WhatsApp.',
        required: false,
    })
    @IsOptional()
    @IsString()
    sesion?: string;

    @ApiProperty({
        description: 'ID del grupo de WhatsApp al que se enviará el mensaje.',
        example: '1234567890-0987654321@g.us',
        required: true,
    })
    @IsNotEmpty()
    @IsString()
    idGrupo: string;

    @ApiProperty({
        description: 'Mensaje de texto a enviar al grupo.',
        example: 'Hola a todos, este es un mensaje para el grupo.',
        required: true,
    })
    @IsNotEmpty()
    @IsString()
    mensaje: string;
}

