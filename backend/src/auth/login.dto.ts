import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsEmail() correo!: string;
  @IsString() @IsNotEmpty() password!: string;
  @IsString() @IsNotEmpty() @MaxLength(64) captchaId!: string;
  @IsString() @IsNotEmpty() @MaxLength(10) captchaTexto!: string;
}