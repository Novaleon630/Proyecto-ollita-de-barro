import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, LessThan, MoreThanOrEqual, Repository } from 'typeorm';
import { finDiaBolivia, inicioDiaBolivia, minutosDelDiaBolivia, textoAMinutos } from '../pedidos/hora-bolivia';
import { EstadoPedido, Pedido } from '../pedidos/pedido.entity';
import { CreateMesaDto, CreateReservaDto, UpdateMesaDto } from './reserva.dto';
import { EstadoReserva, Mesa, Reserva } from './reserva.entity';

const MAX_DIAS_ADELANTE = 30;
const MAX_PENDIENTES = 2;
const DIA_MS = 24 * 60 * 60 * 1000;
const ACTIVAS = [EstadoReserva.PENDIENTE, EstadoReserva.CONFIRMADA];

const TRANSICIONES: Record<EstadoReserva, EstadoReserva[]> = {
  [EstadoReserva.PENDIENTE]: [EstadoReserva.CONFIRMADA, EstadoReserva.CANCELADA],
  [EstadoReserva.CONFIRMADA]: [
    EstadoReserva.COMPLETADA,
    EstadoReserva.NO_ASISTIO,
    EstadoReserva.CANCELADA,
  ],
  [EstadoReserva.COMPLETADA]: [],
  [EstadoReserva.NO_ASISTIO]: [],
  [EstadoReserva.CANCELADA]: [],
};

@Injectable()
export class MesasService {
  constructor(
    @InjectRepository(Mesa) private readonly repo: Repository<Mesa>,
    @InjectRepository(Reserva) private readonly reservas: Repository<Reserva>,
  ) { }

  listar() {
    return this.repo.find({ order: { nombre: 'ASC' } });
  }

  crear(dto: CreateMesaDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async actualizar(id: number, dto: UpdateMesaDto) {
    const mesa = await this.obtener(id);
    Object.assign(mesa, dto);
    return this.repo.save(mesa);
  }

  async eliminar(id: number) {
    await this.obtener(id);
    const futuras = await this.reservas.count({
      where: { mesaId: id, estado: In(ACTIVAS), fin: MoreThanOrEqual(new Date()) },
    });
    if (futuras > 0) {
      throw new BadRequestException(
        'La mesa tiene reservas pendientes o confirmadas. Cancelalas antes de eliminarla',
      );
    }
    await this.repo.softDelete(id);
    return { mensaje: 'Mesa eliminada' };
  }

  private async obtener(id: number) {
    const mesa = await this.repo.findOne({ where: { id } });
    if (!mesa) throw new NotFoundException('La mesa no existe');
    return mesa;
  }
}

@Injectable()
export class ReservasService {
  private readonly duracionMin: number;
  private readonly anticipacionMin: number;
  private readonly venceHoras: number;
  private readonly desdeTxt: string;
  private readonly hastaTxt: string;
  private readonly maxSimultaneas: number;

  constructor(
    @InjectRepository(Reserva) private readonly repo: Repository<Reserva>,
    @InjectRepository(Pedido) private readonly pedidosRepo: Repository<Pedido>,
    private readonly dataSource: DataSource,
    config: ConfigService,
  ) {
    this.duracionMin = Number(config.get('RESERVA_DURACION_MIN', 120));
    this.anticipacionMin = Number(config.get('RESERVA_ANTICIPACION_MIN', 120));
    this.venceHoras = Number(config.get('RESERVA_VENCE_HORAS', 24));
    this.desdeTxt = config.get<string>('RESERVA_HORA_DESDE', '08:00');
    this.hastaTxt = config.get<string>('RESERVA_HORA_HASTA', '20:00');
    this.maxSimultaneas = Number(config.get('RESERVA_MAX_SIMULTANEAS', 7));
  }

  // ---------- Publico ----------

