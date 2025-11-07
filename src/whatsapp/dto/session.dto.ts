import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator";



export enum TipoSession {
    QR_CONSOLA = 'qr',
    QR_BASE64 = 'base64',
}
export class SessionDto {

    @ApiProperty({
        default: 'psg-session',
        description: 'Nombre de la sesión de WhatsApp.',
        required: false,
    })
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    session?: string;

    @ApiProperty({
        default: false,
        description: 'Indica si se debe mostrar el QR en la consola.',
        required: false,
    })
    // @IsOptional()
    // @IsBoolean({ message: 'El valor debe ser booleano.' })
    // mostrarQr: boolean = false;

    // @IsNotEmpty({ message: 'El tipo es obligatorio.' })
    @IsOptional()
    @IsString({ message: 'El tipo debe ser texto válido.' })
    tipo?: TipoSession;
}