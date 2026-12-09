import { PrismaClient } from '@prisma/client';
import { env } from './env';
import { createLocalPrismaClient } from './localStore';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

function initPrisma(): PrismaClient {
  if (env.STORAGE_MODE === 'local') {
    console.log('INTELLA running in local JSON storage mode (backend/data/local-db.json).');
    return createLocalPrismaClient() as unknown as PrismaClient;
  }

  return new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
}

export const prisma = global.__prisma || initPrisma();

if (env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}
