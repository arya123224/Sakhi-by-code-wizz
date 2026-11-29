import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, ArrowRight, KeyRound } from 'lucide-react';
import {
  forgotPassword,
  resetPassword,
  validateForgotPassword,
  validateResetPasswordForm,
  evaluatePasswordStrength,
  type ResetPasswordFormValues,
} from '../../utils/authLogic';

interface ForgotPasswordPanelProps {
  onBack: () => void;
  onSuccess: () => void;
}

type Step = 'request' | 'reset';

export function ForgotPasswordPanel({ onBack, onSuccess }: ForgotPasswordPanelProps) {
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [resetForm, setResetForm] = useState<ResetPasswordFormValues>({
    email: '',
    code: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const validationError = validateForgotPassword(email);
    if (validationError) {
      setErrors({ email: validationError });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await forgotPassword(email);

      if (result.ok) {
        setResetForm({ ...resetForm, email });
        setStep('reset');
      } else {
        setErrors({ email: result.error });
      }
    } catch (err: any) {
      setErrors({ email: err.message || 'Failed to send reset code.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const validationErrors = validateResetPasswordForm(resetForm);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await resetPassword(
        resetForm.email,
        resetForm.code,
        resetForm.newPassword
      );

      if (result.ok) {
        onSuccess();
      } else {
        setErrors({ general: result.error });
      }
    } catch (err: any) {
      setErrors({ general: err.message || 'Failed to reset password.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordStrength = evaluatePasswordStrength(resetForm.newPassword);

  return (
    <AnimatePresence mode="wait">
      {step === 'request' ? (
        <motion.div
          key="request"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="w-full max-w-md mx-auto"
        >
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
                <Mail className="w-8 h-8 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Forgot Password?
              </h2>
              <p className="text-gray-600">
                Enter your email and we'll send you a code to reset your password.
              </p>
            </div>

            <form onSubmit={handleRequestReset} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className={`w-full px-4 py-3 rounded-lg border ${
                    errors.email ? 'border-red-300' : 'border-gray-300'
                  } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                  disabled={isSubmitting}
                />
                {errors.email && (
                  <p className="mt-2 text-sm text-red-600">{errors.email}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? (
                  <span>Sending...</span>
                ) : (
                  <>
                    <span>Send Reset Code</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onBack}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Back to Sign In
              </button>
            </form>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="reset"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="w-full max-w-md mx-auto"
        >
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                <KeyRound className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Reset Password
              </h2>
              <p className="text-gray-600">
                Enter the code sent to <span className="font-semibold">{resetForm.email}</span>
              </p>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-6">
              {errors.general && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{errors.general}</p>
                </div>
              )}

              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
                  Verification Code
                </label>
                <input
                  id="code"
                  type="text"
                  value={resetForm.code}
                  onChange={(e) =>
                    setResetForm({
                      ...resetForm,
                      code: e.target.value.replace(/\D/g, '').slice(0, 6),
                    })
                  }
                  placeholder="000000"
                  maxLength={6}
                  className={`w-full px-4 py-3 rounded-lg border ${
                    errors.code ? 'border-red-300' : 'border-gray-300'
                  } focus:ring-2 focus:ring-green-500 focus:border-transparent text-center text-xl tracking-widest font-mono`}
                  disabled={isSubmitting}
                />
                {errors.code && (
                  <p className="mt-2 text-sm text-red-600">{errors.code}</p>
                )}
              </div>

              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={resetForm.newPassword}
                  onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
                  placeholder="At least 8 characters"
                  className={`w-full px-4 py-3 rounded-lg border ${
                    errors.newPassword ? 'border-red-300' : 'border-gray-300'
                  } focus:ring-2 focus:ring-green-500 focus:border-transparent`}
                  disabled={isSubmitting}
                />
                {resetForm.newPassword && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          passwordStrength.score === 1
                            ? 'bg-red-500 w-1/3'
                            : passwordStrength.score === 2
                            ? 'bg-yellow-500 w-2/3'
                            : 'bg-green-500 w-full'
                        }`}
                      />
                    </div>
                    <span className="text-xs font-medium">{passwordStrength.label}</span>
                  </div>
                )}
                {errors.newPassword && (
                  <p className="mt-2 text-sm text-red-600">{errors.newPassword}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmNewPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm New Password
                </label>
                <input
                  id="confirmNewPassword"
                  type="password"
                  value={resetForm.confirmNewPassword}
                  onChange={(e) =>
                    setResetForm({ ...resetForm, confirmNewPassword: e.target.value })
                  }
                  placeholder="Re-enter your password"
                  className={`w-full px-4 py-3 rounded-lg border ${
                    errors.confirmNewPassword ? 'border-red-300' : 'border-gray-300'
                  } focus:ring-2 focus:ring-green-500 focus:border-transparent`}
                  disabled={isSubmitting}
                />
                {errors.confirmNewPassword && (
                  <p className="mt-2 text-sm text-red-600">{errors.confirmNewPassword}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? (
                  <span>Resetting...</span>
                ) : (
                  <>
                    <span>Reset Password</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStep('request')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Back
              </button>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
