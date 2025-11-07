import { Controller, Post, Body, Get, Res, HttpStatus } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { ApiResponse } from '@nestjs/swagger';
import { EnviarMensajeDto } from './dto/send-message.dto';
import { ResponseStatus } from 'src/common/response';
import { SessionDto } from './dto/session.dto';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) { }

  // Un único endpoint para iniciar sesión
  @Post('iniciar-sesion')
  @ApiResponse({ status: 200, description: 'Sesión iniciada exitosamente' })
  async iniciarSesion(@Res() res, @Body() sessionDto: SessionDto) {
    try {
      await this.whatsappService.iniciarSessionQR(String(sessionDto.session));
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Sesión ${sessionDto.session} iniciada`,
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
}
