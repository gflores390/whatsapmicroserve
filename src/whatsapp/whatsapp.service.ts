import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  WASocket,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import * as qrcode from 'qrcode';
import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { EnviarMensajeDto, EnviarMensajeGrupoDto } from './dto/send-message.dto';
import { SessionDto } from './dto/session.dto';
import { error } from 'console';

interface SessionData {
  sock: WASocket;
  saveCreds: () => Promise<void>;
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger('WhatsappService');
  private sessions: Map<string, SessionData> = new Map();
  private pendingQRCodes: Map<string, string> = new Map(); // QR temporal Base64
  private rutaTokens = path.resolve(String(process.env.FOLDER_NAME_TOKEN));
  constructor() {
    this.restoreSessions();
  }

  private validateSessionName(sessionName: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!sessionName || typeof sessionName !== 'string') {
        return reject(new Error('El nombre de la sesión es inválido.'));
      }
      // Solo letras, números, guiones y guion bajo
      if (!/^[a-zA-Z0-9_-]+$/.test(sessionName)) {
        return reject(new Error('El nombre de la sesión solo puede contener letras, números, guiones y guion bajo.'));
      }
      return resolve(true);
    });
  }
  async generarQrBase64Multiples(sessionDto: SessionDto) {
    const sessionName = sessionDto.session || process.env.WP_SESSION_NAME;

    // Inicia la sesión si aún no existe
    if (!this.sessions.has(String(sessionName))) {
      await this.iniciarSessionQR({ ...sessionDto, qrBase64: true });
    }

    // Espera a que se genere el QR
    for (let i = 0; i < 10; i++) {
      const qr = this.pendingQRCodes.get(String(sessionName));
      if (qr) {
        this.pendingQRCodes.delete(String(sessionName));
        return {
          qrBase64: qr,
        };
      }
      await new Promise((res) => setTimeout(res, 500));
    }

    throw new Error(`No se pudo generar el QR para la sesión "${sessionName}"`);
  }



  async iniciarSessionQR(sessionDto: SessionDto) {

    const { session } = sessionDto;
    if (!sessionDto.session) {
      sessionDto.session = process.env.WP_SESSION_NAME;
    }
    try {
      await this.validateSessionName(String(sessionDto.session || process.env.WP_SESSION_NAME));
      if (this.sessions.has(String(sessionDto.session))) {
        throw new Error(`La sesión "${sessionDto.session}" ya está activa.`);
      }
    } catch (error) {
      this.logger.error(`[${sessionDto.session}] Error al iniciar sesión: ${error.message}`);
      throw error;
    }
    return this.createSession(String(sessionDto.session), sessionDto.qrBase64 || false);
  }

  private async createSession(sessionName: string, returnQRBase64: boolean) {
    try {
      const sessionPath = path.join(this.rutaTokens, sessionName);
      if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true });

      const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
      const { version } = await fetchLatestBaileysVersion();

      // const customLogger = {
      //   info: (msg: string) => this.logger.log(`[${sessionName}] ${msg}`),
      //   warn: (msg: string) => this.logger.warn(`[${sessionName}] ${msg}`),
      //   error: (msg: string) => this.logger.error(`[${sessionName}] ${msg}`),
      //   debug: (msg: string) => this.logger.debug?.(msg) ?? this.logger.log(msg),
      //   trace: () => { },
      //   fatal: () => { },
      //   level: 'info',
      //   child: () => customLogger,
      // };

      const customLogger = {
        info: () => { }, // silencia los logs "info" de Baileys
        warn: () => { }, // silencia advertencias internas
        error: (msg: string) => this.logger.error(`[${sessionName}] ${msg}`),
        debug: () => { },
        trace: () => { },
        fatal: () => { },
        level: 'silent',
        child: () => customLogger,
      };


      const sock = makeWASocket({
        version,
        printQRInTerminal: !returnQRBase64,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, customLogger),
        },
        browser: ['WhatsApp TeamPSG', 'Sistemas', '1.0.0'],
        logger: customLogger,
      });

      sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) {
          if (returnQRBase64) {
            const qrBase64 = await qrcode.toDataURL(qr);
            this.pendingQRCodes.set(sessionName, qrBase64);
          } else {
            const qrcodeTerminal = require('qrcode-terminal');
            this.logger.log(`[${sessionName}] Escanea el siguiente código QR:`);
            qrcodeTerminal.generate(qr, { small: true });
          }
        }

        if (connection === 'close') {
          const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;
          if (reason === DisconnectReason.loggedOut) {
            this.logger.warn(`Sesión "${sessionName}" cerrada. Tokens eliminados.`);
            fs.rmSync(sessionPath, { recursive: true, force: true });
            this.sessions.delete(sessionName);
          } else {
            this.logger.warn(`Sesión "${sessionName}" desconectada. Intentando reconexión...`);
            await this.createSession(sessionName, returnQRBase64);
          }
        } else if (connection === 'open') {
          this.logger.log(`Sesión "${sessionName}" conectada correctamente.`);
          this.pendingQRCodes.delete(sessionName);
        }

      });

      sock.ev.on('creds.update', saveCreds);
      this.sessions.set(sessionName, { sock, saveCreds });
    } catch (error) {
      this.logger.error(`Error al inicializar sesión [${sessionName}]:`, error);
      throw error;
    }
  }


  async enviarMensaje(dto: EnviarMensajeDto) {
    const { sesion } = dto;
    if (!dto.sesion) {
      dto.sesion = process.env.WP_SESSION_NAME;
    }
    try {
      const session = this.sessions.get(String(dto.sesion || process.env.WP_SESSION_NAME));
      this.logger.debug(`Sesión obtenida: ${dto.sesion}`);
      if (!session) throw new Error(`La sesión "${dto.sesion}" no está activa.`);
      const jid = `${dto.codigoPais}${dto.numeroDestino}@s.whatsapp.net`;
      // const jid = dto.numeroDestino.endsWith('@s.whatsapp.net') ? dto.numeroDestino : `${dto.numeroDestino.replace(/\D/g, '')}@s.whatsapp.net`;
      await session.sock.sendMessage(jid, { text: dto.mensaje });
      this.logger.log(`Mensaje enviado desde "${dto.sesion}" a ${jid}`);
    } catch (error) {
      this.logger.error(`Error al enviar mensaje desde "${dto.sesion}": ${error.message}`);
      throw error;
    }
  }


  async buscarGrupoPorNombre(sessionName: string, nombreGrupo: string) {
    try {
      const session = this.sessions.get(sessionName);
      if (!session) throw new Error(`La sesión "${sessionName}" no está activa.`);

      // 🔹 Obtiene todos los grupos donde el usuario está
      const grupos = await session.sock.groupFetchAllParticipating();
      const lista = Object.values(grupos);

      // 🔹 Normalizar texto (para comparar sin acentos ni mayúsculas)
      const normalize = (s?: string) =>
        s
          ? s
            .normalize('NFD') // eliminar acentos
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/["'“”‘’]/g, '')
            .replace(/[^\p{L}\p{N}\s]/gu, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase()
          : '';

      const grupoEncontrado = lista.find(g =>
        normalize(g.subject).includes(normalize(nombreGrupo))
      );

      if (!grupoEncontrado) {
        throw new Error;
      }

      return {
        id: grupoEncontrado.id,
        nombre: grupoEncontrado.subject,
      };
    } catch (error) {
      this.logger.error(`Error al buscar grupo "${nombreGrupo}" en sesión "${sessionName}": ${error.message}`);
      throw error;
    }
  }

  async enviarMensajeAGrupo(dto: EnviarMensajeGrupoDto) {
    try {
      const session = this.sessions.get(String(dto.sesion || process.env.WP_SESSION_NAME));
      this.logger.debug(`Sesión obtenida: ${dto.sesion}`);
      if (!session) throw new Error(`La sesión "${dto.sesion}" no está activa.`);
      const jid = dto.idGrupo;
      await session.sock.sendMessage(jid, { text: dto.mensaje });
      this.logger.log(`Mensaje enviado desde "${dto.sesion}" a ${jid}`);
    } catch (error) {
      this.logger.error(`Error al enviar mensaje desde "${dto.sesion}": ${error.message}`);
      throw error;
    }
  }

  listSessions() {
    return Array.from(this.sessions.keys());
  }

  async closeSession(sessionName: string) {
    try {
      const session = this.sessions.get(sessionName);
      if (session) {
        session.sock.end(undefined);
        this.sessions.delete(sessionName);
        const sessionPath = path.join(this.rutaTokens, sessionName);
        if (fs.existsSync(sessionPath)) {
          fs.rmSync(sessionPath, { recursive: true, force: true });
          this.logger.warn(`Sesión "${sessionName}" cerrada.`);
          this.logger.log(`Carpeta eliminada: ${sessionPath}`);
        }
      }
    } catch (error) {
      this.logger.error(`Error al cerrar sesión [${sessionName}]: ${error.message}`);
      throw error;
    }
  }

  private async restoreSessions() {
    const basePath = this.rutaTokens;
    if (!fs.existsSync(basePath)) return;

    const dirs = fs.readdirSync(basePath);
    if (dirs.length > 0) this.logger.log(`Restaurando ${dirs.length} sesión(es) previa(s)...`);

    for (const dir of dirs) {
      const sessionPath = path.join(basePath, dir);
      if (fs.lstatSync(sessionPath).isDirectory()) {
        await this.createSession(dir, false);
      }
    }
  }

}