  async disponibilidad(inicioIso: string, personas: number) {
    await this.expirarVencidas();
    const inicio = new Date(inicioIso);
    this.validarInicio(inicio);
    const fin = this.calcularFin(inicio);
    const libres = await this.mesasLibres(this.dataSource.manager, personas, inicio, fin, false);
    return { disponible: libres.length > 0, mesasLibres: libres.length };
  }

  // ---------- Cliente ----------

  async crear(clienteId: number, dto: CreateReservaDto) {
    await this.expirarVencidas();

    const pendientes = await this.repo.count({
      where: { clienteId, estado: EstadoReserva.PENDIENTE },
    });
    if (pendientes >= MAX_PENDIENTES) {
      throw new BadRequestException(
        `Ya tienes ${pendientes} reservas pendientes de confirmacion. Espera su respuesta antes de reservar otra`,
      );
    }

    const inicio = new Date(dto.inicio);
    this.validarInicio(inicio);
    const fin = this.calcularFin(inicio);

    if (dto.pedidoId) await this.validarPedido(dto.pedidoId, clienteId, inicio);

    return this.dataSource.transaction(async (m) => {
      const libres = await this.mesasLibres(m, dto.personas, inicio, fin, true);
      const mesa = libres[0];
      if (!mesa) {
        throw new BadRequestException(
          'No hay mesas disponibles para ese horario y esa cantidad de personas. Prueba otro horario',
        );
      }
      const reserva = m.create(Reserva, {
        clienteId,
        mesaId: mesa.id,
        mesaNombre: mesa.nombre,
        inicio,
        fin,
        personas: dto.personas,
        notas: dto.notas?.trim() ? dto.notas.trim() : null,
        pedidoId: dto.pedidoId ?? null,
        venceEn: new Date(Math.min(Date.now() + this.venceHoras * 3600000, inicio.getTime())),
      });
      return m.save(reserva);
    });
  }

  async misReservas(clienteId: number) {
    await this.expirarVencidas();
    return this.repo.find({ where: { clienteId }, order: { inicio: 'DESC' } });
  }

  async cancelar(id: number, clienteId: number) {
    await this.expirarVencidas();
    const reserva = await this.repo.findOne({ where: { id, clienteId } });
    if (!reserva) throw new NotFoundException('La reserva no existe');
    if (!ACTIVAS.includes(reserva.estado)) {
      throw new BadRequestException('Esta reserva ya no se puede cancelar');
    }
    await this.repo.update(id, { estado: EstadoReserva.CANCELADA });
    return this.repo.findOne({ where: { id } });
  }

  // ---------- Administrador ----------

  async listarAdmin(estado?: EstadoReserva, fecha?: string) {
    await this.expirarVencidas();
    const qb = this.repo
      .createQueryBuilder('r')
      .leftJoin('r.cliente', 'c')
      .addSelect(['c.id', 'c.nombre', 'c.telefono'])
      .orderBy('r.inicio', 'ASC');

    if (estado) {
      qb.where('r.estado = :estado', { estado });
    } else {
      qb.where('r.estado IN (:...activas)', { activas: ACTIVAS });
    }
    if (fecha) {
      const dia = new Date(`${fecha}T12:00:00-04:00`);
      if (Number.isNaN(dia.getTime())) throw new BadRequestException('Fecha no valida');
      qb.andWhere('r.inicio >= :desde AND r.inicio < :hasta', {
        desde: inicioDiaBolivia(dia),
        hasta: finDiaBolivia(dia),
      });
    }
    const reservas = await qb.getMany();

    // Si la reserva tiene un pedido asociado, se incluyen sus platos.
    const ids = reservas.map((r) => r.pedidoId).filter((id): id is number => id !== null);
    const pedidos = ids.length
      ? await this.pedidosRepo.find({ where: { id: In(ids) }, relations: { items: true } })
      : [];
    const porId = new Map(pedidos.map((p) => [p.id, p]));
    return reservas.map((r) => ({
      ...r,
      pedido: r.pedidoId ? (porId.get(r.pedidoId) ?? null) : null,
    }));
  }

