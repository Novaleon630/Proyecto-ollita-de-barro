import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, Rol } from './user.entity';
import { evaluarPassword } from './password-strength';

@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const correo = this.config.get<string>('ADMIN_EMAIL')?.trim().toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!correo || !password) return;

    if ((await this.repo.count({ where: { rol: Rol.ADMIN } })) > 0) return;

    if (evaluarPassword(password) === 'debil') {
      this.logger.error('ADMIN_PASSWORD es debil. No se creo el administrador.');
      return;
    }
    if (await this.repo.findOne({ where: { correo } })) {
      this.logger.error(
        'ADMIN_EMAIL ya esta registrado como cliente. Use otro correo para el administrador.',
      );
      return;
    }

    await this.repo.save(
      this.repo.create({
        nombre: this.config.get<string>('ADMIN_NOMBRE', 'Administrador'),
        telefono: this.config.get<string>('ADMIN_TELEFONO', '70000000'),
        correo,
        password: await bcrypt.hash(password, 10),
        rol: Rol.ADMIN,
      }),
    );
    this.logger.log(`Administrador inicial creado: ${correo}. Borre ADMIN_PASSWORD del .env.`);
  }
}
