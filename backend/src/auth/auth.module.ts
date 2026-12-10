import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AdminGuard } from './admin.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';

function readJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set. Copy backend/.env.example to backend/.env.');
  return secret;
}

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({ secret: readJwtSecret(), signOptions: { expiresIn: '1d' } }),
    }),
    // Only AuthController uses ThrottlerGuard. Each password check costs about 145 ms of scrypt,
    // so this caps how much hashing one client can trigger and slows password guessing.
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [{ ttl: 60_000, limit: Number(process.env.AUTH_RATE_LIMIT_PER_MINUTE ?? 10) }],
        errorMessage: 'Too many attempts. Wait a minute and try again.',
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    // Order matters: Nest runs global guards in the order they are registered.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: AdminGuard },
  ],
})
export class AuthModule {}
