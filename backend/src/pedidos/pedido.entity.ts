import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export enum EstadoPedido {
    PENDIENTE_PAGO = 'pendiente_pago',
    PAGO_REPORTADO = 'pago_reportado',
    PAGADO = 'pagado',
    EN_PREPARACION = 'en_preparacion',
    LISTO = 'listo',
    ENTREGADO = 'entregado',
    CANCELADO = 'cancelado',
}

const DECIMAL = {
    to: (v: number) => v,
    from: (v: string) => parseFloat(v),
};

@Entity('pedidos')
export class Pedido {
    @PrimaryGeneratedColumn() id!: number;

    @ManyToOne(() => User, { nullable: false })
    @JoinColumn({ name: 'clienteId' })
    cliente!: User;

    @Column() clienteId!: number;

    @Column({ type: 'enum', enum: EstadoPedido, default: EstadoPedido.PENDIENTE_PAGO })
    estado!: EstadoPedido;

    @Column({ type: 'datetime' }) horaRecojo!: Date;

    @Column({ type: 'decimal', precision: 10, scale: 2, transformer: DECIMAL })
    total!: number;

    @Column({ type: 'varchar', length: 255, nullable: true }) notas!: string | null;

    @Column({ type: 'varchar', length: 60, nullable: true }) referenciaPago!: string | null;

    @Column({ type: 'datetime' }) venceEn!: Date;

    @Column({ type: 'datetime', nullable: true }) pagadoEn!: Date | null;

    @OneToMany(() => PedidoItem, (item) => item.pedido, { cascade: true })
    items!: PedidoItem[];

    @CreateDateColumn() creadoEn!: Date;

    @UpdateDateColumn() actualizadoEn!: Date;
}

// Cada linea del pedido guarda una copia del nombre y del precio del plato,
// para que un cambio de precio futuro no altere pedidos pasados.
@Entity('pedido_items')
export class PedidoItem {
    @PrimaryGeneratedColumn() id!: number;

    @ManyToOne(() => Pedido, (pedido) => pedido.items, { nullable: false, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'pedidoId' })
    pedido!: Pedido;

    @Column() pedidoId!: number;

    @Column() platoId!: number;

    @Column({ length: 120 }) nombrePlato!: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, transformer: DECIMAL })
    precioUnitario!: number;

    @Column({ type: 'int' }) cantidad!: number;

    @Column({ type: 'varchar', length: 120, nullable: true }) nota!: string | null;
}