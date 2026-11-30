// Cognito Toggle - Auto-detect: if UserPool ID is configured in environment, use Cognito; otherwise fallback to local auth
const env = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env as any) : {};
const poolId = (env.VITE_USER_POOL_ID || env.USER_POOL_ID || '').trim();
const clientId = (env.VITE_USER_POOL_CLIENT_ID || env.USER_POOL_CLIENT_ID || '').trim();

export const USE_COGNITO = Boolean(
  poolId &&
  clientId &&
  !poolId.includes('your_cognito') &&
  !clientId.includes('your_cognito')
);
