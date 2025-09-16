import { IsArray, IsNotEmpty, IsOptional, IsString, IsNumber, IsBoolean } from 'class-validator';

export class CrearGrupoDto {
    @IsOptional()
    @IsString({ message: 'La sesión debe ser un texto válido.' })
    sesion?: string;

    @IsOptional()
    @IsNumber({}, { message: 'El código de país debe ser un número.' })
    codigoPais?: number = 591; // por defecto Bolivia

    @IsNotEmpty({ message: 'El nombre del grupo es obligatorio.' })
    @IsString({ message: 'El nombre del grupo debe ser texto válido.' })
    nombreGrupo: string;

    @IsOptional()
    @IsString({ message: 'La descripción debe ser texto válido.' })
    descripcion?: string;

    @IsArray({ message: 'Los participantes deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un participante.' })
    participantes: string[];

    @IsArray({ message: 'Los administradores deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un administrador.' })
    administradores: string[];

    @IsOptional()
    @IsBoolean({ message: 'El campo salir debe ser un valor booleano.' })
    salir?: boolean = false;
}

export class AgregarParticipantesDto {
    @IsOptional()
    @IsString()
    sesion?: string;

    @IsNotEmpty()
    @IsString()
    idGrupo: string; // ID del grupo existente

    @IsArray()
    @IsNotEmpty()
    participantes: string[]; // números a agregar

    @IsOptional()
    @IsString()
    nombreGrupo?: string;

    @IsOptional()
    @IsString()
    enlaceGrupo?: string;

    @IsOptional()
    @IsNumber()
    codigoPais?: number; // por defecto 591
}


export class PromoteParticipantDto {
    @IsOptional()
    @IsString()
    sesion?: string;

    @IsString()
    @IsNotEmpty()
    idGrupo: string;

    @IsString()
    @IsNotEmpty()
    participantId: string;
}