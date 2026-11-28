import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { sakhiPrisma?: PrismaClient };

export const prisma = globalForPrisma.sakhiPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.sakhiPrisma = prisma;
