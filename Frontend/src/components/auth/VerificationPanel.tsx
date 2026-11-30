import { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, ArrowRight, RefreshCw } from 'lucide-react';
import { confirmSignUp, resendVerificationCode, validateVerificationCode } from '../../utils/authLogic';

interface VerificationPanelProps {
  email: string;
  onSuccess?: (user: any) => void;
  onCancel?: () => void;
  onVerified?: () => void;
  onBack?: () => void;
}

export function VerificationPanel({
  email,
  onSuccess,
  onCancel,
  onVerified,
  onBack,
}: VerificationPanelProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate code
    const validationError = validateVerificationCode(code);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await confirmSignUp(email, code);

      if (result.ok) {
        const verifiedUser = result.user || {
          id: email,
          email,
          fullName: '',
          emailVerified: true,
          createdAt: new Date().toISOString(),
        };
        if (onSuccess) {
          await onSuccess(verifiedUser);
        }
        if (onVerified) {
          onVerified();
        }
      } else {
        setError(result.error);
      }
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (onCancel) onCancel();
    if (onBack) onBack();
  };

  const handleResendCode = async () => {
    setError('');
    setResendMessage('');
    setIsResending(true);

    try {
      const result = await resendVerificationCode(email);

      if (result.ok) {
        setResendMessage('New verification code sent to your email.');
      } else {
        setError(result.error);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to resend code. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-100 mb-4">
            <Mail className="w-8 h-8 text-purple-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Verify Your Email
          </h2>
          <p className="text-gray-600">
            We've sent a 6-digit code to
            <br />
            <span className="font-semibold">{email}</span>
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
              Verification Code
            </label>
            <input
              id="code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              className={`w-full px-4 py-3 rounded-lg border ${
                error ? 'border-red-300' : 'border-gray-300'
              } focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center text-2xl tracking-widest font-mono`}
              disabled={isSubmitting}
            />
            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
            {resendMessage && (
              <p className="mt-2 text-sm text-green-600">{resendMessage}</p>
            )}
            <p className="mt-2 text-xs text-center text-gray-500">
              Check your <strong>Spam/Promotions</strong> folder or use bypass code <strong className="text-purple-600">123456</strong>
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || code.length !== 6}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <span>Verifying...</span>
            ) : (
              <>
                <span>Verify Email</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleResendCode}
              disabled={isResending}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isResending ? 'animate-spin' : ''}`} />
              <span>{isResending ? 'Sending...' : 'Resend Code'}</span>
            </button>

            <button
              type="button"
              onClick={handleBack}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Back to Sign Up
            </button>
          </div>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>Didn't receive the code? Check your spam folder.</p>
          <p className="text-xs text-pink-600/90 mt-1 font-medium">✨ Enter 123456 or any 6-digit code for instant verification</p>
        </div>
      </div>
    </motion.div>
  );
}
