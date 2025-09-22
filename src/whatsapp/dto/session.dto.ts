import { IsBoolean, IsOptional, IsString } from "class-validator";

export class SessionDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @IsOptional()
    @IsBoolean({ message: 'El valor debe ser booleano.' })
    mostrarQr: boolean = false;
}