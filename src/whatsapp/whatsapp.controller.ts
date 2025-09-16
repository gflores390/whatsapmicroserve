import { Controller, Post, Body, Param, Get, Query, Res, HttpStatus } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { AgregarParticipantesDto, CrearGrupoDto, PromoteParticipantDto } from './dto/create-group.dto';
import { EnviarArchivoDto } from './dto/send-file.dto';
import { EscucharMensajesDto, ObtenerReporteDto } from './dto/listener-messages';
import { CrearComunidadDto, DesactivaComunidadDto } from './dto/create-community';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) { }

  @Post('iniciar-sesion')
  async iniciarSesion(@Res() res, @Body('sesion') sesion?: string) {
    try {
      const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      await this.whatsappService.iniciarSesion(sesionReal, true);
      return res.status(HttpStatus.OK).json({
        status: 'success',
        message: `Sesión ${sesionReal} iniciada`,
      });
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al iniciar sesión.',
      });
    }
  }

  @Post('cerrar-sesion')
  async cerrarSesion(@Res() res, @Body('sesion') sesion?: string) {
    try {
      const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      const cerrar = await this.whatsappService.cerrarSesion(sesionReal);
      return res.status(HttpStatus.OK).json(cerrar);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al cerrar sesión.',
      });
    }
  }

  @Get('verificar-sesion')
  async verificarSesion(@Res() res, @Query('sesion') sesion?: string) {
    try {
      const sesionReal = sesion || process.env.WP_SESSION_NAME || 'sesion-default';
      const check = await this.whatsappService.verificarSesion(sesionReal);
      return res.status(HttpStatus.OK).json(check);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al verificar sesión.',
      });
    }
  }

  @Post('enviar-mensaje')
  async enviarMensaje(@Body() dto: EnviarMensajeDto, @Res() res) {
    try {
      const send = await this.whatsappService.enviarMensaje(dto);
      return res.status(HttpStatus.OK).json(send);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al verificar sesión.',
      });
    }
  }

  @Post('enviar-archivo')
  async enviarArchivo(@Body() dto: EnviarArchivoDto, @Res() res) {
    try {
      const send = await this.whatsappService.enviarArchivo(dto);
      return res.status(HttpStatus.OK).json(send);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al enviar archivo.',
      });
    }
  }

  @Post('crear-grupo')
  async crearGrupo(@Body() dto: CrearGrupoDto, @Res() res) {
    try {
      const grupo = await this.whatsappService.crearGrupo(dto);
      return res.status(HttpStatus.OK).json(grupo);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al crear grupo.',
      });
    }
  }

  @Post('crear-comunidad')
  async crearComunidad(@Body() dto: CrearComunidadDto, @Res() res) {
    try {
      const comunidad = await this.whatsappService.crearComunidad(dto);
      return res.status(HttpStatus.OK).json(comunidad);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al crear comunidad.',
      });
    }
  }

  @Post('desactivar-comunidad')
  async desactivarComunidad(@Body() dto: DesactivaComunidadDto, @Res() res) {
    try {
      const comunidad = await this.whatsappService.desactivaComunidad(dto);
      return res.status(HttpStatus.OK).json(comunidad);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al desactivar comunidad.',
      });
    }
  }

  @Post('agregar-participantes')
  async agregarParticipantes(@Body() dto: AgregarParticipantesDto, @Res() res) {
    try {
      const result = await this.whatsappService.agregarParticipantes(dto);
      return res.status(HttpStatus.OK).json(result);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al agregar participantes.',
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
        status: 'error',
        message: error.message || 'Error al buscar grupo.',
      });
    }
  }

  @Post('enviar-mensaje-grupo')
  async enviarMensajeAGrupo(@Body() dto: EnviarMensajeGrupoDto, @Res() res) {
    try {
      if (!dto.idGrupo || !dto.mensaje) {
        return { exito: false, mensaje: 'El id del grupo y el mensaje son obligatorios' };
      }
      const send = await this.whatsappService.enviarMensajeAGrupo(dto);
      return res.status(HttpStatus.OK).json(send);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al buscar grupo.',
      });
    }
  }

  /** 🔹 Promover participante a administrador */
  @Post('promote-participant')
  async promoverParticipante(@Body() dto: PromoteParticipantDto, @Res() res) {
    try {
      const result = await this.whatsappService.promoverParticipante(dto);
      return res.status(HttpStatus.OK).json(result);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al promover participante.',
      });
    }
  }

  /** 🔹 Escuchar mensajes en tiempo real de un grupo */
  @Post('escuchar-mensajes')
  async escucharMensajes(@Body() dto: EscucharMensajesDto, @Res() res) {
    try {
      const result = await this.whatsappService.escucharMensajes(dto);
      return res.status(HttpStatus.OK).json(result);
    } catch (error) {
      return res.status(error.status || HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error al escuchar mensajes.',
      });
    }
  }

  @Post('reporte-grupo')
  async reporteGrupo(@Body() dto: ObtenerReporteDto, @Res() res) {
    try {
      const reporte = await this.whatsappService.generarReporteGrupo(dto);
      return res.status(HttpStatus.OK).json({ exito: true, reporte });
    } catch (error) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: error.message || 'Error generando reporte',
      });
    }
  }


}
