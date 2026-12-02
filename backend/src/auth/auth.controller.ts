import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { RecoveryService } from './recovery.service';
import { Autenticado, JwtPayload } from './jwt-auth.guard';
import { LoginDto } from './login.dto';
import { RestablecerPasswordDto, SolicitarCodigoDto } from './recuperacion.dto';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly captchaService: CaptchaService,
    private readonly recovery: RecoveryService,
  ) {}

  private origen(req: Request) {
    return {
      ip: req.ip ?? 'desconocida',
      navegador: req.headers['user-agent'] ?? 'desconocido',
    };
  }

  @Get('captcha')
  captcha() {
    return this.captchaService.generar();
  }

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    const { ip, navegador } = this.origen(req);
    return this.authService.login(dto, ip, navegador);
  }

  @Autenticado()
  @Post('logout')
  logout(@Req() req: Request & { user: JwtPayload }) {
    const { ip, navegador } = this.origen(req);
    return this.authService.logout(req.user, ip, navegador);
  }

  @Post('olvide-password')
  solicitarCodigo(@Body() dto: SolicitarCodigoDto) {
    return this.recovery.solicitarCodigo(dto);
  }

  @Post('restablecer-password')
  restablecer(@Body() dto: RestablecerPasswordDto) {
    return this.recovery.restablecer(dto);
  }
}