import { IsString, IsOptional, IsNumber, IsNotEmpty } from 'class-validator';

export enum TipoMensaje {
    TEXTO = 'texto',
    IMAGEN = 'imagen',
    PLANTILLA = 'plantilla',
}

export class CreateWhatsappDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido' })
    session?: string;

    @IsOptional()
    @IsNumber({}, { message: 'El código de país debe ser un número válido' })
    cod?: number = 591; // Por defecto Bolivia

    @IsNotEmpty({ message: 'El número de WhatsApp es obligatorio' })
    @IsString({ message: 'El número de WhatsApp debe ser texto' })
    numero: string; // Número sin @c.us, ej: "70000000" o "59170000000"

    @IsNotEmpty({ message: 'El mensaje no puede estar vacío' })
    @IsString({ message: 'El mensaje debe ser un texto válido' })
    mensaje: string; // Texto o URL de imagen según tipo
}
