import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Plato } from './plato.entity';
import { PlatosController } from './platos.controller';
import { PlatosService } from './platos.service';

@Module({
  imports: [TypeOrmModule.forFeature([Plato]), AuthModule],
  controllers: [PlatosController],
  providers: [PlatosService],
})
export class PlatosModule {}