import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessLog, EventoAcceso } from './access-log.entity';

@Injectable()
export class AccessLogService {
  constructor(@InjectRepository(AccessLog) private readonly repo: Repository<AccessLog>) {}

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
}