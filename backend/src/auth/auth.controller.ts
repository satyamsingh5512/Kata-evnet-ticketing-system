import { Body, Controller, Post } from '@nestjs/common';
import { type RegisterInput, registerSchema } from './auth.schemas.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body({ schema: registerSchema }) input: RegisterInput) {
    return this.authService.register(input);
  }
}
