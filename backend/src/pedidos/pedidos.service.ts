import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, LessThan, Repository } from 'typeorm';
import { Categoria, Plato } from '../platos/plato.entity';
import { CreatePedidoDto } from './pedido.dto';
import { EstadoPedido, Pedido, PedidoItem } from './pedido.entity';
import {
  DIAS_SEMANA,
  diaSemanaBolivia,
  finDiaBolivia,
  inicioDiaBolivia,
  minutosDelDiaBolivia,
  textoAMinutos,
} from './hora-bolivia';

const MAX_DIAS_ADELANTE = 7;
const MAX_SIN_CONFIRMAR = 3;
const DIA_MS = 24 * 60 * 60 * 1000;

const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  [EstadoPedido.PENDIENTE_PAGO]: [EstadoPedido.PAGADO, EstadoPedido.CANCELADO],
  [EstadoPedido.PAGO_REPORTADO]: [EstadoPedido.PAGADO, EstadoPedido.CANCELADO],
  [EstadoPedido.PAGADO]: [EstadoPedido.EN_PREPARACION, EstadoPedido.CANCELADO],
  [EstadoPedido.EN_PREPARACION]: [EstadoPedido.LISTO, EstadoPedido.CANCELADO],
  [EstadoPedido.LISTO]: [EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO],
  [EstadoPedido.ENTREGADO]: [],
  [EstadoPedido.CANCELADO]: [],
};

@Injectable()
export class PedidosService {
  private readonly anticipacionMin: number;
  private readonly venceMin: number;
  private readonly desdeTxt: string;
  private readonly hastaTxt: string;

  constructor(
    @InjectRepository(Pedido) private readonly repo: Repository<Pedido>,
    private readonly dataSource: DataSource,
    config: ConfigService,
  ) {
    this.anticipacionMin = Number(config.get('PEDIDO_ANTICIPACION_MIN', 60));
    this.venceMin = Number(config.get('PEDIDO_VENCE_MIN', 30));
    this.desdeTxt = config.get<string>('PEDIDO_HORA_DESDE', '08:00');
    this.hastaTxt = config.get<string>('PEDIDO_HORA_HASTA', '20:00');
  }

  // ---------- Cliente ----------

  async crear(clienteId: number, dto: CreatePedidoDto) {
    await this.expirarVencidos();

    const sinConfirmar = await this.repo.count({
      where: {
        clienteId,
        estado: In([EstadoPedido.PENDIENTE_PAGO, EstadoPedido.PAGO_REPORTADO]),
      },
    });
    if (sinConfirmar >= MAX_SIN_CONFIRMAR) {
      throw new BadRequestException(
        `Tienes ${sinConfirmar} pedidos sin pagar o sin confirmar. Espera su confirmacion antes de hacer otro`,
      );
    }

    const hora = new Date(dto.horaRecojo);
    this.validarHora(hora);

    return this.dataSource.transaction(async (m) => {
      const ids = [...new Set(dto.items.map((i) => i.platoId))];
      // Bloquea las filas de los platos para que dos pedidos simultaneos no superen el cupo.
      const platos = await m.find(Plato, {
        where: { id: In(ids) },
        lock: { mode: 'pessimistic_write' },
      });
      const porId = new Map(platos.map((p) => [p.id, p]));

      const cantidadPorPlato = new Map<number, number>();
      for (const item of dto.items) {
        cantidadPorPlato.set(
          item.platoId,
          (cantidadPorPlato.get(item.platoId) ?? 0) + item.cantidad,
        );
      }

      const dia = diaSemanaBolivia(hora);
      for (const [platoId, cantidad] of cantidadPorPlato) {
        const plato = porId.get(platoId);
        if (!plato) throw new BadRequestException(`El plato ${platoId} no existe`);
        if (!plato.disponible) {
          throw new BadRequestException(`"${plato.nombre}" esta agotado`);
        }
        this.validarDia(plato, dia);

        if (plato.cupoDiario !== null) {
          const quedan = plato.cupoDiario - (await this.reservados(m, plato.id, hora));
          if (cantidad > quedan) {
            throw new BadRequestException(
              quedan <= 0
                ? `"${plato.nombre}" ya no tiene cupo para ese dia`
                : `Solo quedan ${quedan} unidad(es) de "${plato.nombre}" para ese dia`,
            );
          }
        }
      }

      const items = dto.items.map((i) => {
        const plato = porId.get(i.platoId) as Plato;
        return m.create(PedidoItem, {
          platoId: plato.id,
          nombrePlato: plato.nombre,
          precioUnitario: plato.precio,
          cantidad: i.cantidad,
          nota: i.nota?.trim() ? i.nota.trim() : null,
        });
      });
      const total =
        Math.round(items.reduce((s, i) => s + i.precioUnitario * i.cantidad, 0) * 100) / 100;

      const pedido = m.create(Pedido, {
        clienteId,
        estado: EstadoPedido.PENDIENTE_PAGO,
        horaRecojo: hora,
        total,
        notas: dto.notas?.trim() ? dto.notas.trim() : null,
        venceEn: new Date(Date.now() + this.venceMin * 60000),
        items,
      });
      return m.save(pedido);
    });
  }

  async misPedidos(clienteId: number) {
    await this.expirarVencidos();
    return this.repo.find({
      where: { clienteId },
      relations: { items: true },
      order: { creadoEn: 'DESC' },
    });
  }

