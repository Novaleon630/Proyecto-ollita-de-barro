import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { EstadoPedido } from './pedido.entity';

export class ItemPedidoDto {
  @IsInt() @Min(1)
  platoId!: number;

  @IsInt() @Min(1) @Max(20)
  cantidad!: number;

  @IsOptional() @IsString() @MaxLength(120)
  nota?: string;
}

export class CreatePedidoDto {
  @IsISO8601({ strict: true })
  @Matches(/(Z|[+-]\d{2}:\d{2})$/, {
    message: 'La fecha debe incluir la zona horaria, por ejemplo -04:00',
  })
  horaRecojo!: string;

  @IsOptional() @IsString() @MaxLength(255)
  notas?: string;

  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items!: ItemPedidoDto[];
}

export class ReportarPagoDto {
  @IsString() @IsNotEmpty() @MaxLength(60)
  referenciaPago!: string;
}

export class CambiarEstadoDto {
  @IsEnum(EstadoPedido, { message: 'Estado no valido' })
  estado!: EstadoPedido;
}