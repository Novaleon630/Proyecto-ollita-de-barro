import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly brevoApiKey: string | undefined;
  private readonly remitente: string;
  private readonly nombre: string;

  constructor(private readonly config: ConfigService) {
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASS');
    // En Render (gratis) el envio por Gmail/SMTP esta bloqueado. Si hay BREVO_API_KEY,
    // el correo se envia por la API web de Brevo, que si funciona.
    this.brevoApiKey = this.config.get<string>('BREVO_API_KEY') || undefined;
    this.remitente = user ?? '';
    this.nombre = this.config.get<string>('NOMBRE_RESTAURANTE', 'Ollita de Barro');
    this.transporter =
      user && pass && !this.brevoApiKey
        ? nodemailer.createTransport({ service: 'gmail', auth: { user, pass } })
        : null;
  }

  async enviarCodigoRecuperacion(destino: string, codigo: string): Promise<void> {
    const asunto = `${this.nombre}: codigo para recuperar su contrasena`;
    const texto =
      `Su codigo de verificacion es ${codigo}.\n` +
      `Vence en 10 minutos. Si usted no lo solicito, ignore este mensaje.`;

    if (this.brevoApiKey) {
      await this.enviarConBrevo(destino, asunto, texto);
      return;
    }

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
      subject: asunto,
      text: texto,
    });
  }

  private async enviarConBrevo(destino: string, asunto: string, texto: string) {
    const respuesta = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': this.brevoApiKey!,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: this.nombre, email: this.remitente },
        to: [{ email: destino }],
        subject: asunto,
        textContent: texto,
      }),
    });
    if (!respuesta.ok) {
      this.logger.error(`Brevo no envio el correo (${respuesta.status}): ${await respuesta.text()}`);
    }
  }
}