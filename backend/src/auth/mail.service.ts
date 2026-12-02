import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly remitente: string;
  private readonly nombre: string;

  constructor(private readonly config: ConfigService) {
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASS');
    this.remitente = user ?? '';
    this.nombre = this.config.get<string>('NOMBRE_RESTAURANTE', 'Ollita de Barro');
    this.transporter =
      user && pass
        ? nodemailer.createTransport({ service: 'gmail', auth: { user, pass } })
        : null;
  }

  async enviarCodigoRecuperacion(destino: string, codigo: string): Promise<void> {
    if (!this.transporter) {
      if (process.env.NODE_ENV === 'production') {
        this.logger.error('Correo no configurado: no se puede enviar el codigo');
        return;
      }
      this.logger.warn(`[MODO DESARROLLO] Codigo para ${destino}: ${codigo}`);
      return;
    }

    await this.transporter.sendMail({
      from: `"${this.nombre}" <${this.remitente}>`,
      to: destino,
      subject: `${this.nombre}: codigo para recuperar su contrasena`,
      text:
        `Su codigo de verificacion es ${codigo}.\n` +
        `Vence en 10 minutos. Si usted no lo solicito, ignore este mensaje.`,
    });
  }
}