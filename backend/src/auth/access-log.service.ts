import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Like, Repository } from 'typeorm';
import { AccessLog, EventoAcceso } from './access-log.entity';

@Injectable()
export class AccessLogService {
  constructor(@InjectRepository(AccessLog) private readonly repo: Repository<AccessLog>) { }

  registrar(datos: {
    usuarioId: number;
    correo: string;
    evento: EventoAcceso;
    ip: string;
    navegador: string;
  }) {
    return this.repo.save(
      this.repo.create({
        ...datos,
        ip: datos.ip.slice(0, 45),
        navegador: datos.navegador.slice(0, 255),
      }),
    );
  }

  // Lista la bitacora de la mas reciente a la mas antigua, de a "porPagina" registros.
  // Se puede filtrar por tipo de evento (ingreso/salida) y por parte del correo.
  async listar(filtros: {
    pagina: number;
    porPagina: number;
    evento?: EventoAcceso;
    correo?: string;
  }) {
    const where: FindOptionsWhere<AccessLog> = {};
    if (filtros.evento) where.evento = filtros.evento;
    if (filtros.correo) where.correo = Like(`%${filtros.correo}%`);

    const [registros, total] = await this.repo.findAndCount({
      where,
      order: { fecha: 'DESC', id: 'DESC' },
      skip: (filtros.pagina - 1) * filtros.porPagina,
      take: filtros.porPagina,
    });

    return {
      registros,
      total,
      pagina: filtros.pagina,
      paginas: Math.max(1, Math.ceil(total / filtros.porPagina)),
    };
  }
}