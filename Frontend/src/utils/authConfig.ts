// Cognito Toggle - Auto-detect: if UserPool ID is configured in environment, use Cognito; otherwise fallback to local auth
export const USE_COGNITO = Boolean(
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  import.meta.env.VITE_USER_POOL_ID &&
  import.meta.env.VITE_USER_POOL_CLIENT_ID &&
  import.meta.env.VITE_USER_POOL_ID.trim() !== '' &&
  import.meta.env.VITE_USER_POOL_CLIENT_ID.trim() !== ''
);
