import { BadRequestException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { create, Whatsapp } from '@wppconnect-team/wppconnect';
import * as fs from 'fs';
import * as path from 'path';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { EnviarArchivoDto } from './dto/send-file.dto';
import { AgregarParticipantesDto, CrearGrupoDto, PromoteParticipantDto } from './dto/create-group.dto';
import { EscucharMensajesDto, ObtenerReporteDto } from './dto/listener-messages';
import { CrearComunidadDto, DesactivaComunidadDto } from './dto/create-community';
import { SessionDto } from './dto/session.dto';
import { ResponseStatus } from 'src/common/response';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private sesiones: Map<string, Whatsapp> = new Map();
  private qrs: Map<string, string> = new Map(); // 🔹 guardar QR en memoria
  private rutaTokens = path.resolve(process.env.FOLDER_NAME_TOKEN || 'tokens');

  constructor() {
    this.restaurarSesiones();
  }

  /** Restaurar sesiones guardadas al iniciar servidor */
  private async restaurarSesiones() {
    if (!fs.existsSync(this.rutaTokens)) fs.mkdirSync(this.rutaTokens, { recursive: true });
    const carpetas = fs.readdirSync(this.rutaTokens);
    for (const carpeta of carpetas) {
      await this.iniciarSesion({ sesion: carpeta, mostrarQr: false });
    }
  }

  /**  Iniciar sesión */
  async iniciarSesion(dto: SessionDto): Promise<Whatsapp> {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    const mostrarQr: boolean = dto.mostrarQr || false;

    if (this.sesiones.has(sesion)) {
      const cliente = this.sesiones.get(sesion) as Whatsapp;
      return cliente;
    }

    this.logger.log(`Iniciando sesión: ${sesion}`);

    const cliente = await create({
      session: sesion,
      catchQR: (qrBase64, qrAscii) => {
        if (mostrarQr || process.env.WP_LOG_QR === 'true') {
          this.logger.warn(`Escanea este QR para la sesión: ${sesion}`);
          console.log(qrAscii);
        }
        this.qrs.set(sesion, qrBase64);
      },
      statusFind: (estado, sesion) => {
        if (this.sesiones.size === 0) {
          this.logger.log('No hay sesiones activas.');
          return;
        }
        this.logger.log('Sesiones activas:');
        this.sesiones.forEach((_, sesion) => {
          this.logger.log(`- Sesión: ${sesion}, Estado: ${estado}`);
        });
      },
      folderNameToken: this.rutaTokens,
      headless: true,
      puppeteerOptions: {
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-background-timer-throttling',
          '--disable-renderer-backgrounding',
          '--disable-infobars'
        ],
      },
    });
    this.sesiones.set(sesion, cliente);
    return cliente;

  }

  /** 🔹 Generar QR en base64 y mantener la sesión viva, validando sesiones existentes */
  async generarQrBase64Multiples(dto: SessionDto): Promise<{ status: string; statusCode: number; message: string; data?: {} | null; }> {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    const mostrarQr: boolean = dto.mostrarQr || false;
    const sessionPath = path.join(this.rutaTokens, sesion);

    // 1️⃣ Validar si la sesión ya existe en memoria
    if (this.sesiones.has(sesion)) {
      const clienteExistente = this.sesiones.get(sesion) as Whatsapp;
      const qrExistente = this.qrs.get(sesion) || null;

      return {
        status: ResponseStatus.Error,
        statusCode: HttpStatus.CONFLICT,
        message: `La sesión '${sesion}' ya está activa.`,
        data: { qrBase64: qrExistente, pathSesion: sessionPath },
      };
    }

    // 2️⃣ Crear carpeta si no existe
    if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true });

    this.logger.log(`Generando QR para la sesión: ${sesion} en: ${sessionPath}`);

    return new Promise(async (resolve, reject) => {
      try {
        const client = await create({
          session: sesion,
          folderNameToken: this.rutaTokens,
          headless: true,
          logQR: false,
          autoClose: 0,
          catchQR: (qrBase64, qrAscii) => {
            if (mostrarQr) {
              this.logger.warn(`Escanea este QR para la sesión: ${sesion}`);
              console.log(qrAscii);
            }

            this.qrs.set(sesion, qrBase64);

            resolve({
              status: ResponseStatus.Success,
              statusCode: HttpStatus.OK,
              message: `QR generado y sesión lista para: ${sesion}`,
              data: { qrBase64, pathSesion: sessionPath }
            });
          },
          statusFind: async (estado) => {
            this.logger.log(`[${sesion}] Estado: ${estado}`);
            if (['CONNECTED', 'inChat', 'isLogged'].includes(estado)) {
              this.sesiones.set(sesion, client);
            }

            if (['DISCONNECTED', 'CLOSED', 'CONFLICT', 'UNPAIRED'].includes(estado)) {
              this.logger.warn(`[${sesion}] Estado crítico: ${estado}`);
              await this.cerrarSesion(sesion);
            }
          },
          puppeteerOptions: {
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
          },
        });

        // Guardar cliente de todas formas
        this.sesiones.set(sesion, client);

      } catch (error: any) {
        // 🔹 Error específico de Puppeteer por SingletonLock
        if (error.message.includes('Failed to create a ProcessSingleton')) {
          throw new BadRequestException({
            status: ResponseStatus.Error,
            statusCode: HttpStatus.CONFLICT,
            message: `Ya existe una sesión activa con el nombre '${sesion}'. Cierra la sesión existente antes de generar un nuevo QR.`,
            data: { qrBase64: null, pathSesion: sessionPath },
          });
        }

        // 🔹 Otros errores generales
        this.logger.error(`[${sesion}] Error generando QR: ${error.message}`);
        throw new BadRequestException({
          status: ResponseStatus.Error,
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          qrBase64: null,
          pathSesion: sessionPath,
          message: error.message,
        });
      }

    });
  }


  /** 🔹 Cerrar sesión y eliminar token */
  async cerrarSesion(nombreSesion: string) {
    const sesion: string = nombreSesion || process.env.WP_SESSION_NAME || 'sesion-default';
    const cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (cliente) {
      await cliente.close();
      this.sesiones.delete(sesion);
      const carpetaSesion = path.join(this.rutaTokens, sesion);
      if (fs.existsSync(carpetaSesion)) fs.rmSync(carpetaSesion, { recursive: true, force: true });
      this.logger.log(`Sesión ${sesion} cerrada y eliminada`);
    }
  }

  /** Servicio para verificar estado de sesión */
  async verificarSesion(sessionDto: SessionDto): Promise<boolean> {
    const sesion = sessionDto.sesion || 'sesion-undefined';
    const cliente = this.sesiones.get(sesion);
    if (!cliente) return false;
    try {
      const res = await cliente.isConnected();
      return res;
    } catch (err) {
      return false;
    }
  }

  /** 🔹 Enviar mensaje de texto */
  async enviarMensaje(dto: EnviarMensajeDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    const codigo = dto.codigoPais || 591;
    const destino = this.normalizarNumero(dto.numeroDestino, codigo);
    await cliente.sendText(destino, dto.mensaje);
  }

  async sessionActiva(session: string | undefined): Promise<Whatsapp> {
    try {
      const sesion = session || process.env.WP_SESSION_NAME || 'sesion-default';
      let cliente: Whatsapp | undefined = this.sesiones.get(sesion);
      if (!cliente) cliente = await this.iniciarSesion({ sesion: sesion, mostrarQr: false });
      return cliente;
    } catch (error) {
      throw new BadRequestException({
        message: `Error verificando sesión: ${error}`,
        statusCode: HttpStatus.BAD_REQUEST
      });
    }
  }

  //  todo: no probado
  /** 🔹 Enviar archivo */
  async enviarArchivo(dto: EnviarArchivoDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    const destino = this.normalizarNumero(dto.numeroDestino);
    await cliente.sendFile(destino, dto.urlArchivo, 'archivo', dto.descripcion || '');
  }

  /** 🔹 Buscar grupo por nombre con normalización seguro */
  async buscarGrupoPorNombre(nombreSesion: string | undefined, nombreGrupo: string) {
    let cliente = await this.sessionActiva(nombreSesion);

    // Esperamos un momento para asegurar que la lista de grupos se actualizó
    await new Promise(res => setTimeout(res, 1500));

    const normalize = (s?: string) =>
      s
        ? s
          .normalize('NFD') // quitar acentos
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '') // quitar emojis
          .replace(/["'“”‘’]/g, '')
          .replace(/[^\p{L}\p{N}\s]/gu, '') // solo letras, números y espacios
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase()
        : '';

    // 🔹 Ahora usamos listChats en lugar de getAllGroups
    const chats = await cliente.listChats();
    const grupos = chats.filter(chat => chat.isGroup);

    const grupoEncontrado = grupos.find(g => g.name && normalize(g.name).includes(normalize(nombreGrupo)));

    if (!grupoEncontrado) {
      throw new BadRequestException({ exito: false, mensaje: 'Grupo no encontrado' });
    }

    return {
      estado: HttpStatus.OK,
      mensaje: { id: grupoEncontrado.id._serialized, nombre: grupoEncontrado.name }
    };
  }

  /** 🔹 Enviar mensaje a grupo */
  async enviarMensajeAGrupo(dto: EnviarMensajeGrupoDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    await cliente.sendText(dto.idGrupo, dto.mensaje);
  }


  /** 🔹 Crear grupo */
  async crearGrupo(dto: CrearGrupoDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    console.log('session: ', cliente.session);
    const codigo = dto.codigoPais || 591;
    const participantes = dto.participantes.map(num => this.normalizarNumero(num, codigo));
    const administradores = dto.administradores.map(num => this.normalizarNumero(num, codigo));

    const admins = await cliente.createGroup(dto.nombreGrupo, administradores);
    const idGrupo = admins.gid._serialized;
    await Promise.allSettled(
      Object.values(admins.participants)
        .map(p => this.promoverParticipante({ idGrupo, participantId: p.wid }))
    );

    if (dto.descripcion) {
      try {
        await cliente.setGroupDescription(idGrupo, dto.descripcion);
      } catch (error) {
        this.logger.warn(`No se pudo establecer la descripción del grupo: ${error}`);
      }
    }
    const inviteLink = await cliente.getGroupInviteLink(idGrupo);
    await Promise.allSettled(
      participantes.map(p =>
        this.agregarParticipantes({ sesion: dto.sesion, idGrupo, participantes: [p], nombreGrupo: dto.nombreGrupo, enlaceGrupo: inviteLink })
      )
    );
    if (dto.salir) {
      await cliente.leaveGroup(idGrupo);
    }
    return { inviteLink, idGrupo };
  }

  /** 🔹 Agregar participantes a un grupo existente */
  async agregarParticipantes(dto: AgregarParticipantesDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    const codigo = dto.codigoPais || 591;
    const numerosNormalizados = dto.participantes.map(num => this.normalizarNumero(num, codigo));
    // let errores = 0;
    for (const numero of numerosNormalizados) {
      const alv = await cliente.addParticipant(dto.idGrupo, numero);
      for (const [_, data] of Object.entries(alv)) {
        const { code } = data;
        if (code !== 200)
          await this.enviarMensaje({
            sesion: dto.sesion,
            numeroDestino: numero,
            mensaje: `No se pudo agregar al grupo ${dto.nombreGrupo}. Únete usando este enlace: ${dto.enlaceGrupo || 'enlace no proporcionado'}`,
          });
      }
    }
  }

  /** 🔹 Normalizar número a formato WhatsApp */
  private normalizarNumero(numero: string, codigo = 591): string {
    if (numero.includes('@c.us')) return numero;
    if (numero.startsWith(codigo.toString())) return `${numero}@c.us`;
    return `${codigo}${numero}@c.us`;
  }


  // todo solo funciona con -> 198114057126134@lid
  /** 🔹 Promover participante a administrador */
  async promoverParticipante(dto: PromoteParticipantDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    await cliente.promoteParticipant(dto.idGrupo, dto.participantId);
  }

  // todo: muestra todos las respuestas jejejej no esta bien validado pero sirve
  /** 🔹 Escuchar mensajes entrantes en tiempo real */
  async escucharMensajes(dto: EscucharMensajesDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    // Listener en tiempo real
    cliente.onMessage(async (message) => {
      try {
        const remitente = message.sender;
        const id = remitente.id;
        const nombre = remitente.pushname || remitente.shortName || 'Sin nombre';
        const numero = id.replace('@c.us', '');
        const grupo = message.chatId;
        const mensaje = message.body;
        const tipo = message.isGroupMsg ? 'GRUPO' : 'CHAT';

        if (dto.contactos && message.isGroupMsg) return;
        if (dto.grupos && !message.isGroupMsg) return;
        this.logger.log(`[${tipo}: ${grupo}] ${nombre} (${numero}) → ${mensaje}`);
      } catch (error) {
        this.logger.error(`Error procesando mensaje: ${error}`);
      }
    });
  }


  // todo: por ver aun falta optimizarlo con typeScrip
  async generarReporteGrupo(dto: ObtenerReporteDto) {
    let cliente = await this.sessionActiva(dto.sesion);

    const grupoId = dto.grupoId;
    if (!grupoId) throw new Error('Debe enviar el id del grupo');

    const fecha = dto.fecha ? new Date(dto.fecha) : new Date();
    const horaHasta = dto.horaHasta ? dto.horaHasta.split(':') : null;

    // Inicio y fin del día
    const inicioDia = new Date(fecha);
    inicioDia.setHours(0, 0, 0, 0);

    const finDia = new Date(fecha);
    if (horaHasta) {
      finDia.setHours(Number(horaHasta[0]), Number(horaHasta[1]), 59, 999);
    } else {
      finDia.setHours(23, 59, 59, 999);
    }

    // Traer todos los mensajes del grupo
    const mensajes = await cliente.getMessages(grupoId);

    // Filtrar mensajes por fecha y hora
    const mensajesFiltrados = mensajes.filter(m => {
      const timestamp = new Date(m.t * 1000);
      return timestamp >= inicioDia && timestamp <= finDia;
    });

    // Agrupar mensajes por remitente
    const reporte: Record<string, any> = {};
    mensajesFiltrados.forEach(m => {
      const sender: any = m.sender; // evitar problemas de TS
      let id: string;
      let numero: string;

      // Detectar id correctamente
      if (typeof sender.id === 'string') {
        id = sender.id;
      } else if (sender.id?._serialized) {
        id = sender.id._serialized;
      } else {
        id = 'desconocido';
      }

      numero = id.includes('@c.us') ? id.replace('@c.us', '') : id;
      const nombre = sender.pushname || sender.shortName || 'Sin nombre';

      if (!reporte[id]) {
        reporte[id] = { nombre, numero, mensajes: [] };
      }

      // Capturar body o caption
      const contenido = m.type === 'chat' ? m.body : m.caption || '';

      reporte[id].mensajes.push({
        mensaje: contenido,
        tipo: m.type, // chat, image, document, video, etc.
        hora: new Date(m.t * 1000).toISOString(),
      });
    });

    // Devolver como array para JSON
    return Object.values(reporte);
  }

  async crearComunidad(dto: CrearComunidadDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    const resultado = await cliente.createCommunity(dto.nombreComunidad, dto.descripcion, dto.groupsIds);
    if (!resultado) {
      return {
        status: ResponseStatus.Error,
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'No se pudo crear la comunidad.',
        error: resultado
      };
    }
    // return {resultado. };
  }

  async desactivaComunidad(dto: DesactivaComunidadDto) {
    let cliente = await this.sessionActiva(dto.sesion);
    await cliente.deactivateCommunity(dto.communityId);
  }

}

