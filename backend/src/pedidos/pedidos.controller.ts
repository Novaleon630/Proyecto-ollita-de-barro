import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard, JwtPayload } from '../auth/jwt-auth.guard';
import { Admin } from '../auth/roles.guard';
import { CambiarEstadoDto, CreatePedidoDto, ReportarPagoDto } from './pedido.dto';
import { EstadoPedido } from './pedido.entity';
import { PedidosService } from './pedidos.service';

type ReqUsuario = Request & { user: JwtPayload };

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  crear(@Req() req: ReqUsuario, @Body() dto: CreatePedidoDto) {
    return this.pedidosService.crear(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mios')
  mios(@Req() req: ReqUsuario) {
    return this.pedidosService.misPedidos(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/reportar-pago')
  reportarPago(
    @Req() req: ReqUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReportarPagoDto,
  ) {
    return this.pedidosService.reportarPago(id, req.user.sub, dto.referenciaPago);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/cancelar')
  cancelar(@Req() req: ReqUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.cancelar(id, req.user.sub);
  }

  @Admin()
  @Get()
  listar(@Query('estado') estado?: string) {
    if (estado && !(Object.values(EstadoPedido) as string[]).includes(estado)) {
      throw new BadRequestException('Estado no valido');
    }
    return this.pedidosService.listarAdmin(estado as EstadoPedido | undefined);
  }

  @Admin()
  @Patch(':id/estado')
  cambiarEstado(@Param('id', ParseIntPipe) id: number, @Body() dto: CambiarEstadoDto) {
    return this.pedidosService.cambiarEstado(id, dto.estado);
  }
}