  async reportarPago(id: number, clienteId: number, referenciaPago: string) {
    await this.expirarVencidos();
    const pedido = await this.obtenerDeCliente(id, clienteId);
    if (pedido.estado !== EstadoPedido.PENDIENTE_PAGO) {
      throw new BadRequestException(
        'Solo se puede reportar el pago de un pedido pendiente de pago',
      );
    }
    await this.repo.update(id, {
      estado: EstadoPedido.PAGO_REPORTADO,
      referenciaPago: referenciaPago.trim(),
    });
    return this.obtenerDeCliente(id, clienteId);
  }

  async cancelar(id: number, clienteId: number) {
    await this.expirarVencidos();
    const pedido = await this.obtenerDeCliente(id, clienteId);
    if (
      pedido.estado !== EstadoPedido.PENDIENTE_PAGO &&
      pedido.estado !== EstadoPedido.PAGO_REPORTADO
    ) {
      throw new BadRequestException(
        'Este pedido ya no se puede cancelar desde la cuenta. Comunicate con el restaurante',
      );
    }
    await this.repo.update(id, { estado: EstadoPedido.CANCELADO });
    return this.obtenerDeCliente(id, clienteId);
  }

  // ---------- Administrador ----------

  async listarAdmin(estado?: EstadoPedido) {
    await this.expirarVencidos();
    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoin('p.cliente', 'c')
      .addSelect(['c.id', 'c.nombre', 'c.telefono'])
      .leftJoinAndSelect('p.items', 'i')
      .orderBy('p.horaRecojo', 'ASC');

    if (estado) {
      qb.where('p.estado = :estado', { estado });
    } else {
      qb.where('p.estado NOT IN (:...finales)', {
        finales: [EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO],
      });
    }
    return qb.getMany();
  }

  async cambiarEstado(id: number, nuevo: EstadoPedido) {
    await this.expirarVencidos();
    const pedido = await this.repo.findOne({ where: { id } });
    if (!pedido) throw new NotFoundException('El pedido no existe');
    if (!TRANSICIONES[pedido.estado].includes(nuevo)) {
      throw new BadRequestException(`No se puede pasar de "${pedido.estado}" a "${nuevo}"`);
    }
    await this.repo.update(id, {
      estado: nuevo,
      ...(nuevo === EstadoPedido.PAGADO ? { pagadoEn: new Date() } : {}),
    });
    return this.repo.findOne({ where: { id }, relations: { items: true } });
  }

  // ---------- Internos ----------

  private async obtenerDeCliente(id: number, clienteId: number) {
    const pedido = await this.repo.findOne({
      where: { id, clienteId },
      relations: { items: true },
    });
    if (!pedido) throw new NotFoundException('El pedido no existe');
    return pedido;
  }

  // Los pedidos sin pagar que superan su plazo se cancelan y liberan su cupo.
  private async expirarVencidos() {
    await this.repo.update(
      { estado: EstadoPedido.PENDIENTE_PAGO, venceEn: LessThan(new Date()) },
      { estado: EstadoPedido.CANCELADO },
    );
  }

  private validarHora(hora: Date) {
    if (Number.isNaN(hora.getTime())) {
      throw new BadRequestException('La fecha de recojo no es valida');
    }
    const ahora = Date.now();
    if (hora.getTime() < ahora + this.anticipacionMin * 60000) {
      throw new BadRequestException(
        `El pedido debe hacerse con al menos ${this.anticipacionMin} minutos de anticipacion`,
      );
    }
    if (hora.getTime() > ahora + MAX_DIAS_ADELANTE * DIA_MS) {
      throw new BadRequestException(
        `No se aceptan pedidos con mas de ${MAX_DIAS_ADELANTE} dias de anticipacion`,
      );
    }
    const minutos = minutosDelDiaBolivia(hora);
    if (minutos < textoAMinutos(this.desdeTxt) || minutos > textoAMinutos(this.hastaTxt)) {
      throw new BadRequestException(
        `La hora de recojo debe estar entre las ${this.desdeTxt} y las ${this.hastaTxt}`,
      );
    }
  }

  private validarDia(plato: Plato, dia: number) {
    if (plato.categoria === Categoria.ALMUERZO) {
      if (dia < 1 || dia > 5) {
        throw new BadRequestException(
          `"${plato.nombre}" es un almuerzo y solo se sirve de lunes a viernes`,
        );
      }
      if (plato.diaSemana !== null && plato.diaSemana !== dia) {
        throw new BadRequestException(
          `"${plato.nombre}" solo se sirve el dia ${DIAS_SEMANA[plato.diaSemana]}`,
        );
      }
    } else if (dia !== 0 && dia !== 6) {
      throw new BadRequestException(`"${plato.nombre}" solo se sirve sabados y domingos`);
    }
  }

  private async reservados(m: EntityManager, platoId: number, hora: Date): Promise<number> {
    const resultado = await m
      .createQueryBuilder(PedidoItem, 'i')
      .innerJoin('i.pedido', 'p')
      .select('COALESCE(SUM(i.cantidad), 0)', 'total')
      .where('i.platoId = :platoId', { platoId })
      .andWhere('p.horaRecojo >= :inicio AND p.horaRecojo < :fin', {
        inicio: inicioDiaBolivia(hora),
        fin: finDiaBolivia(hora),
      })
      .andWhere('p.estado <> :cancelado', { cancelado: EstadoPedido.CANCELADO })
      .getRawOne<{ total: string }>();
    return Number(resultado?.total ?? 0);
  }
}