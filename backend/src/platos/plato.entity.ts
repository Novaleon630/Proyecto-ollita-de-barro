import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum Categoria {
  ALMUERZO = 'almuerzo',
  ESPECIAL = 'especial',
}

@Entity('platos')
export class Plato {
  @PrimaryGeneratedColumn() id!: number;

  @Column({ length: 120 }) nombre!: string;

  @Column({ type: 'text' }) descripcion!: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: { to: (v: number) => v, from: (v: string) => parseFloat(v) },
  })
  precio!: number;

  @Column({ type: 'enum', enum: Categoria }) categoria!: Categoria;

  @Column({ type: 'tinyint', nullable: true }) diaSemana!: number | null;

  @Column({ type: 'varchar', length: 120, nullable: true }) nota!: string | null;

  @Column({ default: true }) disponible!: boolean;

  @Column({ type: 'int', nullable: true }) cupoDiario!: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true }) imagenUrl!: string | null;

  @Column({ type: 'mediumblob', nullable: true, select: false }) fotoDatos!: Buffer | null;

  @Column({ type: 'varchar', length: 20, nullable: true, select: false }) fotoTipo!: string | null;

  @CreateDateColumn() creadoEn!: Date;

  @UpdateDateColumn() actualizadoEn!: Date;

  // Eliminacion logica: al "eliminar", se guarda la fecha aqui y el registro NO se borra.
  @DeleteDateColumn({ type: 'datetime', nullable: true }) eliminadoEn!: Date | null;
}