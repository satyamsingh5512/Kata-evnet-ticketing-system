import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { Role } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TokenPayload } from './auth.guard.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { hashPassword, needsRehash, verifyPassword } from './password-hasher.js';

// Compared against when the email is unknown, so both failure paths take the same time.
const UNKNOWN_USER_HASH = await hashPassword('unknown-user-placeholder');

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const publicUserFields = { id: true, name: true, email: true, role: true } as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    try {
      return await this.prisma.user.create({
        data: { name: input.name, email: input.email, passwordHash },
        select: publicUserFields,
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Email is already registered');
      throw error;
    }
  }

  async login(input: LoginInput): Promise<{ accessToken: string; user: PublicUser }> {
    const found = await this.prisma.user.findUnique({ where: { email: input.email } });
    const isPasswordCorrect = await verifyPassword(input.password, found?.passwordHash ?? UNKNOWN_USER_HASH);
    if (!found || !isPasswordCorrect) throw new UnauthorizedException('Invalid email or password');

    // Old hashes are replaced the first time we see the password, the only time we can.
    if (needsRehash(found.passwordHash)) {
      await this.prisma.user.update({
        where: { id: found.id },
        data: { passwordHash: await hashPassword(input.password) },
      });
    }

    const payload: TokenPayload = { sub: found.id, role: found.role };
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: { id: found.id, name: found.name, email: found.email, role: found.role },
    };
  }
}
