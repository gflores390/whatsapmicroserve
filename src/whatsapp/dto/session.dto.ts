import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString } from "class-validator";

export class SessionDto {

    @ApiProperty({
        default: 'psg-session',
        description: 'Nombre de la sesión de WhatsApp.',
        required: false,
    })
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @ApiProperty({
        default: false,
        description: 'Indica si se debe mostrar el QR en la consola.',
        required: false,
    })
    @IsOptional()
    @IsBoolean({ message: 'El valor debe ser booleano.' })
    mostrarQr: boolean = false;
}