  async cambiarEstado(id: number, nuevo: EstadoReserva) {
    await this.expirarVencidas();
    const reserva = await this.repo.findOne({ where: { id } });
    if (!reserva) throw new NotFoundException('La reserva no existe');
    if (!TRANSICIONES[reserva.estado].includes(nuevo)) {
      throw new BadRequestException(`No se puede pasar de "${reserva.estado}" a "${nuevo}"`);
    }
    await this.repo.update(id, { estado: nuevo });
    return this.repo.findOne({ where: { id } });
  }

  // ---------- Internos ----------

  // Las reservas sin confirmar que superan su plazo se cancelan y liberan la mesa.
  private async expirarVencidas() {
    await this.repo.update(
      { estado: EstadoReserva.PENDIENTE, venceEn: LessThan(new Date()) },
      { estado: EstadoReserva.CANCELADA },
    );
  }

  private calcularFin(inicio: Date) {
    return new Date(inicio.getTime() + this.duracionMin * 60000);
  }

  private validarInicio(inicio: Date) {
    if (Number.isNaN(inicio.getTime())) {
      throw new BadRequestException('La fecha de la reserva no es valida');
    }
    const ahora = Date.now();
    if (inicio.getTime() < ahora + this.anticipacionMin * 60000) {
      throw new BadRequestException(
        `La reserva debe hacerse con al menos ${this.anticipacionMin} minutos de anticipacion`,
      );
    }
    if (inicio.getTime() > ahora + MAX_DIAS_ADELANTE * DIA_MS) {
      throw new BadRequestException(
        `No se aceptan reservas con mas de ${MAX_DIAS_ADELANTE} dias de anticipacion`,
      );
    }
    const minutos = minutosDelDiaBolivia(inicio);
    if (minutos < textoAMinutos(this.desdeTxt) || minutos > textoAMinutos(this.hastaTxt)) {
      throw new BadRequestException(
        `La hora de la reserva debe estar entre las ${this.desdeTxt} y las ${this.hastaTxt}`,
      );
    }
  }

  private async validarPedido(pedidoId: number, clienteId: number, inicio: Date) {
    const pedido = await this.pedidosRepo.findOne({ where: { id: pedidoId, clienteId } });
    if (!pedido || pedido.estado === EstadoPedido.CANCELADO) {
      throw new BadRequestException('El pedido no existe, no es tuyo o esta cancelado');
    }
    if (inicioDiaBolivia(pedido.horaRecojo).getTime() !== inicioDiaBolivia(inicio).getTime()) {
      throw new BadRequestException('El pedido es de un dia distinto al de la reserva');
    }
  }

  // Mesas activas que alcanzan para el grupo y no tienen otra reserva que se cruce, de menor a mayor capacidad.
  private async mesasLibres(
    m: EntityManager,
    personas: number,
    inicio: Date,
    fin: Date,
    bloquear: boolean,
  ): Promise<Mesa[]> {

    const simultaneas = await m
      .createQueryBuilder(Reserva, 'r')
      .where('r.estado IN (:...activas)', { activas: ACTIVAS })
      .andWhere('r.inicio < :fin AND r.fin > :inicio', { inicio, fin })
      .getCount();
    if (simultaneas >= this.maxSimultaneas) return [];
    
    const candidatas = await m.find(Mesa, {
      where: { activa: true, capacidad: MoreThanOrEqual(personas) },
      order: { capacidad: 'ASC', id: 'ASC' },
      lock: bloquear ? ({ mode: 'pessimistic_write' } as const) : undefined,
    });

    const libres: Mesa[] = [];
    for (const mesa of candidatas) {
      const cruces = await m
        .createQueryBuilder(Reserva, 'r')
        .where('r.mesaId = :mesaId', { mesaId: mesa.id })
        .andWhere('r.estado IN (:...activas)', { activas: ACTIVAS })
        .andWhere('r.inicio < :fin AND r.fin > :inicio', { inicio, fin })
        .getCount();
      if (cruces === 0) libres.push(mesa);
    }
    return libres;
  }
}