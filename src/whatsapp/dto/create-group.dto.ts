import { IsArray, IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';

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

    @IsArray({ message: 'Los participantes deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un participante.' })
    participantes: string[];

    @IsArray({ message: 'Los administradores deben ser un arreglo.' })
    @IsNotEmpty({ message: 'Debe haber al menos un administrador.' })
    administradores: string[];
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
    @IsNumber()
    codigoPais?: number; // por defecto 591
}


export class PromoteParticipantDto {
    @IsString()
    @IsNotEmpty()
    idGrupo: string;

    @IsString()
    @IsNotEmpty()
    participantId: string;
}