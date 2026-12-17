import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  APP_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:5173,https://sakhi-codewizz.vercel.app,https://sakhi-by-code-wizz-e5f9cy.amplify.app'),
  DATABASE_URL: z.string().optional().default('postgresql://postgres:postgres@localhost:5432/sakhi?schema=public'),
  SESSION_COOKIE_NAME: z.string().default('sakhi_session'),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(14),
  COOKIE_SECURE: z.string().default('false'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  OPENROUTER_API_KEY: z.string().optional().default(''),
  OPENROUTER_MODEL: z.string().default('google/gemini-2.0-flash-exp:free'),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
  DATA_ENCRYPTION_KEY: z.string().optional().default(''),
  AWS_BEARER_TOKEN_BEDROCK: z.string().optional().default(''),
});

const parsed = schema.parse(process.env);

export const env = {
  ...parsed,
  appOrigins: parsed.APP_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
  cookieSecure: parsed.COOKIE_SECURE.toLowerCase() === 'true',
};
