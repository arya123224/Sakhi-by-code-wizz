import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { asyncHandler } from './lib/errors.js';
import { prisma } from './lib/prisma.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFound } from './middleware/error-handler.js';

export const app = express();

app.disable('x-powered-by');
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (env.appOrigins.includes(origin)) return true;

  if (env.NODE_ENV !== 'production') {
    try {
      const { protocol, hostname } = new URL(origin);
      if ((protocol === 'http:' || protocol === 'https:') && (hostname === 'localhost' || hostname === '127.0.0.1')) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Sakhi-Band-Key'],
}));
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get(['/api/health', '/health'], asyncHandler(async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'unreachable';
  }
  res.json({ status: 'ok', service: 'sakhi-api', database: dbStatus, time: new Date().toISOString() });
}));

app.use('/api', apiRoutes);
app.use(apiRoutes);
app.use(notFound);
app.use(errorHandler);
