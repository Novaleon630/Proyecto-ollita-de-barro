import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Categoria } from './plato.entity';

export class CreatePlatoDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  nombre!: string;

  @IsString() @MaxLength(1000)
  descripcion!: string;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(1) @Max(9999)
  precio!: number;

  @IsEnum(Categoria, { message: 'La categoria debe ser almuerzo o especial' })
  categoria!: Categoria;

  @IsOptional() @IsInt() @Min(1) @Max(5)
  diaSemana?: number;

  @IsOptional() @IsString() @MaxLength(120)
  nota?: string;

  @IsOptional() @IsBoolean()
  disponible?: boolean;

  @IsOptional() @IsInt() @Min(1) @Max(500)
  cupoDiario?: number;
}