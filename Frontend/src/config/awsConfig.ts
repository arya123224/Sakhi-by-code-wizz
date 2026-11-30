// AWS Amplify Configuration for Cognito Authentication
import { Amplify } from 'aws-amplify';

const env = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env as any) : {};

const userPoolId = (env.VITE_USER_POOL_ID || env.USER_POOL_ID || '').trim() || undefined;
const userPoolClientId = (env.VITE_USER_POOL_CLIENT_ID || env.USER_POOL_CLIENT_ID || '').trim() || undefined;
const detectedRegion = userPoolId && userPoolId.includes('_') ? userPoolId.split('_')[0] : undefined;
const region = (env.VITE_AWS_REGION || env.REGION || detectedRegion || 'ap-southeast-2').trim();

const awsConfig = {
  Auth: {
    Cognito: {
      region,
      userPoolId,
      userPoolClientId,
      loginWith: {
        email: true,
      },
      signUpVerificationMethod: 'code' as const,
      userAttributes: {
        email: {
          required: true,
        },
        name: {
          required: true,
        },
      },
      passwordFormat: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireNumbers: true,
        requireSpecialCharacters: false,
      },
    },
  },
};

// Only configure Amplify if userPoolId and userPoolClientId are explicitly configured
if (
  userPoolId &&
  userPoolClientId &&
  !userPoolId.includes('your_cognito') &&
  !userPoolClientId.includes('your_cognito')
) {
  try {
    Amplify.configure(awsConfig);
    console.log('[AWS Amplify] Configured Cognito auth with pool:', userPoolId, 'region:', region);
  } catch (e) {
    console.warn('[AWS Amplify] Configuration skipped:', e);
  }
}

export default awsConfig;
