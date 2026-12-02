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
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Autenticado, JwtPayload } from '../auth/jwt-auth.guard';
import { Admin } from '../auth/roles.guard';
import { CambiarEstadoDto, CreatePedidoDto, ReportarPagoDto } from './pedido.dto';
import { EstadoPedido } from './pedido.entity';
import { PedidosService } from './pedidos.service';

type ReqUsuario = Request & { user: JwtPayload };

@ApiTags('Pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Autenticado()
  @Post()
  crear(@Req() req: ReqUsuario, @Body() dto: CreatePedidoDto) {
    return this.pedidosService.crear(req.user.sub, dto);
  }

  @Autenticado()
  @Get('mios')
  mios(@Req() req: ReqUsuario) {
    return this.pedidosService.misPedidos(req.user.sub);
  }

  @Autenticado()
  @Post(':id/reportar-pago')
  reportarPago(
    @Req() req: ReqUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReportarPagoDto,
  ) {
    return this.pedidosService.reportarPago(id, req.user.sub, dto.referenciaPago);
  }

  @Autenticado()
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