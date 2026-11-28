import { PrismaClient } from '@prisma/client';
const globalForPrisma = globalThis;
export const prisma = globalForPrisma.sakhiPrisma ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production')
    globalForPrisma.sakhiPrisma = prisma;
//# sourceMappingURL=prisma.js.map