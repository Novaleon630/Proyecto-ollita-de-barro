import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export enum EstadoReserva {
    PENDIENTE = 'pendiente',
    CONFIRMADA = 'confirmada',
    COMPLETADA = 'completada',
    NO_ASISTIO = 'no_asistio',
    CANCELADA = 'cancelada',
}

@Entity('mesas')
export class Mesa {
    @PrimaryGeneratedColumn() id!: number;

    @Column({ length: 60 }) nombre!: string;

    @Column({ type: 'int' }) capacidad!: number;

    @Column({ default: true }) activa!: boolean;

    // Eliminacion logica
    @DeleteDateColumn({ type: 'datetime', nullable: true }) eliminadoEn!: Date | null;
}

@Entity('reservas')
export class Reserva {
    @PrimaryGeneratedColumn() id!: number;

    @ManyToOne(() => User, { nullable: false })
    @JoinColumn({ name: 'clienteId' })
    cliente!: User;

    @Column() clienteId!: number;

    @Column() mesaId!: number;

    // Copia del nombre de la mesa, para mostrarla sin consultar la tabla de mesas.
    @Column({ length: 60 }) mesaNombre!: string;

    @Column({ type: 'datetime' }) inicio!: Date;

    @Column({ type: 'datetime' }) fin!: Date;

    @Column({ type: 'int' }) personas!: number;

    @Column({ type: 'enum', enum: EstadoReserva, default: EstadoReserva.PENDIENTE })
    estado!: EstadoReserva;

    @Column({ type: 'varchar', length: 255, nullable: true }) notas!: string | null;

    @Column({ type: 'int', nullable: true }) pedidoId!: number | null;

    @Column({ type: 'datetime' }) venceEn!: Date;

    @CreateDateColumn() creadoEn!: Date;

    @UpdateDateColumn() actualizadoEn!: Date;
}