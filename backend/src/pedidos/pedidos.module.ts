import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Plato } from '../platos/plato.entity';
import { Pedido, PedidoItem } from './pedido.entity';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';

@Module({
  imports: [TypeOrmModule.forFeature([Pedido, PedidoItem, Plato]), AuthModule],
  controllers: [PedidosController],
  providers: [PedidosService],
})
export class PedidosModule {}