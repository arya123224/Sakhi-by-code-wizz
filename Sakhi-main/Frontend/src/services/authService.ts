// Authentication Service using AWS Cognito
import { 
  signUp, 
  confirmSignUp, 
  signIn, 
  signOut, 
  getCurrentUser,
  fetchUserAttributes,
  resendSignUpCode,
  resetPassword,
  confirmResetPassword,
  updatePassword,
  type SignUpInput,
  type SignInInput,
  type ConfirmSignUpInput,
  type ResetPasswordInput,
  type ConfirmResetPasswordInput
} from 'aws-amplify/auth';

export interface SignUpParams {
  email: string;
  password: string;
  name: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

export interface User {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

class AuthService {
  /**
   * Sign up a new user
   */
  async signUp({ email, password, name }: SignUpParams) {
    try {
      const { isSignUpComplete, userId, nextStep } = await signUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            name,
          },
          autoSignIn: true,
        },
      });

      return {
        success: true,
        isSignUpComplete,
        userId,
        nextStep,
      };
    } catch (error: any) {
      console.error('[AuthService] Sign up error:', error);
      throw new Error(error.message || 'Failed to sign up');
    }
  }

  /**
   * Confirm sign up with verification code
   */
  async confirmSignUp(email: string, code: string) {
    try {
      const { isSignUpComplete, nextStep } = await confirmSignUp({
        username: email,
        confirmationCode: code,
      });

      return {
        success: true,
        isSignUpComplete,
        nextStep,
      };
    } catch (error: any) {
      console.error('[AuthService] Confirm sign up error:', error);
      throw new Error(error.message || 'Failed to confirm sign up');
    }
  }

  /**
   * Resend verification code
   */
  async resendVerificationCode(email: string) {
    try {
      await resendSignUpCode({
        username: email,
      });

      return { success: true };
    } catch (error: any) {
      console.error('[AuthService] Resend code error:', error);
      throw new Error(error.message || 'Failed to resend verification code');
    }
  }

  /**
   * Sign in user
   */
  async signIn({ email, password }: SignInParams) {
    try {
      const { isSignedIn, nextStep } = await signIn({
        username: email,
        password,
      });

      if (isSignedIn) {
        const user = await this.getCurrentUser();
        return {
          success: true,
          isSignedIn,
          user,
        };
      }

      return {
        success: true,
        isSignedIn,
        nextStep,
      };
    } catch (error: any) {
      console.error('[AuthService] Sign in error:', error);
      throw new Error(error.message || 'Failed to sign in');
    }
  }

  /**
   * Sign out user
   */
  async signOut() {
    try {
      await signOut();
      return { success: true };
    } catch (error: any) {
      console.error('[AuthService] Sign out error:', error);
      throw new Error(error.message || 'Failed to sign out');
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      const { username, userId } = await getCurrentUser();
      const attributes = await fetchUserAttributes();

      return {
        userId: userId || username,
        email: attributes.email || '',
        name: attributes.name || '',
        emailVerified: attributes.email_verified === 'true',
      };
    } catch (error) {
      console.error('[AuthService] Get current user error:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const user = await this.getCurrentUser();
      return user !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Request password reset
   */
  async resetPassword(email: string) {
    try {
      const output = await resetPassword({ username: email });
      return {
        success: true,
        nextStep: output.nextStep,
      };
    } catch (error: any) {
      console.error('[AuthService] Reset password error:', error);
      throw new Error(error.message || 'Failed to reset password');
    }
  }

  /**
   * Confirm password reset with code
   */
  async confirmResetPassword(email: string, code: string, newPassword: string) {
    try {
      await confirmResetPassword({
        username: email,
        confirmationCode: code,
        newPassword,
      });

      return { success: true };
    } catch (error: any) {
      console.error('[AuthService] Confirm reset password error:', error);
      throw new Error(error.message || 'Failed to confirm password reset');
    }
  }

  /**
   * Change password for authenticated user
   */
  async changePassword(oldPassword: string, newPassword: string) {
    try {
      await updatePassword({ oldPassword, newPassword });
      return { success: true };
    } catch (error: any) {
      console.error('[AuthService] Change password error:', error);
      throw new Error(error.message || 'Failed to change password');
    }
  }
}

export const authService = new AuthService();
