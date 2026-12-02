import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Admin } from '../auth/roles.guard';
import { CreatePlatoDto } from './create-plato.dto';
import { PlatosService } from './platos.service';
import { UpdatePlatoDto } from './update-plato.dto';

@ApiTags('Platos (menú)')
@Controller('platos')
export class PlatosController {
  constructor(private readonly platosService: PlatosService) {}

  @Get()
  listar() {
    return this.platosService.listar();
  }

  @Admin()
  @Get('admin/todos')
  listarTodos() {
    return this.platosService.listarTodos();
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.platosService.obtener(id);
  }

  @Admin()
  @Post()
  crear(@Body() dto: CreatePlatoDto) {
    return this.platosService.crear(dto);
  }

  @Admin()
  @Post(':id/foto')
  // Swagger: muestra un selector de archivo para probar la subida de la foto.
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { foto: { type: 'string', format: 'binary' } },
      required: ['foto'],
    },
  })
  @UseInterceptors(
    FileInterceptor('foto', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  subirFoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() foto: Express.Multer.File | undefined,
  ) {
    return this.platosService.guardarFoto(id, foto);
  }

  @Admin()
  @Delete(':id/foto')
  quitarFoto(@Param('id', ParseIntPipe) id: number) {
    return this.platosService.quitarFoto(id);
  }

  @Admin()
  @Patch(':id/restaurar')
  restaurar(@Param('id', ParseIntPipe) id: number) {
    return this.platosService.restaurar(id);
  }

  @Admin()
  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePlatoDto) {
    return this.platosService.actualizar(id, dto);
  }

  @Admin()
  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.platosService.eliminar(id);
  }
}