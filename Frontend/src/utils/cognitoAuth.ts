/**
 * Amazon Cognito Authentication Service for SAKHI
 * Full implementation using aws-amplify v6
 */

import {
  signUp,
  signIn,
  signOut as amplifySignOut,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  confirmResetPassword,
  getCurrentUser,
  fetchUserAttributes,
  updateUserAttributes,
  type SignUpInput,
  type SignInInput,
  type ConfirmSignUpInput,
  type ResetPasswordInput,
  type ConfirmResetPasswordInput,
} from 'aws-amplify/auth';

/**
 * Format phone number to E.164 format (required by AWS Cognito)
 * Example: "+1 415 890 4321" becomes "+14158904321"
 */
function formatPhoneE164(phone: string): string {
  // Remove all non-digit characters except the leading +
  const cleaned = phone.trim().replace(/(?!^\+)\D/g, '');
  // Ensure it starts with +
  return cleaned.startsWith('+') ? cleaned : '+' + cleaned;
}
export interface CognitoUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface SignInParams {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface ConfirmSignUpParams {
  email: string;
  code: string;
}

export interface ForgotPasswordParams {
  email: string;
}

export interface ResetPasswordParams {
  email: string;
  code: string;
  newPassword: string;
}

/**
 * Sign up a new user with Amazon Cognito
 */
export async function cognitoSignUp(
  params: SignUpParams
): Promise<{ success: true; userId: string } | { success: false; error: string }> {
  try {
    const signUpInput: SignUpInput = {
      username: params.email.toLowerCase().trim(),
      password: params.password,
      options: {
        userAttributes: {
          email: params.email.toLowerCase().trim(),
          name: params.fullName.trim(),
        },
        autoSignIn: true,
      },
    };

    const result = await signUp(signUpInput);

    return {
      success: true,
      userId: result.userId || params.email,
    };
  } catch (error: any) {
    console.error('[Cognito] Sign up error:', error);
    console.error('[Cognito] Error name:', error?.name, 'message:', error?.message, 'underlying:', error?.underlyingError);

    let errorMessage = 'Unable to create account. Please try again.';
    const rawMessage = String(error?.message || '').trim();
    const underlyingMsg = String(error?.underlyingError?.message || '').trim();

    if (error?.name === 'UsernameExistsException') {
      errorMessage = 'An account with this email already exists. Please sign in.';
    } else if (error?.name === 'InvalidPasswordException') {
      errorMessage =
        'Password must be at least 8 characters with uppercase, lowercase, and numbers.';
    } else if (error?.name === 'InvalidParameterException') {
      errorMessage = rawMessage || 'Invalid email or account configuration.';
    } else if (
      error?.name === 'ResourceNotFoundException' ||
      rawMessage.toLowerCase() === 'unknown error' ||
      rawMessage.toLowerCase().includes('network') ||
      rawMessage.toLowerCase().includes('failed to fetch')
    ) {
      errorMessage = `Cognito service unavailable (${underlyingMsg || rawMessage || 'Unknown error'})`;
    } else if (rawMessage) {
      errorMessage = rawMessage;
    }

    return { success: false, error: errorMessage };
  }
}

/**
 * Confirm sign up with verification code
 */
export async function cognitoConfirmSignUp(
  params: ConfirmSignUpParams
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const confirmInput: ConfirmSignUpInput = {
      username: params.email.toLowerCase().trim(),
      confirmationCode: params.code.trim(),
    };

    await confirmSignUp(confirmInput);

    return { success: true };
  } catch (error: any) {
    console.error('[Cognito] Confirm sign up error:', error);

    let errorMessage = 'Unable to verify code. Please try again.';

    if (error.name === 'CodeMismatchException') {
      errorMessage = 'Invalid verification code. Please check and try again.';
    } else if (error.name === 'ExpiredCodeException') {
      errorMessage = 'Verification code has expired. Request a new code.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}

/**
 * Resend verification code
 */
export async function cognitoResendCode(
  email: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    await resendSignUpCode({
      username: email.toLowerCase().trim(),
    });

    return { success: true };
  } catch (error: any) {
    console.error('[Cognito] Resend code error:', error);
    return {
      success: false,
      error: error.message || 'Unable to resend code. Please try again.',
    };
  }
}

/**
 * Sign in with email and password
 */
export async function cognitoSignIn(
  params: SignInParams
): Promise<{ success: true; user: CognitoUser } | { success: false; error: string }> {
  try {
    const signInInput: SignInInput = {
      username: params.email.toLowerCase().trim(),
      password: params.password,
    };

    let result;
    try {
      result = await signIn(signInInput);
    } catch (signInErr: any) {
      if (
        signInErr.name === 'UserAlreadyAuthenticatedException' ||
        signInErr.message?.toLowerCase().includes('already a signed in user') ||
        signInErr.message?.toLowerCase().includes('already authenticated')
      ) {
        // User already has an active Cognito session
        const currentUser = await cognitoGetCurrentUser().catch(() => null);
        if (currentUser) {
          if (params.rememberMe) {
            localStorage.setItem('sakhi_remembered_email', params.email.toLowerCase().trim());
          }
          return { success: true, user: currentUser };
        }
        // If retrieving details failed, cleanly sign out and retry
        await amplifySignOut({ global: false }).catch(() => {});
        result = await signIn(signInInput);
      } else {
        throw signInErr;
      }
    }

    if (!result.isSignedIn) {
      return {
        success: false,
        error: 'Sign in incomplete. Please complete verification.',
      };
    }

    // Fetch user details
    const user = await cognitoGetCurrentUser();
    if (!user) {
      return { success: false, error: 'Unable to retrieve user information.' };
    }

    // Store remember me preference
    if (params.rememberMe) {
      localStorage.setItem('sakhi_remembered_email', params.email.toLowerCase().trim());
    } else {
      localStorage.removeItem('sakhi_remembered_email');
    }

    return { success: true, user };
  } catch (error: any) {
    console.error('[Cognito] Sign in error:', error);

    let errorMessage = 'Sign in failed. Please check your credentials.';

    if (error.name === 'NotAuthorizedException') {
      errorMessage = 'Incorrect email or password. Please try again.';
    } else if (error.name === 'UserNotFoundException') {
      errorMessage = 'No account found with this email. Please sign up first.';
    } else if (error.name === 'UserNotConfirmedException') {
      errorMessage = 'Please verify your email before signing in.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}

/**
 * Get current authenticated user
 */
export async function cognitoGetCurrentUser(): Promise<CognitoUser | null> {
  try {
    const currentUser = await getCurrentUser();
    const attributes = await fetchUserAttributes();

    return {
      id: currentUser.userId,
      email: attributes.email || '',
      fullName: attributes.name || 'User',
      phone: attributes.phone_number,
      emailVerified: attributes.email_verified === 'true',
      phoneVerified: attributes.phone_number_verified === 'true',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[Cognito] Get current user error:', error);
    return null;
  }
}

/**
 * Check if user is authenticated
 */
export async function cognitoIsAuthenticated(): Promise<boolean> {
  try {
    const user = await getCurrentUser();
    return !!user;
  } catch {
    return false;
  }
}

/**
 * Sign out current user
 */
export async function cognitoSignOut(): Promise<void> {
  try {
    await amplifySignOut();
    localStorage.removeItem('sakhi_remembered_email');
    localStorage.removeItem('sakhi_active_session_v1');
  } catch (error) {
    console.error('[Cognito] Sign out error:', error);
    throw error;
  }
}

/**
 * Initiate password reset
 */
export async function cognitoForgotPassword(
  params: ForgotPasswordParams
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const resetInput: ResetPasswordInput = {
      username: params.email.toLowerCase().trim(),
    };

    await resetPassword(resetInput);

    return { success: true };
  } catch (error: any) {
    console.error('[Cognito] Forgot password error:', error);

    let errorMessage = 'Unable to send reset code. Please try again.';

    if (error.name === 'UserNotFoundException') {
      errorMessage = 'No account found with this email address.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}

/**
 * Confirm password reset with code
 */
export async function cognitoResetPassword(
  params: ResetPasswordParams
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const confirmInput: ConfirmResetPasswordInput = {
      username: params.email.toLowerCase().trim(),
      confirmationCode: params.code.trim(),
      newPassword: params.newPassword,
    };

    await confirmResetPassword(confirmInput);

    return { success: true };
  } catch (error: any) {
    console.error('[Cognito] Reset password error:', error);

    let errorMessage = 'Unable to reset password. Please try again.';

    if (error.name === 'CodeMismatchException') {
      errorMessage = 'Invalid reset code. Please check and try again.';
    } else if (error.name === 'ExpiredCodeException') {
      errorMessage = 'Reset code has expired. Request a new code.';
    } else if (error.name === 'InvalidPasswordException') {
      errorMessage =
        'Password must be at least 8 characters with uppercase, lowercase, and numbers.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}

/**
 * Update user attributes
 */
export async function cognitoUpdateUserAttributes(attributes: {
  name?: string;
  phone_number?: string;
}): Promise<{ success: true } | { success: false; error: string }> {
  try {
    await updateUserAttributes({ userAttributes: attributes });
    return { success: true };
  } catch (error: any) {
    console.error('[Cognito] Update attributes error:', error);
    return {
      success: false,
      error: error.message || 'Unable to update profile. Please try again.',
    };
  }
}

/**
 * Get remembered email from local storage
 */
export function getRememberedEmail(): string {
  return localStorage.getItem('sakhi_remembered_email') || '';
}

/**
 * Try to restore user session
 */
export async function tryRestoreSession(): Promise<CognitoUser | null> {
  return cognitoGetCurrentUser();
}
