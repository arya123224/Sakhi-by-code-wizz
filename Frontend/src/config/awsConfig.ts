// AWS Amplify Configuration for Cognito Authentication
import { Amplify } from 'aws-amplify';

const userPoolId = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_USER_POOL_ID : undefined;
const userPoolClientId = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_USER_POOL_CLIENT_ID : undefined;
const region = (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_AWS_REGION : undefined) || 'us-east-1';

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
if (userPoolId && userPoolClientId && userPoolId.trim() !== '' && userPoolClientId.trim() !== '') {
  try {
    Amplify.configure(awsConfig);
  } catch (e) {
    console.warn('[AWS Amplify] Configuration skipped:', e);
  }
}

export default awsConfig;
