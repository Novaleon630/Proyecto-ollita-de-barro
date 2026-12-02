import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum Rol {
  CLIENTE = 'cliente',
  ADMIN = 'administrador',
}

@Entity('usuarios')
export class User {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ length: 100 }) nombre!: string;
  @Column({ length: 20 }) telefono!: string;
  @Column({ length: 150, unique: true }) correo!: string;
  @Column({ length: 100, select: false }) password!: string;
  @Column({ type: 'enum', enum: Rol, default: Rol.CLIENTE }) rol!: Rol;
  @Column({ default: true }) activo!: boolean;
  @Column({ default: 0 }) intentosFallidos!: number;
  @Column({ type: 'datetime', nullable: true }) bloqueadoHasta!: Date | null;
  @Column({ type: 'varchar', length: 100, nullable: true, select: false })
  codigoRecuperacion!: string | null;
  @Column({ type: 'datetime', nullable: true }) codigoExpira!: Date | null;
  @Column({ default: 0 }) codigoIntentos!: number;
  @CreateDateColumn() creadoEn!: Date;
}