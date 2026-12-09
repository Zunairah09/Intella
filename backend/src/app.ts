import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { openApiSpec } from './config/swagger';
import { apiRateLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import usersRoutes from './routes/users.routes';
import subjectsRoutes from './routes/subjects.routes';
import materialsRoutes from './routes/materials.routes';
import assignmentsRoutes from './routes/assignments.routes';
import submissionsRoutes from './routes/submissions.routes';
import aiRoutes from './routes/ai.routes';
import analyticsNotificationsRoutes from './routes/analyticsNotifications.routes';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/api', apiRateLimiter);

app.get('/health', (_req, res) => {
  res.json({ success: true, service: 'intella-api', timestamp: new Date().toISOString() });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get('/api/docs.json', (_req, res) => {
  res.json(openApiSpec);
});

const v1 = express.Router();
v1.use('/auth', authRoutes);
v1.use('/users', usersRoutes);
v1.use('/', subjectsRoutes);
v1.use('/materials', materialsRoutes);
v1.use('/', assignmentsRoutes);
v1.use('/', submissionsRoutes);
v1.use('/ai', aiRoutes);
v1.use('/', analyticsNotificationsRoutes);

app.use('/api/v1', v1);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
