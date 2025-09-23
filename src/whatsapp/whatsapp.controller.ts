import { Controller, Post, Body, Param, Get, Query, Res, HttpStatus } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { AgregarParticipantesDto, CrearGrupoDto, PromoteParticipantDto } from './dto/create-group.dto';
import { EnviarArchivoDto } from './dto/send-file.dto';
import { EscucharMensajesDto, ObtenerReporteDto } from './dto/listener-messages';
import { CrearComunidadDto, DesactivaComunidadDto } from './dto/create-community';
import { ResponseStatus } from 'src/common/response';
import { SessionDto } from './dto/session.dto';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('whatsapp')
@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) { }

  @Post('iniciar-sesion')
  @ApiResponse({ status: 200, description: 'Sesión iniciada exitosamente' })
  async iniciarSesion(@Res() res, @Body() sessionDto: SessionDto) {
    try {
      const sesionReal = sessionDto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      await this.whatsappService.iniciarSesion(sessionDto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Sesión ${sesionReal} iniciada`,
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

  @Post('iniciar-sesion-qr')
  @ApiResponse({
    status: 200,
    description: 'QR generado para la sesión y mantenida activa'
  })
  async generarQrMultiple(@Res() res, @Body() sessionDto: SessionDto) {
    try {
      const sesionReal = sessionDto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      const result = await this.whatsappService.generarQrBase64Multiples(sessionDto);

      return res.status(HttpStatus.OK).json(result);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message || 'Error generando QR',
        error,
      });
    }
  }

  @Post('cerrar-sesion')
  async cerrarSesion(@Res() res, @Body('sesion') sesion?: string) {
    try {
      const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      await this.whatsappService.cerrarSesion(sesionReal);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Sesión ${sesionReal} cerrada`,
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

  @Post('verificar-sesion')
  @ApiResponse({
    status: 200,
    description: 'Verifica si la sesión de WhatsApp está activa'
  })
  async verificarSesion(@Res() res, @Body() sessionDto: SessionDto) {
    try {
      const sesion = sessionDto?.sesion || 'sesion-undefined';
      const check = await this.whatsappService.verificarSesion({ sesion, mostrarQr: false });
      return res.status(HttpStatus.OK).json({
        status: check ? ResponseStatus.Success : ResponseStatus.Error,
        statusCode: check ? HttpStatus.OK : HttpStatus.NOT_FOUND,
        message: `Sesión ${sesion} ${check ? 'verificada' : 'no encontrada'}`,
      });
    } catch (error) {
      return res.status(error?.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Error interno',
        error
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

  @Post('enviar-archivo')
  async enviarArchivo(@Body() dto: EnviarArchivoDto, @Res() res) {
    try {
      await this.whatsappService.enviarArchivo(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.CREATED,
        message: `Archivo enviado a ${dto.numeroDestino}`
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

  @Post('crear-grupo')
  async crearGrupo(@Body() dto: CrearGrupoDto, @Res() res) {
    try {
      const grupo = await this.whatsappService.crearGrupo(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.CREATED,
        message: `Grupo ${dto.nombreGrupo} creado exitosamente`,
        data: {
          nombre: dto.nombreGrupo,
          enlace: grupo.inviteLink,
          grupo: grupo.idGrupo,
        }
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

  @Post('crear-comunidad')
  async crearComunidad(@Body() dto: CrearComunidadDto, @Res() res) {
    try {
      await this.whatsappService.crearComunidad(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.CREATED,
        message: `Comunidad ${dto.nombreComunidad} creada exitosamente`,
        data: {
          nombre: dto.nombreComunidad,
        }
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

  @Post('desactivar-comunidad')
  async desactivarComunidad(@Body() dto: DesactivaComunidadDto, @Res() res) {
    try {
      await this.whatsappService.desactivaComunidad(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Comunidad desactivada exitosamente`,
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

  @Post('agregar-participantes')
  async agregarParticipantes(@Body() dto: AgregarParticipantesDto, @Res() res) {
    try {
      await this.whatsappService.agregarParticipantes(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Participantes agregados exitosamente`,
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

  @Get('buscar-grupo/:nombre')
  async buscarGrupo(@Res() res, @Param('nombre') nombre: string, @Query('sesion') sesion?: string) {
    try {
      const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      const grupo = await this.whatsappService.buscarGrupoPorNombre(sesionReal, nombre);
      if (!grupo) return { exito: false, mensaje: 'Grupo no encontrado' };
      return res.status(HttpStatus.OK).json(grupo);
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

  /** 🔹 Promover participante a administrador */
  @Post('promote-participant')
  async promoverParticipante(@Body() dto: PromoteParticipantDto, @Res() res) {
    try {
      const result = await this.whatsappService.promoverParticipante(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Participante ${dto.participantId} promovido a administrador en el grupo ${dto.idGrupo}`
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

  /** 🔹 Escuchar mensajes en tiempo real de un grupo */
  @Post('escuchar-mensajes')
  async escucharMensajes(@Body() dto: EscucharMensajesDto, @Res() res) {
    try {
      await this.whatsappService.escucharMensajes(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Escuchando mensajes en tiempo real del grupo ${dto.grupos}`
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

  @Post('reporte-grupo')
  async reporteGrupo(@Body() dto: ObtenerReporteDto, @Res() res) {
    try {
      const reporte = await this.whatsappService.generarReporteGrupo(dto);
      return res.status(HttpStatus.OK).json({
        status: ResponseStatus.Success,
        statusCode: HttpStatus.OK,
        message: `Reporte generado exitosamente`,
        data: reporte
      });
    } catch (error) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: ResponseStatus.Error,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
        error: error
      });
    }
  }


}
