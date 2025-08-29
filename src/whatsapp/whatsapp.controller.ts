import { Controller, Post, Body, Param, Get, Query } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { AgregarParticipantesDto, CrearGrupoDto, PromoteParticipantDto } from './dto/create-group.dto';
import { EnviarArchivoDto } from './dto/send-file.dto';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) { }

  @Post('iniciar-sesion')
  async iniciarSesion(@Body('sesion') sesion?: string) {
    const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    await this.whatsappService.iniciarSesion(sesionReal, true);
    return { exito: true, mensaje: `Sesión ${sesionReal} iniciada` };
  }

  @Post('cerrar-sesion')
  async cerrarSesion(@Body('sesion') sesion?: string) {
    const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    return this.whatsappService.cerrarSesion(sesionReal);
  }

  @Get('verificar-sesion')
  async verificarSesion(@Query('sesion') sesion?: string) {
    const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    return this.whatsappService.verificarSesion(sesionReal);
  }

  @Post('enviar-mensaje')
  async enviarMensaje(@Body() dto: EnviarMensajeDto) {
    // No necesitamos undefined porque el service maneja por defecto
    return this.whatsappService.enviarMensaje(dto);
  }

  @Post('enviar-archivo')
  async enviarArchivo(@Body() dto: EnviarArchivoDto) {
    return this.whatsappService.enviarArchivo(dto);
  }

  @Post('crear-grupo')
  async crearGrupo(@Body() dto: CrearGrupoDto) {
    return this.whatsappService.crearGrupo(dto);
  }

  @Post('agregar-participantes')
  async agregarParticipantes(@Body() dto: AgregarParticipantesDto) {
    return this.whatsappService.agregarParticipantes(dto);
  }

  @Get('buscar-grupo/:nombre')
  async buscarGrupo(@Param('nombre') nombre: string, @Query('sesion') sesion?: string) {
    const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    const grupo = await this.whatsappService.buscarGrupoPorNombre(sesionReal, nombre);
    if (!grupo) return { exito: false, mensaje: 'Grupo no encontrado' };
    return { exito: true, grupo };
  }

  @Post('enviar-mensaje-grupo')
  async enviarMensajeAGrupo(@Body() dto: EnviarMensajeGrupoDto) {
    // Validación básica adicional (opcional, porque class-validator ya puede validar)
    if (!dto.idGrupo || !dto.mensaje) {
      return { exito: false, mensaje: 'El id del grupo y el mensaje son obligatorios' };
    }

    return this.whatsappService.enviarMensajeAGrupo(dto);
  }

  /** 🔹 Promover participante a administrador */
  @Post('promote-participant')
  async promoverParticipante(@Body() dto: PromoteParticipantDto) {
    return this.whatsappService.promoverParticipante(dto);
  }
}
