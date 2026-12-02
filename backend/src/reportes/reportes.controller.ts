import {
  BadRequestException,
  Controller,
  Get,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Admin } from '../auth/roles.guard';
import { ReportesPdfService } from './reportes-pdf.service';
import { ReportesService } from './reportes.service';

// Valida el periodo para que solo se acepten 7, 30 o 90 dias (30 por defecto).
function leerDias(dias?: string): number {
  const n = dias === undefined ? 30 : Number(dias);
  if (![7, 30, 90].includes(n)) {
    throw new BadRequestException('El periodo debe ser de 7, 30 o 90 dias');
  }
  return n;
}

@ApiTags('Reportes')
@Controller('reportes')
export class ReportesController {
  constructor(
    private readonly reportesService: ReportesService,
    private readonly reportesPdfService: ReportesPdfService,
  ) {}

  @Admin()
  @Get('resumen')
  resumen(@Query('dias') dias?: string) {
    return this.reportesService.resumen(leerDias(dias));
  }

  // GET /reportes/pdf?dias=30 -> descarga "reporte-ganancias-AAAA-MM-DD.pdf"
  @Admin()
  @Get('pdf')
  @ApiProduces('application/pdf')
  @ApiOkResponse({ description: 'Archivo PDF del reporte de ganancias' })
  async pdf(@Query('dias') dias?: string) {
    const archivo = await this.reportesPdfService.generar(leerDias(dias));
    const hoy = new Date().toLocaleDateString('en-CA', {
      timeZone: 'America/La_Paz',
    });
    return new StreamableFile(archivo, {
      type: 'application/pdf',
      disposition: `attachment; filename="reporte-ganancias-${hoy}.pdf"`,
    });
  }
}