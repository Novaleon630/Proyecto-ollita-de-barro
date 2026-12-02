import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { EventoAcceso } from './access-log.entity';
import { AccessLogService } from './access-log.service';
import { Admin } from './roles.guard';

const POR_PAGINA = 20;

@ApiTags('Bitácora de accesos')
@Controller('bitacora')
export class AccessLogController {
  constructor(private readonly accessLog: AccessLogService) {}

  // GET /bitacora?pagina=1&evento=ingreso&correo=juan
  // Solo el administrador puede ver quien entro y salio del sistema.
  @Admin()
  @Get()
  listar(
    @Query('pagina') pagina?: string,
    @Query('evento') evento?: string,
    @Query('correo') correo?: string,
  ) {
    const n = pagina === undefined ? 1 : Number(pagina);
    if (!Number.isInteger(n) || n < 1) {
      throw new BadRequestException('La pagina debe ser un numero entero mayor a 0');
    }

    const eventos: string[] = Object.values(EventoAcceso);
    if (evento && !eventos.includes(evento)) {
      throw new BadRequestException('El evento debe ser "ingreso" o "salida"');
    }

    const texto = correo?.trim();
    if (texto && texto.length > 150) {
      throw new BadRequestException('El correo a buscar es demasiado largo');
    }

    return this.accessLog.listar({
      pagina: n,
      porPagina: POR_PAGINA,
      evento: (evento || undefined) as EventoAcceso | undefined,
      correo: texto || undefined,
    });
  }
}