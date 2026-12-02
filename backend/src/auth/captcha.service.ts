import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as svgCaptcha from 'svg-captcha';

const VIGENCIA_MS = 2 * 60 * 1000;
const MAX_PENDIENTES = 5000;

@Injectable()
export class CaptchaService {
  private readonly pendientes = new Map<string, { texto: string; expira: number }>();

  generar() {
    this.limpiar();
    if (this.pendientes.size >= MAX_PENDIENTES) {
      const masAntiguo = this.pendientes.keys().next().value;
      if (masAntiguo) this.pendientes.delete(masAntiguo);
    }

    const { data, text } = svgCaptcha.create({
      size: 5,
      noise: 3,
      color: true,
      width: 150,
      height: 50,
      ignoreChars: '0oO1lI',
    });

    const captchaId = randomUUID();
    this.pendientes.set(captchaId, {
      texto: text.toLowerCase(),
      expira: Date.now() + VIGENCIA_MS,
    });

    return {
      captchaId,
      imagen: `data:image/svg+xml;base64,${Buffer.from(data).toString('base64')}`,
    };
  }

  verificar(captchaId: string, texto: string): void {
    const registro = this.pendientes.get(captchaId);
    this.pendientes.delete(captchaId);
    if (
      !registro ||
      registro.expira < Date.now() ||
      registro.texto !== texto.trim().toLowerCase()
    ) {
      throw new BadRequestException('CAPTCHA incorrecto o vencido');
    }
  }

  private limpiar() {
    const ahora = Date.now();
    for (const [id, registro] of this.pendientes) {
      if (registro.expira < ahora) this.pendientes.delete(id);
    }
  }
}