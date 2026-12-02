import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Pedido } from '../pedidos/pedido.entity';
import { Mesa, Reserva } from './reserva.entity';
import { MesasController, ReservasController } from './reservas.controller';
import { MesasService, ReservasService } from './reservas.service';

@Module({
  imports: [TypeOrmModule.forFeature([Mesa, Reserva, Pedido]), AuthModule],
  controllers: [MesasController, ReservasController],
  providers: [MesasService, ReservasService],
})
export class ReservasModule {}