import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Public } from './auth.guard.js';
import { type LoginInput, loginSchema, type RegisterInput, registerSchema } from './auth.schemas.js';
import { AuthService } from './auth.service.js';

@Public()
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body({ schema: registerSchema }) input: RegisterInput) {
    return this.authService.register(input);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) input: LoginInput) {
    return this.authService.login(input);
  }
}
