import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import { Repository } from 'typeorm';
import { CreatePlatoDto } from './create-plato.dto';
import { DIR_FOTOS, RUTA_PUBLICA_FOTOS } from './fotos';
import { Plato } from './plato.entity';
import { UpdatePlatoDto } from './update-plato.dto';

const ORDEN = { categoria: 'ASC', diaSemana: 'ASC', nombre: 'ASC' } as const;

@Injectable()
export class PlatosService {
  constructor(@InjectRepository(Plato) private readonly repo: Repository<Plato>) {}

  listar() {
    return this.repo.find({ order: ORDEN });
  }

  listarTodos() {
    return this.repo.find({ withDeleted: true, order: ORDEN });
  }

  async obtener(id: number) {
    const plato = await this.repo.findOne({ where: { id } });
    if (!plato) throw new NotFoundException('El plato no existe');
    return plato;
  }

  crear(dto: CreatePlatoDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async actualizar(id: number, dto: UpdatePlatoDto) {
    const plato = await this.obtener(id);
    Object.assign(plato, dto);
    return this.repo.save(plato);
  }

  async eliminar(id: number) {
    await this.obtener(id);
    await this.repo.softDelete(id);
    return { mensaje: 'Plato eliminado' };
  }

  async restaurar(id: number) {
    const plato = await this.repo.findOne({ where: { id }, withDeleted: true });
    if (!plato) throw new NotFoundException('El plato no existe');
    if (!plato.eliminadoEn) throw new BadRequestException('El plato no esta eliminado');
    await this.repo.restore(id);
    return this.obtener(id);
  }

  // ---------- Fotos ----------

  async guardarFoto(id: number, archivo: Express.Multer.File | undefined) {
    const plato = await this.obtener(id);
    if (!archivo || archivo.size === 0) {
      throw new BadRequestException('Falta el archivo de la foto (campo "foto")');
    }
    // Se revisa el contenido real del archivo, no solo el tipo que declara el navegador.
    const extension = this.detectarExtension(archivo.buffer);
    if (!extension) {
      throw new BadRequestException('Formato no valido. Usa una imagen JPG, PNG o WebP');
    }

    // La foto se guarda en la base de datos. El ?v= cambia en cada subida para que
    // el navegador no muestre la foto vieja guardada en su cache.
    const anterior = plato.imagenUrl;
    plato.fotoDatos = archivo.buffer;
    plato.fotoTipo = extension === 'jpg' ? 'image/jpeg' : `image/${extension}`;
    plato.imagenUrl = `/platos/${id}/foto?v=${Date.now()}`;
    await this.repo.save(plato);
    await this.borrarArchivo(anterior);
    return this.obtener(id);
  }

  async quitarFoto(id: number) {
    const plato = await this.obtener(id);
    const anterior = plato.imagenUrl;
    plato.imagenUrl = null;
    plato.fotoDatos = null;
    plato.fotoTipo = null;
    await this.repo.save(plato);
    await this.borrarArchivo(anterior);
    return this.obtener(id);
  }

  async obtenerFoto(id: number) {
    const plato = await this.repo.findOne({
      where: { id },
      withDeleted: true, // el admin tambien ve las fotos de los platos eliminados
      select: { id: true, fotoDatos: true, fotoTipo: true },
    });
    if (!plato?.fotoDatos || !plato.fotoTipo) {
      throw new NotFoundException('El plato no tiene foto');
    }
    return { datos: plato.fotoDatos, tipo: plato.fotoTipo };
  }

  private detectarExtension(b: Buffer): 'jpg' | 'png' | 'webp' | null {
    if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
    const firmaPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (b.length > 12 && b.subarray(0, 8).equals(firmaPng)) return 'png';
    if (
      b.length > 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }
    return null;
  }

  // Borra las fotos antiguas que se guardaban en el disco (uploads/platos), si existen.
  private async borrarArchivo(ruta: string | null) {
    if (!ruta || !ruta.startsWith(RUTA_PUBLICA_FOTOS)) return;
    await unlink(join(DIR_FOTOS, basename(ruta))).catch(() => undefined);
  }
}