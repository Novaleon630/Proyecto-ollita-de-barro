import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { AccessLogController } from './access-log.controller';
import { AccessLog } from './access-log.entity';
import { AccessLogService } from './access-log.service';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { AuthController } from './auth.controller';
import { MailService } from './mail.service';
import { RecoveryService } from './recovery.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, AccessLog]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: 3600 },
      }),
    }),
  ],
  controllers: [AuthController, AccessLogController],
  providers: [AuthService, CaptchaService, AccessLogService, MailService, RecoveryService],
  exports: [JwtModule],
})
export class AuthModule { }