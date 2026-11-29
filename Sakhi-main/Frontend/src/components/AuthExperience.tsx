import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { VerificationPanel } from './VerificationPanel';
import {
  authenticateMember,
  evaluatePasswordStrength,
  getRememberedIdentifier,
  registerMember,
  validateForgotIdentifier,
  validateLoginForm,
  validateSignupForm,
  DEMO_MEMBER,
  type SakhiUser,
  type ValidationErrors,
} from '../utils/authLogic';

export type AuthMode = 'login' | 'signup' | 'forgot';

interface AuthExperienceProps {
  onSuccess: (user: SakhiUser) => void;
}

export function AuthExperience({ onSuccess }: AuthExperienceProps) {
  const remembered = getRememberedIdentifier();

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showTermsPreview, setShowTermsPreview] = useState(false);

  // Login State
  const [identifier, setIdentifier] = useState(remembered);
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(remembered));
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginErrors, setLoginErrors] = useState<
    ValidationErrors<'identifier' | 'password'>
  >({});

  // Signup State
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupErrors, setSignupErrors] = useState<
    ValidationErrors<
      'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword' | 'acceptTerms'
    >
  >({});

  // Forgot Password State
  const [forgotIdentifier, setForgotIdentifier] = useState(remembered);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);

  // Verification State (for Cognito)
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');


  const passwordStrength = evaluatePasswordStrength(signupPassword);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setServerError(null);
    setStatusMessage(null);
    setLoginErrors({});
    setSignupErrors({});
    setForgotError(null);
    if (nextMode !== 'forgot') {
      setForgotSent(false);
    }
  };

  const handleDemoFill = () => {
    setIdentifier(DEMO_MEMBER.email);
    setLoginPassword(DEMO_MEMBER.password);
    setRememberMe(true);
    setLoginErrors({});
    setServerError(null);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setStatusMessage(null);

    const errors = validateLoginForm({
      identifier,
      password: loginPassword,
      rememberMe,
    });
    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    await new Promise((r) => window.setTimeout(r, 320));

    const result = await authenticateMember({
      identifier,
      password: loginPassword,
      rememberMe,
    });

    setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    setStatusMessage('Welcome back to your sanctuary.');
    onSuccess(result.user);
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setStatusMessage(null);

    const errors = validateSignupForm({
      fullName,
      email: signupEmail,
      phone: signupPhone,
      password: signupPassword,
      confirmPassword,
      acceptTerms,
    });
    setSignupErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    await new Promise((r) => window.setTimeout(r, 360));

    const result = await registerMember({
      fullName,
      email: signupEmail,
      phone: signupPhone,
      password: signupPassword,
      confirmPassword,
      acceptTerms,
    });

setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    // Check if user needs email verification (Cognito)
    if (result.needsVerification) {
      setVerificationEmail(signupEmail);
      setShowVerification(true);
      setStatusMessage('Please check your email for the verification code.');
      return;
    }

    // Local storage auth or already verified
    if (result.user) {
      setStatusMessage('Your S.A.K.H.I profile is ready.');
      onSuccess(result.user);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateForgotIdentifier(forgotIdentifier);
    setForgotError(err);
    if (err) return;

    setSubmitting(true);
    await new Promise((r) => window.setTimeout(r, 280));
    setSubmitting(false);
    setForgotSent(true);
  };

  return (
    <div className="w-full max-w-[440px] mx-auto">
      {/* Pearl & Blush-Platinum Card Container */}
      <div
        className="relative rounded-[24px] border border-[#e3cdd6] bg-gradient-to-b from-[#ffffff]/96 via-[#fdf8fa]/94 to-[#f8ecf1]/96 p-6 sm:p-8 shadow-[0_24px_60px_-20px_rgba(140,68,94,0.16),inset_0_1px_0_rgba(255,255,255,0.92)]"
        data-testid="auth-card"
      >
        {/* Top Rose-Platinum Hairline Accent */}
        <div
          aria-hidden="true"
          className="absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d48da2]/85 to-transparent"
        />

        {/* Show verification panel if needed */}
        {showVerification && (
          <VerificationPanel
            email={verificationEmail}
            onSuccess={async (user) => {
              setShowVerification(false);
              setStatusMessage('Email verified successfully!');
              onSuccess(user);
            }}
            onCancel={() => {
              setShowVerification(false);
              setServerError(null);
            }}
          />
        )}

        {/* Show auth forms only if not verifying */}
        {!showVerification && (
          <>
        {/* Mode Switcher (Login / Create Account) */}
        {mode !== 'forgot' && (
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 p-1 mb-7 rounded-[14px] bg-[#f4e8ed] border border-[#e4cfd7]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`min-h-[40px] rounded-[10px] text-[13px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#2a1a22] shadow-[0_2px_10px_rgba(140,68,94,0.1)]'
                  : 'text-[#6a4e5b] hover:text-[#2a1a22]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`min-h-[40px] rounded-[10px] text-[13px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#2a1a22] shadow-[0_2px_10px_rgba(140,68,94,0.1)]'
                  : 'text-[#6a4e5b] hover:text-[#2a1a22]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {mode === 'login' && (
            <motion.div
              key="login-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="mb-6">
                <h2 className="font-display text-[28px] font-semibold tracking-tight text-[#18151d] leading-tight">
                  Enter your sanctuary
                </h2>
                <p className="mt-1.5 text-[14px] text-[#5c5567] leading-relaxed">
                  Sign in with your email address or phone number.
                </p>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="mb-5 rounded-[12px] border border-[#c97a8e]/45 bg-[#faeef2] px-4 py-3 text-[13px] text-[#7a3146]"
                >
                  {serverError}
                </div>
              )}

              {statusMessage && (
                <div
                  role="status"
                  className="mb-5 rounded-[12px] border border-[#b5aebf]/50 bg-[#f3f1f6] px-4 py-3 text-[13px] text-[#2b2633]"
                >
                  {statusMessage}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="block text-[13px] font-medium text-[#2b2633] mb-1.5"
                  >
                    Email or phone number
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="login-identifier"
                      name="identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (loginErrors.identifier) {
                          setLoginErrors((prev) => ({ ...prev, identifier: undefined }));
                        }
                      }}
                      placeholder="name@domain.com or +1 415 000 0000"
                      aria-invalid={Boolean(loginErrors.identifier)}
                      aria-describedby={
                        loginErrors.identifier ? 'login-identifier-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        loginErrors.identifier
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                  </div>
                  {loginErrors.identifier && (
                    <p
                      id="login-identifier-error"
                      role="alert"
                      className="mt-1.5 text-[12px] text-[#99455c]"
                    >
                      {loginErrors.identifier}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-[13px] font-medium text-[#2b2633]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[12px] font-medium text-[#8f4c60] hover:text-[#6f3547] underline-offset-4 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="login-password"
                      name="password"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (loginErrors.password) {
                          setLoginErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                      placeholder="Enter your password"
                      aria-invalid={Boolean(loginErrors.password)}
                      aria-describedby={
                        loginErrors.password ? 'login-password-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-11 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        loginErrors.password
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((s) => !s)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[8px] text-[#6d6678] hover:text-[#18151d] hover:bg-[#f2eff5] transition-colors cursor-pointer"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {loginErrors.password && (
                    <p
                      id="login-password-error"
                      role="alert"
                      className="mt-1.5 text-[12px] text-[#99455c]"
                    >
                      {loginErrors.password}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#b5aebf] accent-[#995368] cursor-pointer"
                    />
                    <span className="text-[13px] text-[#4e4858]">Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleDemoFill}
                    className="text-[12px] font-medium text-[#5c5567] hover:text-[#18151d] underline underline-offset-4 cursor-pointer"
                  >
                    Use demo profile
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="group relative w-full min-h-[46px] mt-2 inline-flex items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-[#512f3d] via-[#714054] to-[#512f3d] text-[#fff9fb] text-[14px] font-medium tracking-[0.02em] shadow-[0_12px_26px_-8px_rgba(128,60,86,0.45)] hover:shadow-[0_14px_30px_-8px_rgba(153,83,104,0.55)] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 cursor-pointer"
                >
                  <span>{submitting ? 'Entering sanctuary…' : 'Sign In'}</span>
                  {!submitting && (
                    <ArrowRight
                      aria-hidden="true"
                      className="w-4 h-4 text-[#f7cfd9] transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-[13px] text-[#5c5567]">
                New to S.A.K.H.I?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[#8f4c60] hover:text-[#6f3547] underline-offset-4 hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            </motion.div>
          )}

          {mode === 'signup' && (
            <motion.div
              key="signup-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="mb-5">
                <h2 className="font-display text-[28px] font-semibold tracking-tight text-[#18151d] leading-tight">
                  Begin your membership
                </h2>
                <p className="mt-1 text-[14px] text-[#5c5567]">
                  Craft your private S.A.K.H.I profile.
                </p>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="mb-4 rounded-[12px] border border-[#c97a8e]/45 bg-[#faeef2] px-4 py-3 text-[13px] text-[#7a3146]"
                >
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSignupSubmit} noValidate className="space-y-3.5">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-[13px] font-medium text-[#2b2633] mb-1"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <User
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="signup-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (signupErrors.fullName) {
                          setSignupErrors((p) => ({ ...p, fullName: undefined }));
                        }
                      }}
                      placeholder="Amara Sen"
                      aria-invalid={Boolean(signupErrors.fullName)}
                      aria-describedby={
                        signupErrors.fullName ? 'signup-name-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        signupErrors.fullName
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                  </div>
                  {signupErrors.fullName && (
                    <p id="signup-name-error" role="alert" className="mt-1 text-[12px] text-[#99455c]">
                      {signupErrors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-[13px] font-medium text-[#2b2633] mb-1"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={signupEmail}
                      onChange={(e) => {
                        setSignupEmail(e.target.value);
                        if (signupErrors.email) {
                          setSignupErrors((p) => ({ ...p, email: undefined }));
                        }
                      }}
                      placeholder="you@domain.com"
                      aria-invalid={Boolean(signupErrors.email)}
                      aria-describedby={
                        signupErrors.email ? 'signup-email-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        signupErrors.email
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                  </div>
                  {signupErrors.email && (
                    <p id="signup-email-error" role="alert" className="mt-1 text-[12px] text-[#99455c]">
                      {signupErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-phone"
                    className="block text-[13px] font-medium text-[#2b2633] mb-1"
                  >
                    Phone number <span className="text-[#7c7489] font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <Phone
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="signup-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={signupPhone}
                      onChange={(e) => {
                        setSignupPhone(e.target.value);
                        if (signupErrors.phone) {
                          setSignupErrors((p) => ({ ...p, phone: undefined }));
                        }
                      }}
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(signupErrors.phone)}
                      aria-describedby={
                        signupErrors.phone ? 'signup-phone-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        signupErrors.phone
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                  </div>
                  {signupErrors.phone && (
                    <p id="signup-phone-error" role="alert" className="mt-1 text-[12px] text-[#99455c]">
                      {signupErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="signup-password"
                      className="block text-[13px] font-medium text-[#2b2633]"
                    >
                      Password
                    </label>
                    {signupPassword && (
                      <span className="text-[11px] font-medium text-[#6d6678]">
                        {passwordStrength.label}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="signup-password"
                      name="password"
                      type={showSignupPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={signupPassword}
                      onChange={(e) => {
                        setSignupPassword(e.target.value);
                        if (signupErrors.password) {
                          setSignupErrors((p) => ({ ...p, password: undefined }));
                        }
                      }}
                      placeholder="At least 8 characters"
                      aria-invalid={Boolean(signupErrors.password)}
                      aria-describedby={
                        signupErrors.password ? 'signup-password-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-11 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        signupErrors.password
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((s) => !s)}
                      aria-label={
                        showSignupPassword ? 'Hide signup password' : 'Show signup password'
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[8px] text-[#6d6678] hover:text-[#18151d] hover:bg-[#f2eff5] transition-colors cursor-pointer"
                    >
                      {showSignupPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {signupPassword && (
                    <div aria-hidden="true" className="grid grid-cols-3 gap-1.5 mt-2">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= step
                              ? passwordStrength.score === 3
                                ? 'bg-[#8f4c60]'
                                : 'bg-[#c98b9d]'
                              : 'bg-[#e3dfe9]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  {signupErrors.password && (
                    <p id="signup-password-error" role="alert" className="mt-1 text-[12px] text-[#99455c]">
                      {signupErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-confirm"
                    className="block text-[13px] font-medium text-[#2b2633] mb-1"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="signup-confirm"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (signupErrors.confirmPassword) {
                          setSignupErrors((p) => ({ ...p, confirmPassword: undefined }));
                        }
                      }}
                      placeholder="Re-enter your password"
                      aria-invalid={Boolean(signupErrors.confirmPassword)}
                      aria-describedby={
                        signupErrors.confirmPassword ? 'signup-confirm-error' : undefined
                      }
                      className={`w-full min-h-[44px] pl-10 pr-11 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                        signupErrors.confirmPassword
                          ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                          : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((s) => !s)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[8px] text-[#6d6678] hover:text-[#18151d] hover:bg-[#f2eff5] transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {signupErrors.confirmPassword && (
                    <p id="signup-confirm-error" role="alert" className="mt-1 text-[12px] text-[#99455c]">
                      {signupErrors.confirmPassword}
                    </p>
                  )}
                </div>

                <div>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => {
                        setAcceptTerms(e.target.checked);
                        if (signupErrors.acceptTerms) {
                          setSignupErrors((p) => ({ ...p, acceptTerms: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(signupErrors.acceptTerms)}
                      className="mt-0.5 w-4 h-4 rounded border-[#b5aebf] accent-[#995368] cursor-pointer"
                    />
                    <span className="text-[12.5px] text-[#4e4858] leading-snug">
                      I agree to the S.A.K.H.I{' '}
                      <button
                        type="button"
                        onClick={() => setShowTermsPreview((v) => !v)}
                        className="font-medium text-[#8f4c60] underline underline-offset-4 cursor-pointer"
                      >
                        Terms & Privacy Commitment
                      </button>
                      .
                    </span>
                  </label>
                  {signupErrors.acceptTerms && (
                    <p role="alert" className="mt-1 text-[12px] text-[#99455c]">
                      {signupErrors.acceptTerms}
                    </p>
                  )}
                  {showTermsPreview && (
                    <div className="mt-2 rounded-[10px] border border-[#dad5e1] bg-[#f5f3f7] p-3 text-[12px] text-[#554e60] leading-relaxed">
                      Your S.A.K.H.I profile and reflections remain private on this device. No external data sharing or third-party tracking is active.
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="group relative w-full min-h-[46px] mt-1 inline-flex items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-[#512f3d] via-[#714054] to-[#512f3d] text-[#fff9fb] text-[14px] font-medium tracking-[0.02em] shadow-[0_12px_26px_-8px_rgba(128,60,86,0.45)] hover:shadow-[0_14px_30px_-8px_rgba(153,83,104,0.55)] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 cursor-pointer"
                >
                  <span>{submitting ? 'Creating profile…' : 'Create Account'}</span>
                  {!submitting && (
                    <ArrowRight
                      aria-hidden="true"
                      className="w-4 h-4 text-[#f7cfd9] transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-[13px] text-[#5c5567]">
                Already a member?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#8f4c60] hover:text-[#6f3547] underline-offset-4 hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </motion.div>
          )}

          {mode === 'forgot' && (
            <motion.div
              key="forgot-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="mb-6">
                <h2 className="font-display text-[28px] font-semibold tracking-tight text-[#18151d] leading-tight">
                  Restore access
                </h2>
                <p className="mt-1.5 text-[14px] text-[#5c5567] leading-relaxed">
                  Enter your email address or phone number and we will prepare a reset link.
                </p>
              </div>

              {forgotSent ? (
                <div className="space-y-5">
                  <div
                    role="status"
                    className="rounded-[14px] border border-[#d4b6c1] bg-[#faf3f6] p-4 flex items-start gap-3"
                  >
                    <div className="w-7 h-7 rounded-full bg-white border border-[#e2b4c2] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-4 h-4 text-[#8f4c60]" />
                    </div>
                    <div className="text-[13px] text-[#3a3344] leading-relaxed">
                      Recovery instructions have been prepared for{' '}
                      <span className="font-medium text-[#18151d]">{forgotIdentifier}</span>.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#cfc9d7] bg-white text-[14px] font-medium text-[#18151d] hover:bg-[#f6f4f8] transition-colors cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="forgot-identifier"
                      className="block text-[13px] font-medium text-[#2b2633] mb-1.5"
                    >
                      Email or phone number
                    </label>
                    <div className="relative">
                      <Mail
                        aria-hidden="true"
                        className="w-4 h-4 text-[#7c7489] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="forgot-identifier"
                        name="forgotIdentifier"
                        type="text"
                        value={forgotIdentifier}
                        onChange={(e) => {
                          setForgotIdentifier(e.target.value);
                          if (forgotError) setForgotError(null);
                        }}
                        placeholder="name@domain.com or +1 415 000 0000"
                        aria-invalid={Boolean(forgotError)}
                        className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-[12px] bg-white border text-[14px] text-[#18151d] placeholder:text-[#968fa1] transition-all duration-150 focus:outline-none ${
                          forgotError
                            ? 'border-[#b85a73] ring-2 ring-[#b85a73]/15'
                            : 'border-[#d6d1dd] hover:border-[#b5aebf] focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/55'
                        }`}
                      />
                    </div>
                    {forgotError && (
                      <p role="alert" className="mt-1.5 text-[12px] text-[#99455c]">
                        {forgotError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[46px] rounded-[12px] bg-gradient-to-r from-[#512f3d] via-[#714054] to-[#512f3d] text-[#fff9fb] text-[14px] font-medium shadow-[0_12px_26px_-8px_rgba(128,60,86,0.45)] hover:shadow-[0_14px_30px_-8px_rgba(153,83,104,0.55)] transition-all duration-200 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Sending instructions…' : 'Send Reset Instructions'}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full min-h-[40px] text-[13px] font-medium text-[#5c5567] hover:text-[#18151d] cursor-pointer"
                  >
                    Return to Sign In
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        </>
        )}
      </div>
    </div>
  );
}
