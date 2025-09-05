import { Injectable, Logger } from '@nestjs/common';
import { create, Whatsapp } from '@wppconnect-team/wppconnect';
import * as fs from 'fs';
import * as path from 'path';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { EnviarArchivoDto } from './dto/send-file.dto';
import { AgregarParticipantesDto, CrearGrupoDto, PromoteParticipantDto } from './dto/create-group.dto';
import { EscucharMensajesDto, ObtenerReporteDto } from './dto/listener-messages';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private sesiones: Map<string, Whatsapp> = new Map();
  private rutaTokens = path.resolve(process.env.FOLDER_NAME_TOKEN || 'tokens');

  constructor() {
    this.restaurarSesiones();
  }

  /** 🔹 Restaurar sesiones guardadas al iniciar servidor */
  private async restaurarSesiones() {
    if (!fs.existsSync(this.rutaTokens)) fs.mkdirSync(this.rutaTokens, { recursive: true });
    const carpetas = fs.readdirSync(this.rutaTokens);
    for (const carpeta of carpetas) {
      await this.iniciarSesion(carpeta);
    }
  }

  /** 🔹 Iniciar sesión */
  async iniciarSesion(nombreSesion?: string, mostrarQr = false): Promise<Whatsapp> {
    const sesion: string = nombreSesion || process.env.WP_SESSION_NAME || 'sesion-default';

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
      },
      statusFind: (estado, sesion) => {
        this.logger.log(`Sesión ${sesion} estado: ${estado}`);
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
      return { exito: true, mensaje: `Sesión ${sesion} cerrada y eliminada` };
    }

    return { exito: false, mensaje: 'Sesión no encontrada' };
  }

  /** 🔹 Verificar estado de sesión */
  async verificarSesion(nombreSesion?: string) {
    const sesion: string = nombreSesion || process.env.WP_SESSION_NAME || 'sesion-default';
    const cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) return { conectado: false };

    return { conectado: await cliente.isConnected() };
  }

  /** 🔹 Enviar mensaje de texto */
  async enviarMensaje(dto: EnviarMensajeDto) {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

    const codigo = dto.codigoPais || 591;
    const destino = this.normalizarNumero(dto.numeroDestino, codigo);

    await cliente.sendText(destino, dto.mensaje);
    return { exito: true, mensaje: `Mensaje enviado a ${dto.numeroDestino}` };
  }

  //  todo: no probado
  /** 🔹 Enviar archivo */
  async enviarArchivo(dto: EnviarArchivoDto) {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

    const destino = this.normalizarNumero(dto.numeroDestino);
    await cliente.sendFile(destino, dto.urlArchivo, 'archivo', dto.descripcion || '');
    return { exito: true, mensaje: `Archivo enviado a ${destino}` };
  }

  /** 🔹 Buscar grupo por nombre con normalización seguro */
  async buscarGrupoPorNombre(nombreSesion: string | undefined, nombreGrupo: string) {
    const sesion: string = nombreSesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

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
      return { exito: false, mensaje: 'Grupo no encontrado' };
    }

    return { exito: true, grupo: { id: grupoEncontrado.id._serialized, nombre: grupoEncontrado.name } };
  }

  /** 🔹 Enviar mensaje a grupo */
  async enviarMensajeAGrupo(dto: EnviarMensajeGrupoDto) {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

    await cliente.sendText(dto.idGrupo, dto.mensaje);

    return { exito: true, mensaje: `Mensaje enviado al grupo ${dto.idGrupo}` };
  }


  /** 🔹 Crear grupo */
  async crearGrupo(dto: CrearGrupoDto) {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

    const codigo = dto.codigoPais || 591;
    const participantes = dto.participantes.map(num => this.normalizarNumero(num, codigo));
    const administradores = dto.administradores.map(num => this.normalizarNumero(num, codigo));

    const admins = await cliente.createGroup(dto.nombreGrupo, administradores);
    const idGrupo = admins.gid._serialized;

    const creadorWid = administradores[0].includes('@c.us')
      ? administradores[0]
      : `${administradores[0]}@c.us`;

    // Promover participantes (excepto el creador)
    await Promise.allSettled(
      Object.values(admins.participants)
        .filter(p => p.wid !== creadorWid)
        .map(p => this.promoverParticipante({ idGrupo, participantId: p.wid }))
    );

    if (dto.descripcion) {
      try {
        await cliente.setGroupDescription(idGrupo, dto.descripcion);
      } catch (error) {
        this.logger.warn(`No se pudo establecer la descripción del grupo: ${error}`);
      }
    }

    // 🔹 Generar link de invitación (una sola vez)
    const inviteLink = await cliente.getGroupInviteLink(idGrupo);
    const noAgregados: string[] = [];

    // Agregar participantes en paralelo
    const resultados = await Promise.allSettled(
      participantes.map(p =>
        this.agregarParticipantes({ idGrupo, participantes: [p] })
      )
    );

    resultados.forEach((res, i) => {
      if (res.status === 'rejected') {
        noAgregados.push(participantes[i]);
        cliente.sendText(participantes[i], `No se pudo agregar al grupo. Únete usando este enlace: ${inviteLink}`)
          .catch(err => this.logger.warn(`No se pudo enviar enlace a ${participantes[i]}: ${err}`));
      }
    });


    if (dto.salir) {
      await cliente.leaveGroup(idGrupo);
    }
    return {
      exito: true,
      mensaje: `Grupo "${dto.nombreGrupo}" creado con éxito`,
      enlace: inviteLink,
      grupo: idGrupo,
    };
  }

  /** 🔹 Agregar participantes a un grupo existente */
  async agregarParticipantes(dto: AgregarParticipantesDto) {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

    const codigo = dto.codigoPais || 591;
    const numerosNormalizados = dto.participantes.map(num => this.normalizarNumero(num, codigo));

    for (const numero of numerosNormalizados) {
      try {
        await cliente.addParticipant(dto.idGrupo, numero);
      } catch (error) {
        this.logger.warn(`No se pudo agregar ${numero} al grupo ${dto.idGrupo}: ${error}`);
      }
    }

    return { exito: true, mensaje: `Participantes agregados al grupo ${dto.idGrupo}` };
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
    const sesion: string = process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }

    try {
      const resultado = await cliente.promoteParticipant(dto.idGrupo, dto.participantId);
      if (resultado) {
        return { exito: true, mensaje: `Participante ${dto.participantId} promovido a administrador en el grupo ${dto.idGrupo}` };
      } else {
        return { exito: false, mensaje: 'No se pudo promover al participante' };
      }
    } catch (error) {
      this.logger.error(`Error promoviendo participante: ${error}`);
      return { exito: false, mensaje: `Error: ${error}` };
    }
  }


  // todo: muestra todos las respuestas jejejej no esta bien validado pero sirve
  /** 🔹 Escuchar mensajes entrantes en tiempo real */
  async escucharMensajes(dto: EscucharMensajesDto) {
    const sesion: string = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) {
      cliente = await this.iniciarSesion(sesion);
    }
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

    return {
      exito: true,
      mensaje: `Escuchando mensajes en tiempo real para la sesión ${sesion}`
    };
  }


  // todo: por ver aun falta optimizarlo con typeScrip
  async generarReporteGrupo(dto: ObtenerReporteDto) {
    const sesion = dto.sesion || process.env.WP_SESSION_NAME || 'sesion-default';
    let cliente: Whatsapp | undefined = this.sesiones.get(sesion);

    if (!cliente) cliente = await this.iniciarSesion(sesion);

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

}

