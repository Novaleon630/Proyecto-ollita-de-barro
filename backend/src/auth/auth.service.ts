import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/user.entity';
import { LoginDto } from './login.dto';
import { CaptchaService } from './captcha.service';
import { AccessLogService } from './access-log.service';
import { EventoAcceso } from './access-log.entity';
import { JwtPayload } from './jwt-auth.guard';

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 15;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly jwt: JwtService,
    private readonly captcha: CaptchaService,
    private readonly accessLog: AccessLogService,
  ) {}

  async login(dto: LoginDto, ip: string, navegador: string) {
    this.captcha.verificar(dto.captchaId, dto.captchaTexto);

    const correo = dto.correo.toLowerCase();
    const usuario = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.correo = :correo', { correo })
      .getOne();

    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
      const minutos = Math.ceil((usuario.bloqueadoHasta.getTime() - Date.now()) / 60000);
      throw new HttpException(
        `Cuenta bloqueada temporalmente. Intente de nuevo en ${minutos} minuto(s)`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const correcta = await bcrypt.compare(dto.password, usuario.password);

    if (!correcta) {
      const fallidos = usuario.intentosFallidos + 1;
      if (fallidos >= MAX_INTENTOS) {
        await this.repo.update(usuario.id, {
          intentosFallidos: 0,
          bloqueadoHasta: new Date(Date.now() + MINUTOS_BLOQUEO * 60000),
        });
        throw new HttpException(
          `Demasiados intentos. Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      await this.repo.update(usuario.id, { intentosFallidos: fallidos });
      throw new UnauthorizedException(
        `Credenciales incorrectas. Intentos restantes: ${MAX_INTENTOS - fallidos}`,
      );
    }

    await this.repo.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: null });

    await this.accessLog.registrar({
      usuarioId: usuario.id,
      correo: usuario.correo,
      evento: EventoAcceso.INGRESO,
      ip,
      navegador,
    });

    const accessToken = await this.jwt.signAsync({
      sub: usuario.id,
      rol: usuario.rol,
      correo: usuario.correo,
    });
    return {
      accessToken,
      usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol },
    };
  }

  async logout(usuario: JwtPayload, ip: string, navegador: string) {
    await this.accessLog.registrar({
      usuarioId: usuario.sub,
      correo: usuario.correo,
      evento: EventoAcceso.SALIDA,
      ip,
      navegador,
    });
    return { mensaje: 'Sesion cerrada correctamente' };
  }
}