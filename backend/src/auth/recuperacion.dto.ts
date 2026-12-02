import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class SolicitarCodigoDto {
  @IsEmail() correo!: string;
  @IsString() @IsNotEmpty() @MaxLength(64) captchaId!: string;
  @IsString() @IsNotEmpty() @MaxLength(10) captchaTexto!: string;
}

export class RestablecerPasswordDto {
  @IsEmail() correo!: string;

  @Matches(/^\d{6}$/, { message: 'El codigo debe tener 6 digitos' })
  codigo!: string;

  @IsString() @MinLength(8) @MaxLength(64)
  nuevaPassword!: string;
}