import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/user.entity';
import { evaluarPassword } from '../users/password-strength';
import { CaptchaService } from './captcha.service';
import { MailService } from './mail.service';
import { RestablecerPasswordDto, SolicitarCodigoDto } from './recuperacion.dto';

const VIGENCIA_MIN = 10;
const ESPERA_SEG = 60;
const MAX_INTENTOS_CODIGO = 5;

@Injectable()
export class RecoveryService {
  private readonly logger = new Logger(RecoveryService.name);

  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly captcha: CaptchaService,
    private readonly mail: MailService,
  ) {}

  async solicitarCodigo(dto: SolicitarCodigoDto) {
    this.captcha.verificar(dto.captchaId, dto.captchaTexto);

    const respuesta = {
      mensaje: 'Si el correo esta registrado, recibira un codigo de verificacion',
    };

    const usuario = await this.repo.findOne({
      where: { correo: dto.correo.toLowerCase() },
    });
    if (!usuario || !usuario.activo) return respuesta;

    if (usuario.codigoExpira) {
      const enviadoEn = usuario.codigoExpira.getTime() - VIGENCIA_MIN * 60000;
      if (Date.now() - enviadoEn < ESPERA_SEG * 1000) return respuesta;
    }

    const codigo = randomInt(0, 1000000).toString().padStart(6, '0');
    await this.repo.update(usuario.id, {
      codigoRecuperacion: await bcrypt.hash(codigo, 10),
      codigoExpira: new Date(Date.now() + VIGENCIA_MIN * 60000),
      codigoIntentos: 0,
    });

    try {
      await this.mail.enviarCodigoRecuperacion(usuario.correo, codigo);
    } catch (error) {
      this.logger.error('No se pudo enviar el correo de recuperacion', error);
    }
    return respuesta;
  }

  async restablecer(dto: RestablecerPasswordDto) {
    const usuario = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.codigoRecuperacion')
      .where('u.correo = :correo', { correo: dto.correo.toLowerCase() })
      .getOne();

    if (
      !usuario ||
      !usuario.activo ||
      !usuario.codigoRecuperacion ||
      !usuario.codigoExpira ||
      usuario.codigoExpira < new Date() ||
      usuario.codigoIntentos >= MAX_INTENTOS_CODIGO
    ) {
      throw new BadRequestException('Codigo invalido o vencido');
    }

    const coincide = await bcrypt.compare(dto.codigo, usuario.codigoRecuperacion);
    if (!coincide) {
      await this.repo.update(usuario.id, { codigoIntentos: usuario.codigoIntentos + 1 });
      throw new BadRequestException('Codigo invalido o vencido');
    }

    if (evaluarPassword(dto.nuevaPassword) === 'debil') {
      throw new BadRequestException(
        'Contrasena debil: use 8 o mas caracteres con mayusculas, minusculas, numeros o simbolos',
      );
    }

    await this.repo.update(usuario.id, {
      password: await bcrypt.hash(dto.nuevaPassword, 10),
      codigoRecuperacion: null,
      codigoExpira: null,
      codigoIntentos: 0,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });
    return { mensaje: 'Contrasena actualizada. Ya puede iniciar sesion' };
  }
}