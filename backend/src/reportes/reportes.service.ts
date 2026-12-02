import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { finDiaBolivia, inicioDiaBolivia } from '../pedidos/hora-bolivia';
import { EstadoPedido, Pedido } from '../pedidos/pedido.entity';
import { Plato } from '../platos/plato.entity';

const DIA_MS = 24 * 60 * 60 * 1000;
const VENDIDOS = [
  EstadoPedido.PAGADO,
  EstadoPedido.EN_PREPARACION,
  EstadoPedido.LISTO,
  EstadoPedido.ENTREGADO,
];

const redondear = (n: number) => Math.round(n * 100) / 100;
const diaBolivia = (f: Date) => f.toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Pedido) private readonly pedidos: Repository<Pedido>,
    @InjectRepository(Plato) private readonly platos: Repository<Plato>,
  ) {}

  async resumen(dias: number) {
    const ahora = new Date();
    const desde = inicioDiaBolivia(new Date(ahora.getTime() - (dias - 1) * DIA_MS));
    const hasta = finDiaBolivia(ahora);
    const desdeAnterior = new Date(desde.getTime() - dias * DIA_MS);

    // Los calculos se hacen aqui (no en SQL) para respetar siempre la hora de Bolivia.
    const todos = await this.pedidos.find({
      where: { horaRecojo: Between(desdeAnterior, hasta) },
      relations: { items: true },
    });
    const actuales = todos.filter((p) => p.horaRecojo >= desde);
    const anteriores = todos.filter((p) => p.horaRecojo < desde);

    const vendidos = actuales.filter((p) => VENDIDOS.includes(p.estado));
    const totalVentas = redondear(vendidos.reduce((s, p) => s + p.total, 0));
    const totalAnterior = redondear(
      anteriores.filter((p) => VENDIDOS.includes(p.estado)).reduce((s, p) => s + p.total, 0),
    );
    const variacion =
      totalAnterior > 0 ? redondear(((totalVentas - totalAnterior) / totalAnterior) * 100) : null;

    const porDia = new Map<string, number>();
    for (const p of vendidos) {
      const dia = diaBolivia(p.horaRecojo);
      porDia.set(dia, (porDia.get(dia) ?? 0) + p.total);
    }
    const ventasPorDia = Array.from({ length: dias }, (_, i) => {
      const fecha = diaBolivia(new Date(desde.getTime() + i * DIA_MS));
      return { fecha, total: redondear(porDia.get(fecha) ?? 0) };
    });

    const categorias = new Map(
      (await this.platos.find({ withDeleted: true })).map((p) => [p.id, p.categoria]),
    );
    const unidades = new Map<string, number>();
    const porCategoria = new Map<string, number>();
    for (const p of vendidos) {
      for (const i of p.items) {
        unidades.set(i.nombrePlato, (unidades.get(i.nombrePlato) ?? 0) + i.cantidad);
        const categoria = categorias.get(i.platoId);
        if (categoria) {
          porCategoria.set(
            categoria,
            (porCategoria.get(categoria) ?? 0) + i.precioUnitario * i.cantidad,
          );
        }
      }
    }

    const porEstado = new Map<string, number>();
    for (const p of actuales) porEstado.set(p.estado, (porEstado.get(p.estado) ?? 0) + 1);

    return {
      dias,
      totalVentas,
      pedidosPagados: vendidos.length,
      ticketPromedio: vendidos.length ? redondear(totalVentas / vendidos.length) : 0,
      totalAnterior,
      variacion,
      ventasPorDia,
      platosTop: [...unidades]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([nombre, u]) => ({ nombre, unidades: u })),
      ventasPorCategoria: [...porCategoria].map(([categoria, total]) => ({
        categoria,
        total: redondear(total),
      })),
      pedidosPorEstado: [...porEstado].map(([estado, cantidad]) => ({ estado, cantidad })),
    };
  }
}