import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AuthExperience, type AuthMode } from './AuthExperience';
import { VerificationPanel } from './VerificationPanel';
import { ForgotPasswordPanel } from './ForgotPasswordPanel';
import { confirmSignUp, resendVerificationCode, type SakhiUser } from '../../utils/authLogic';

type AuthFlow = 'auth' | 'verification' | 'forgot-password' | 'reset-success';

interface AuthFlowWrapperProps {
  onSuccess: (user: SakhiUser) => void;
}

export function AuthFlowWrapper({ onSuccess }: AuthFlowWrapperProps) {
  const [flow, setFlow] = useState<AuthFlow>('auth');
  const [pendingEmail, setPendingEmail] = useState('');
  const [verificationError, setVerificationError] = useState('');

  const handleSignupComplete = (email: string) => {
    setPendingEmail(email);
    setFlow('verification');
  };

  const handleVerificationSuccess = (user?: SakhiUser) => {
    if (user && user.email) {
      onSuccess(user);
    } else {
      setFlow('auth');
    }
  };

  const handleForgotPassword = () => {
    setFlow('forgot-password');
  };

  const handleResetSuccess = () => {
    setFlow('reset-success');
    setTimeout(() => setFlow('auth'), 3000);
  };

  return (
    <AnimatePresence mode="wait">
      {flow === 'auth' && (
        <AuthExperience
          key="auth"
          onSuccess={onSuccess}
          onSignupNeedsVerification={handleSignupComplete}
          onForgotPassword={handleForgotPassword}
        />
      )}

      {flow === 'verification' && (
        <VerificationPanel
          key="verification"
          email={pendingEmail}
          onSuccess={handleVerificationSuccess}
          onVerified={() => handleVerificationSuccess()}
          onCancel={() => setFlow('auth')}
          onBack={() => setFlow('auth')}
        />
      )}

      {flow === 'forgot-password' && (
        <ForgotPasswordPanel
          key="forgot"
          onBack={() => setFlow('auth')}
          onSuccess={handleResetSuccess}
        />
      )}

      {flow === 'reset-success' && (
        <div
          key="success"
          className="w-full max-w-md mx-auto bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Password Reset!</h2>
          <p className="text-gray-600">Redirecting to sign in...</p>
        </div>
      )}
    </AnimatePresence>
  );
}
