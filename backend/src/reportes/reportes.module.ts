import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Pedido } from '../pedidos/pedido.entity';
import { Plato } from '../platos/plato.entity';
import { ReportesController } from './reportes.controller';
import { ReportesPdfService } from './reportes-pdf.service';
import { ReportesService } from './reportes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Pedido, Plato]), AuthModule],
  controllers: [ReportesController],
  providers: [ReportesService, ReportesPdfService],
})
export class ReportesModule {}