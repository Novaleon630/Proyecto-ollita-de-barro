import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { CreateUserDto } from './create-user.dto';
import { evaluarPassword } from './password-strength';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  async registrar(dto: CreateUserDto) {
    const nivel = evaluarPassword(dto.password);
    if (nivel === 'debil') {
      throw new BadRequestException(
        'Contrasena debil: use 8 o mas caracteres con mayusculas, minusculas, numeros o simbolos',
      );
    }
    const correo = dto.correo.toLowerCase();
    if (await this.repo.findOne({ where: { correo } })) {
      throw new ConflictException('El correo ya esta registrado');
    }
    const hash = await bcrypt.hash(dto.password, 10);
    const usuario = await this.repo.save(
      this.repo.create({ nombre: dto.nombre, telefono: dto.telefono, correo, password: hash }),
    );
    return { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, nivelPassword: nivel };
  }
}