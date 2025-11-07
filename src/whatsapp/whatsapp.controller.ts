import { Controller, Post, Body, Get, Res, HttpStatus, Param, Query } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { ApiResponse } from '@nestjs/swagger';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { ResponseStatus } from 'src/common/response';
import { SessionDto } from './dto/session.dto';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) { }


  @Post('iniciar-sesion-qr')
  @ApiResponse({
    status: 200,
    description: 'QR generado para la sesión y mantenida activa'
  })
  async generarQrMultiple(@Res() res, @Body() sessionDto: SessionDto) {
    try {
      const result = await this.whatsappService.generarQrBase64Multiples(sessionDto);

      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Sesión ${sessionDto.session} iniciada`,
        data: result
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message || 'Error generando QR',
        error,
      });
    }
  }

  // Un único endpoint para iniciar sesión
  @Post('iniciar-sesion')
  @ApiResponse({ status: 200, description: 'Sesión iniciada exitosamente' })
  async iniciarSesion(@Res() res, @Body() sessionDto: SessionDto) {
    try {
      const qr = await this.whatsappService.iniciarSessionQR(sessionDto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Sesión ${sessionDto.session} iniciada`
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
        error: error
      });
    }
  }

  @Post('enviar-mensaje')
  @ApiResponse({
    status: 200,
    description: 'Mensaje enviado exitosamente'
  })
  async enviarMensaje(@Body() dto: EnviarMensajeDto, @Res() res) {
    try {
      await this.whatsappService.enviarMensaje(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Mensaje enviado a ${dto.numeroDestino}`,
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
        error: error.messageFormat
      });
    }
  }

  @Post('cerrar-sesion')
  async cerrarSesion(@Res() res, @Body('session') session: string) {
    try {
      await this.whatsappService.closeSession(session);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Sesión ${session} cerrada`,
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
        error: error
      });
    }
  }

  @Get('lista-sesiones')
  async listaSesiones() {
    return this.whatsappService.listSessions();
  }

  @Get('buscar-grupo/:nombre')
  async buscarGrupo(@Res() res, @Param('nombre') nombre: string, @Query('sesion') sesion: string) {
    try {
      const sesionReal = sesion || process.env.WP_SESSION_NAME;
      const grupo = await this.whatsappService.buscarGrupoPorNombre(String(sesionReal), nombre);
      if (!grupo) return { exito: false, mensaje: 'Grupo no encontrado' };
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Grupo "${nombre}" encontrado`,
        data: grupo
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
        error: error
      });
    }
  }

  @Post('enviar-mensaje-grupo')
  @ApiResponse({
    status: 200,
    description: 'Mensaje enviado exitosamente al grupo'
  })
  async enviarMensajeAGrupo(@Body() dto: EnviarMensajeGrupoDto, @Res() res) {
    try {
      if (!dto.idGrupo || !dto.mensaje) {
        return { exito: false, mensaje: 'El id del grupo y el mensaje son obligatorios' };
      }
      await this.whatsappService.enviarMensajeAGrupo(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Mensaje enviado al grupo ${dto.idGrupo}`
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
        error: error
      });
    }
  }

}
