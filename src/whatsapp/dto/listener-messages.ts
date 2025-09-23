import { IsBoolean, IsOptional, IsString } from "class-validator";

export class EscucharMensajesDto {
    @IsOptional()
    @IsString()
    sesion?: string;

    @IsOptional()
    @IsBoolean()
    contactos?: boolean = false;

    @IsOptional()
    @IsBoolean()
    grupos?: boolean = false;
}


export class ObtenerReporteDto {
    @IsOptional()
    @IsString()
    sesion?: string;

    @IsString()
    grupoId: string;

    @IsOptional()
    @IsString()
    fecha?: string; // "YYYY-MM-DD", por defecto hoy

    @IsOptional()
    @IsString()
    horaHasta?: string; // "HH:mm", opcional, por defecto hasta ahora
}
