import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  nombre!: string;

  @Matches(/^[67]\d{7}$/, { message: 'El telefono debe tener 8 digitos y empezar con 6 o 7' })
  telefono!: string;

  @IsEmail({}, { message: 'Correo no valido' })
  correo!: string;

  @IsString() @MinLength(8) @MaxLength(64)
  password!: string;
}