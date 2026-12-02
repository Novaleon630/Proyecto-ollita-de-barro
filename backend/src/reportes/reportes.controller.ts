import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Admin } from '../auth/roles.guard';
import { ReportesService } from './reportes.service';

@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Admin()
  @Get('resumen')
  resumen(@Query('dias') dias?: string) {
    const n = dias === undefined ? 30 : Number(dias);
    if (![7, 30, 90].includes(n)) {
      throw new BadRequestException('El periodo debe ser de 7, 30 o 90 dias');
    }
    return this.reportesService.resumen(n);
  }
}