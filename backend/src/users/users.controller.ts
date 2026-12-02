import { Body, Controller, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './create-user.dto';

@Controller('usuarios')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('registro')
  registrar(@Body() dto: CreateUserDto) {
    return this.usersService.registrar(dto);
  }
}