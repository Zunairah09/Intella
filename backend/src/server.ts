import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function startServer() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL via Prisma.');
  } catch (err) {
    console.warn('Warning: Could not verify initial PostgreSQL connection on startup:', err);
  }

  app.listen(env.PORT, () => {
    console.log(`INTELLA API running on http://localhost:${env.PORT}`);
    console.log(`Swagger API docs available at http://localhost:${env.PORT}/api/docs`);
  });
}

startServer();
