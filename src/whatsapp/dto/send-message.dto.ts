import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';

export class EnviarMensajeDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @IsOptional()
    @IsNumber({}, { message: 'El código de país debe ser un número.' })
    codigoPais?: number = 591; // por defecto Bolivia

    @IsNotEmpty({ message: 'El número de destino es obligatorio.' })
    @IsString({ message: 'El número de destino debe ser texto.' })
    numeroDestino: string;

    @IsNotEmpty({ message: 'El mensaje es obligatorio.' })
    @IsString({ message: 'El mensaje debe ser texto válido.' })
    mensaje: string;
}

export class EnviarMensajeGrupoDto {
    @IsOptional()
    @IsString()
    sesion?: string;

    @IsNotEmpty()
    @IsString()
    idGrupo: string; // ID del grupo al que se enviará el mensaje

    @IsNotEmpty()
    @IsString()
    mensaje: string; // Mensaje a enviar
}

