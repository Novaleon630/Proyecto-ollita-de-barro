import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
import {
  CambiarEstadoReservaDto,
  CreateMesaDto,
  CreateReservaDto,
  DisponibilidadDto,
  UpdateMesaDto,
} from './reserva.dto';
import { EstadoReserva } from './reserva.entity';
import { MesasService, ReservasService } from './reservas.service';

type ReqUsuario = Request & { user: JwtPayload };

@ApiTags('Mesas')
@Controller('mesas')
export class MesasController {
  constructor(private readonly mesasService: MesasService) {}

  @Admin()
  @Get()
  listar() {
    return this.mesasService.listar();
  }

  @Admin()
  @Post()
  crear(@Body() dto: CreateMesaDto) {
    return this.mesasService.crear(dto);
  }

  @Admin()
  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMesaDto) {
    return this.mesasService.actualizar(id, dto);
  }

  @Admin()
  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.mesasService.eliminar(id);
  }
}

@ApiTags('Reservas')
@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Get('disponibilidad')
  disponibilidad(@Query() q: DisponibilidadDto) {
    return this.reservasService.disponibilidad(q.inicio, Number(q.personas));
  }

  @Autenticado()
  @Post()
  crear(@Req() req: ReqUsuario, @Body() dto: CreateReservaDto) {
    return this.reservasService.crear(req.user.sub, dto);
  }

  @Autenticado()
  @Get('mias')
  mias(@Req() req: ReqUsuario) {
    return this.reservasService.misReservas(req.user.sub);
  }

  @Autenticado()
  @Post(':id/cancelar')
  cancelar(@Req() req: ReqUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.reservasService.cancelar(id, req.user.sub);
  }

  @Admin()
  @Get()
  listar(@Query('estado') estado?: string, @Query('fecha') fecha?: string) {
    if (estado && !(Object.values(EstadoReserva) as string[]).includes(estado)) {
      throw new BadRequestException('Estado no valido');
    }
    if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      throw new BadRequestException('La fecha debe tener el formato AAAA-MM-DD');
    }
    return this.reservasService.listarAdmin(estado as EstadoReserva | undefined, fecha);
  }

  @Admin()
  @Patch(':id/estado')
  cambiarEstado(@Param('id', ParseIntPipe) id: number, @Body() dto: CambiarEstadoReservaDto) {
    return this.reservasService.cambiarEstado(id, dto.estado);
  }
}