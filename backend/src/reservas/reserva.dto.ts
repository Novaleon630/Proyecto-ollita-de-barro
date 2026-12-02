import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsBoolean,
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
} from 'class-validator';
import { EstadoReserva } from './reserva.entity';

const ZONA = /(Z|[+-]\d{2}:\d{2})$/;
const MENSAJE_ZONA = 'La fecha debe incluir la zona horaria, por ejemplo -04:00';

export class CreateMesaDto {
  @IsString() @IsNotEmpty() @MaxLength(60)
  nombre!: string;

  @IsInt() @Min(1) @Max(60)
  capacidad!: number;

  @IsOptional() @IsBoolean()
  activa?: boolean;
}

export class UpdateMesaDto extends PartialType(CreateMesaDto) {}

export class CreateReservaDto {
  @IsISO8601({ strict: true }) @Matches(ZONA, { message: MENSAJE_ZONA })
  inicio!: string;

  @IsInt() @Min(1) @Max(60)
  personas!: number;

  @IsOptional() @IsString() @MaxLength(255)
  notas?: string;

  @IsOptional() @IsInt() @Min(1)
  pedidoId?: number;
}

export class DisponibilidadDto {
  @IsISO8601({ strict: true }) @Matches(ZONA, { message: MENSAJE_ZONA })
  inicio!: string;

  @Type(() => Number) @IsInt() @Min(1) @Max(60)
  personas!: number;
}

export class CambiarEstadoReservaDto {
  @IsEnum(EstadoReserva, { message: 'Estado no valido' })
  estado!: EstadoReserva;
}