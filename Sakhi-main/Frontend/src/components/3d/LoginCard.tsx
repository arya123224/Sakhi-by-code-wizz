import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Mail,
  Lock,
} from 'lucide-react';
import {
  AuthUser,
  ValidationErrors,
  hasErrors,
  validateSignInInput,
  validateSignUpInput,
} from '../../utils/authLogic';
import {
  signInWithEmail,
  signUpWithEmail,
  requestPasswordReset,
} from '../../services/authService';

interface LoginCardProps {
  initialMode?: 'signin' | 'signup';
  onAuthenticated: (user: AuthUser) => void;
}

export function LoginCard({
  initialMode = 'signin',
  onAuthenticated,
}: LoginCardProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setResetMessage(null);

    if (mode === 'signin') {
      const v = validateSignInInput(emailOrPhone, password);
      setErrors(v);
      if (hasErrors(v)) return;

      setSubmitting(true);
      try {
        const user = await signInWithEmail(emailOrPhone, password);
        onAuthenticated(user);
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      const v = validateSignUpInput(name, emailOrPhone, password, confirmPassword);
      setErrors(v);
      if (hasErrors(v)) return;

      setSubmitting(true);
      try {
        const user = await signUpWithEmail(name, emailOrPhone, password);
        onAuthenticated(user);
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Unable to create account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!emailOrPhone.trim()) {
        setErrors({ email: 'Email is required' });
        return;
      }
      
      setSubmitting(true);
      try {
        const msg = await requestPasswordReset(emailOrPhone);
        setResetMessage(msg);
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Reset failed. Try again.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const useDemoProfile = () => {
    setEmailOrPhone('aria@sakhi.world');
    setPassword('Sakhi2026!');
    setErrors({});
    setServerError(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-md"
    >
      {/* Glass Card Container */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
        }}
        className="rounded-3xl p-8 relative"
      >
        {/* Header */}
        <div className="mb-8">
          <h1 
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              color: '#2D2D2D',
              fontSize: '2rem',
              fontWeight: 400,
              letterSpacing: '0.05em',
              marginBottom: '0.5rem',
            }}
          >
            {mode === 'signin' && 'Enter your sanctuary'}
            {mode === 'signup' && 'Create your sanctuary'}
            {mode === 'forgot' && 'Reset password'}
          </h1>
          <p style={{ color: '#666', fontSize: '0.875rem' }}>
            {mode === 'signin' && 'Sign in with your email address or phone number.'}
            {mode === 'signup' && 'Join the Sakhi community for holistic wellness.'}
            {mode === 'forgot' && 'Enter your email to receive a reset link.'}
          </p>
        </div>

        {/* Error Messages */}
        {serverError && (
          <div
            role="alert"
            style={{
              backgroundColor: '#FFF5F5',
              borderColor: '#FEB2B2',
              color: '#C53030',
            }}
            className="mb-4 flex items-start gap-2 rounded-xl border p-3 text-sm"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {resetMessage && (
          <div
            role="status"
            style={{
              backgroundColor: '#F0FFF4',
              borderColor: '#9AE6B4',
              color: '#22543D',
            }}
            className="mb-4 flex items-start gap-2 rounded-xl border p-3 text-sm"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resetMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name Field (Signup only) */}
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="name"
                style={{ color: '#4A4A4A', fontSize: '0.875rem', fontWeight: 500 }}
                className="block mb-2"
              >
                Full Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Your name"
                style={{
                  backgroundColor: '#F7F7F7',
                  border: '1px solid #E0E0E0',
                  color: '#2D2D2D',
                }}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all focus:border-[#8B4789] focus:ring-2 focus:ring-purple-100"
              />
              {errors.name && (
                <p style={{ color: '#C53030' }} className="mt-1 text-xs" role="alert">
                  {errors.name}
                </p>
              )}
            </div>
          )}

          {/* Email or Phone Field */}
          <div>
            <label
              htmlFor="email"
              style={{ color: '#4A4A4A', fontSize: '0.875rem', fontWeight: 500 }}
              className="block mb-2"
            >
              Email or phone number
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                id="email"
                type="text"
                value={emailOrPhone}
                onChange={(e) => {
                  setEmailOrPhone(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="name@domain.com or +1 415 000 0000"
                style={{
                  backgroundColor: '#F7F7F7',
                  border: '1px solid #E0E0E0',
                  color: '#2D2D2D',
                }}
                className="w-full rounded-xl pl-11 pr-4 py-3 text-sm outline-none transition-all focus:border-[#8B4789] focus:ring-2 focus:ring-purple-100"
              />
            </div>
            {errors.email && (
              <p style={{ color: '#C53030' }} className="mt-1 text-xs" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          {/* Password Field */}
          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="password"
                  style={{ color: '#4A4A4A', fontSize: '0.875rem', fontWeight: 500 }}
                >
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    style={{ color: '#8B4789' }}
                    className="text-xs hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  style={{
                    backgroundColor: '#F7F7F7',
                    border: '1px solid #E0E0E0',
                    color: '#2D2D2D',
                  }}
                  className="w-full rounded-xl pl-11 pr-11 py-3 text-sm outline-none transition-all focus:border-[#8B4789] focus:ring-2 focus:ring-purple-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p style={{ color: '#C53030' }} className="mt-1 text-xs" role="alert">
                  {errors.password}
                </p>
              )}
            </div>
          )}

          {/* Confirm Password (Signup only) */}
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="confirmPassword"
                style={{ color: '#4A4A4A', fontSize: '0.875rem', fontWeight: 500 }}
                className="block mb-2"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }}
                  placeholder="Confirm your password"
                  style={{
                    backgroundColor: '#F7F7F7',
                    border: '1px solid #E0E0E0',
                    color: '#2D2D2D',
                  }}
                  className="w-full rounded-xl pl-11 pr-4 py-3 text-sm outline-none transition-all focus:border-[#8B4789] focus:ring-2 focus:ring-purple-100"
                />
              </div>
              {errors.confirmPassword && (
                <p style={{ color: '#C53030' }} className="mt-1 text-xs" role="alert">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          )}

          {/* Remember Me & Demo Profile (Signin only) */}
          {mode === 'signin' && (
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: '#8B4789' }}
                  className="w-4 h-4 rounded"
                />
                <span style={{ color: '#4A4A4A', fontSize: '0.875rem' }}>Remember me</span>
              </label>
              
              <button
                type="button"
                onClick={useDemoProfile}
                style={{ color: '#8B4789' }}
                className="text-xs hover:underline"
              >
                Use demo profile
              </button>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            style={{
              background: 'linear-gradient(135deg, #6B4668 0%, #8B4789 100%)',
              color: '#FFFFFF',
            }}
            className="w-full rounded-xl py-3.5 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === 'signin' ? 'Signing in...' : mode === 'signup' ? 'Creating account...' : 'Sending reset link...'}</span>
              </>
            ) : (
              <>
                <span>{mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Links */}
        <div className="mt-6 text-center">
          {mode === 'signin' && (
            <p style={{ color: '#666', fontSize: '0.875rem' }}>
              New to S.A.K.H.I?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                style={{ color: '#8B4789' }}
                className="font-semibold hover:underline"
              >
                Create an account
              </button>
            </p>
          )}
          
          {mode === 'signup' && (
            <p style={{ color: '#666', fontSize: '0.875rem' }}>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signin')}
                style={{ color: '#8B4789' }}
                className="font-semibold hover:underline"
              >
                Sign In
              </button>
            </p>
          )}
          
          {mode === 'forgot' && (
            <p style={{ color: '#666', fontSize: '0.875rem' }}>
              Remember your password?{' '}
              <button
                type="button"
                onClick={() => setMode('signin')}
                style={{ color: '#8B4789' }}
                className="font-semibold hover:underline"
              >
                Sign In
              </button>
            </p>
          )}
        </div>

        {/* Footer Tagline */}
        <div className="mt-8 pt-6 border-t border-gray-200 text-center">
          <p style={{ color: '#999', fontSize: '0.75rem' }}>
            S.A.K.H.I Sanctuary · Encrypted local session
          </p>
          <p style={{ color: '#999', fontSize: '0.75rem', marginTop: '0.25rem' }}>
            Private Space · Reflective Design · Crafted for Women
          </p>
        </div>
      </div>
    </motion.div>
  );
}
