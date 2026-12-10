import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PlatosModule } from './platos/platos.module';
import { UsersModule } from './users/users.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { ReservasModule } from './reservas/reservas.module';
import { ReportesModule } from './reportes/reportes.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get('DB_PORT')),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: true,
        ssl:
          config.get<string>('DB_SSL') === 'true'
            ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
            : undefined,
        // TiDB Cloud corta las conexiones que pasan ~5 minutos sin uso.
        // Asi el backend cierra las conexiones quietas despues de 1 minuto y abre otras nuevas.
        extra: { maxIdle: 1, idleTimeout: 60000 },

      }),
    }),
    UsersModule,
    AuthModule,
    PlatosModule,
    PedidosModule,
    ReservasModule,
    ReportesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }