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
import { EnviarMensajeDto } from './dto/send-message.dto';

interface SessionData {
  sock: WASocket;
  saveCreds: () => Promise<void>;
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger('WhatsappService');
  private sessions: Map<string, SessionData> = new Map();
  private pendingQRCodes: Map<string, string> = new Map(); // QR temporal Base64

  constructor() {
    this.restoreSessions();
  }

  /**
   * Valida el nombre de la sesión
   */
  private validateSessionName(sessionName: string) {
    if (!sessionName || typeof sessionName !== 'string') {
      throw new Error('El nombre de la sesión es inválido.');
    }
    // Solo letras, números, guiones y guion bajo
    if (!/^[a-zA-Z0-9_-]+$/.test(sessionName)) {
      throw new Error('El nombre de la sesión solo puede contener letras, números, guiones y guion bajo.');
    }
  }

  /**
   * Inicia sesión mostrando QR en consola
   */
  async iniciarSessionQR(sessionName: string) {
    this.validateSessionName(sessionName);

    // if (this.sessions.has(sessionName)) {
    //   return { status: 'warning', message: `La sesión "${sessionName}" ya está activa.` };
    // }

    return this.createSession(sessionName, false);
  }

  /**
   * Inicia sesión y devuelve QR en Base64
   */
  async iniciarSessionBase64(sessionName: string) {
    this.validateSessionName(sessionName);

    // if (this.sessions.has(sessionName)) {
    //   return { status: 'warning', message: `La sesión "${sessionName}" ya está activa.` };
    // }

    return this.createSession(sessionName, true);
  }

  /**
   * Crea la sesión (compartido para ambos métodos)
   */
  private async createSession(sessionName: string, returnQRBase64: boolean) {
    try {
      const sessionPath = path.join('./tokens', sessionName);
      if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true });

      const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
      const { version } = await fetchLatestBaileysVersion();

      const customLogger = {
        info: (msg: string) => this.logger.log(`[${sessionName}] ${msg}`),
        warn: (msg: string) => this.logger.warn(`[${sessionName}] ${msg}`),
        error: (msg: string) => this.logger.error(`[${sessionName}] ${msg}`),
        debug: (msg: string) => this.logger.debug?.(msg) ?? this.logger.log(msg),
        trace: () => { },
        fatal: () => { },
        level: 'info',
        child: () => customLogger,
      };

      const sock = makeWASocket({
        version,
        printQRInTerminal: !returnQRBase64,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, customLogger),
        },
        browser: ['NestJS', 'Chrome', '1.0.0'],
      });

      sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          if (returnQRBase64) {
            const qrBase64 = await qrcode.toDataURL(qr);
            this.pendingQRCodes.set(sessionName, qrBase64);
          } else {
            const qrcodeTerminal = require('qrcode-terminal');
            this.logger.log(`📱 [${sessionName}] Escanea el siguiente código QR:`);
            qrcodeTerminal.generate(qr, { small: true });
          }
        }

        if (connection === 'close') {
          const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;
          if (reason === DisconnectReason.loggedOut) {
            this.logger.warn(`🔒 [${sessionName}] Sesión cerrada. Eliminando tokens...`);
            fs.rmSync(sessionPath, { recursive: true, force: true });
            this.sessions.delete(sessionName);
          } else {
            this.logger.log(`🔁 [${sessionName}] Reconectando...`);
            await this.createSession(sessionName, returnQRBase64);
          }
        } else if (connection === 'open') {
          this.logger.log(`✅ [${sessionName}] Conectado correctamente a WhatsApp`);
          this.pendingQRCodes.delete(sessionName);
        }
      });

      sock.ev.on('creds.update', saveCreds);
      this.sessions.set(sessionName, { sock, saveCreds });

      return {
        status: 'success',
        message: `Sesión "${sessionName}" inicializada.`,
        ...(returnQRBase64 ? { qr: this.pendingQRCodes.get(sessionName) ?? null } : {}),
      };
    } catch (error) {
      this.logger.error(`❌ Error al inicializar sesión [${sessionName}]:`, error);
      return { status: 'error', message: error.message };
    }
  }

  /**
   * Envía mensaje
   */
  async enviarMensaje(dto: EnviarMensajeDto) {
    try {
      console.log('DTO recibido en el servicio:', dto);
      const session = this.sessions.get(String(dto.session || process.env.WP_SESSION_NAME));
      if (!session) throw new Error(`La sesión "${dto.session}" no está activa.`);
      const jid = `${dto.codigoPais}${dto.numeroDestino}@s.whatsapp.net`;
      // const jid = dto.numeroDestino.endsWith('@s.whatsapp.net') ? dto.numeroDestino : `${dto.numeroDestino.replace(/\D/g, '')}@s.whatsapp.net`;
      await session.sock.sendMessage(jid, { text: dto.mensaje });
      this.logger.log(`[${dto.session}] Mensaje enviado a ${jid}: "${dto.mensaje}"`);
      return { status: 'success', message: 'Mensaje enviado correctamente.' };
    } catch (error) {
      this.logger.error(`Error al enviar mensaje [${dto.session}]:`, error);
      return { status: 'error', message: error.message };
    }
  }

  /**
   * Lista sesiones activas
   */
  listSessions() {
    return Array.from(this.sessions.keys());
  }

  /**
   * Cierra sesión y elimina carpeta
   */
  async closeSession(sessionName: string) {
    try {
      const session = this.sessions.get(sessionName);
      const sessionPath = path.join('./tokens', sessionName);

      if (session) {
        session.sock.end(undefined);
        this.sessions.delete(sessionName);
        this.logger.warn(`🔌 Sesión "${sessionName}" cerrada.`);

        if (fs.existsSync(sessionPath)) {
          fs.rmSync(sessionPath, { recursive: true, force: true });
          this.logger.log(`🗑️ Carpeta eliminada: ${sessionPath}`);
        }

        return { status: 'success', message: `Sesión "${sessionName}" cerrada y eliminada.` };
      } else {
        return { status: 'error', message: `No existe la sesión "${sessionName}".` };
      }
    } catch (error) {
      this.logger.error(`❌ Error al cerrar sesión [${sessionName}]: ${error.message}`);
      return { status: 'error', message: error.message };
    }
  }

  /**
   * Restaura sesiones guardadas
   */
  private async restoreSessions() {
    const basePath = './tokens';
    if (!fs.existsSync(basePath)) return;

    const dirs = fs.readdirSync(basePath);
    for (const dir of dirs) {
      const sessionPath = path.join(basePath, dir);
      if (fs.lstatSync(sessionPath).isDirectory()) {
        this.logger.log(`♻️ Restaurando sesión: ${dir}`);
        await this.createSession(dir, false);
      }
    }
  }
}
