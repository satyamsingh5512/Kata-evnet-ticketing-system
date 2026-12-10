import { ConflictException, Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { isUniqueViolation } from '../common/prisma-errors.js';
import { Role } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterInput } from './auth.schemas.js';

const BCRYPT_COST = 10;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const publicUserFields = { id: true, name: true, email: true, role: true } as const;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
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
}
