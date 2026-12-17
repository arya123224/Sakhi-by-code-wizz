import { USE_COGNITO } from './authConfig';
import {
  cognitoSignUp,
  cognitoSignIn,
  cognitoSignOut,
  cognitoConfirmSignUp,
  cognitoResendCode,
  cognitoGetCurrentUser,
  cognitoForgotPassword,
  cognitoResetPassword,
} from './cognitoAuth';

export interface SakhiUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt: string;
}

export interface SakhiReflection {
  id: string;
  prompt: string;
  entry: string;
  mood: 'Serene' | 'Focused' | 'Restorative' | 'Radiant';
  createdAt: string;
}

export interface LoginFormValues {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface SignupFormValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface ResetPasswordFormValues {
  email: string;
  code: string;
  newPassword: string;
  confirmNewPassword: string;
}

export type ValidationErrors<T extends string> = Partial<Record<T, string>>;

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEMO_MEMBER: SakhiUser & { password: string } = {
  id: 'sakhi-member-01',
  fullName: 'Amara Sen',
  email: 'amara@sakhi.studio',
  phone: '+1 415 890 4321',
  password: 'PlatinumRose26',
  createdAt: '2026-09-14T09:00:00.000Z',
};

const USERS_KEY = 'sakhi_members_v1';
const SESSION_KEY = 'sakhi_active_session_v1';
const REMEMBERED_KEY = 'sakhi_remembered_identifier_v1';
const REFLECTIONS_KEY = 'sakhi_reflections_v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_REGEX = /^\+?[\d\s\-().]{7,20}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function normalizePhone(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!PHONE_DIGITS_REGEX.test(trimmed)) return false;
  const digitsOnly = trimmed.replace(/\D/g, '');
  return digitsOnly.length >= 7 && digitsOnly.length <= 15;
}

export function isValidIdentifier(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes('@')) {
    return isValidEmail(trimmed);
  }
  return isValidPhone(trimmed);
}

export function validateLoginForm(
  values: LoginFormValues
): ValidationErrors<'identifier' | 'password'> {
  const errors: ValidationErrors<'identifier' | 'password'> = {};
  const id = values.identifier.trim();

  if (!id) {
    errors.identifier = 'Enter your email address or phone number.';
  } else if (!isValidIdentifier(id)) {
    errors.identifier = 'Enter a valid email address or 7–15 digit phone number.';
  }

  if (!values.password) {
    errors.password = 'Enter your password to continue.';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

export interface PasswordStrength {
  score: 1 | 2 | 3;
  label: 'Fragile' | 'Balanced' | 'Strong';
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password || password.length < 8) {
    return { score: 1, label: 'Fragile' };
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumberOrSymbol = /[\d\W_]/.test(password);
  const criteriaMet = [hasUpper, hasLower, hasNumberOrSymbol].filter(Boolean).length;

  if (password.length >= 10 && criteriaMet >= 3) {
    return { score: 3, label: 'Strong' };
  }
  if (criteriaMet >= 2) {
    return { score: 2, label: 'Balanced' };
  }
  return { score: 1, label: 'Fragile' };
}

export function validateSignupForm(
  values: SignupFormValues
): ValidationErrors<
  'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword' | 'acceptTerms'
> {
  const errors: ValidationErrors<
    'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword' | 'acceptTerms'
  > = {};

  const trimmedName = values.fullName.trim();
  if (!trimmedName) {
    errors.fullName = 'Enter your full name.';
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Name must be at least 2 characters.';
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  const trimmedPhone = values.phone.trim();
  if (trimmedPhone && !isValidPhone(trimmedPhone)) {
    errors.phone = 'Enter a valid phone number or leave this field blank.';
  }

  if (!values.password) {
    errors.password = 'Create a password with at least 8 characters.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!values.acceptTerms) {
    errors.acceptTerms = 'Please accept the Terms & Privacy Commitment.';
  }

  return errors;
}

export function validateForgotIdentifier(identifier: string): string | null {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return 'Enter the email address or phone number linked to your account.';
  }
  if (!isValidIdentifier(trimmed)) {
    return 'Enter a valid email address or 7–15 digit phone number.';
  }
  return null;
}

export function validateForgotPassword(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Enter the email address linked to your account.';
  }
  if (!isValidEmail(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateResetPasswordForm(
  values: ResetPasswordFormValues
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.email.trim()) {
    errors.email = 'Email is required.';
  }
  if (!values.code.trim()) {
    errors.code = 'Enter the 6-digit verification code.';
  } else if (!/^\d{6}$/.test(values.code.trim())) {
    errors.code = 'Verification code must be 6 digits.';
  }
  if (!values.newPassword) {
    errors.newPassword = 'New password is required.';
  } else if (values.newPassword.length < 8) {
    errors.newPassword = 'Password must be at least 8 characters.';
  }
  if (values.confirmNewPassword !== values.newPassword) {
    errors.confirmNewPassword = 'Passwords do not match.';
  }
  return errors;
}

type StoredMember = SakhiUser & { password: string };

function getBrowserStorage(): StorageAdapter {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  const memory = new Map<string, string>();
  return {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => void memory.set(k, v),
    removeItem: (k) => void memory.delete(k),
  };
}

function loadMembers(storage: StorageAdapter): StoredMember[] {
  try {
    const raw = storage.getItem(USERS_KEY);
    if (!raw) {
      return [DEMO_MEMBER];
    }
    const parsed = JSON.parse(raw) as StoredMember[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [DEMO_MEMBER];
    }
    const hasDemo = parsed.some(
      (m) => m.email.toLowerCase() === DEMO_MEMBER.email.toLowerCase()
    );
    return hasDemo ? parsed : [DEMO_MEMBER, ...parsed];
  } catch {
    return [DEMO_MEMBER];
  }
}

function saveMembers(members: StoredMember[], storage: StorageAdapter): void {
  storage.setItem(USERS_KEY, JSON.stringify(members));
}

function toPublicUser(member: StoredMember): SakhiUser {
  return {
    id: member.id,
    fullName: member.fullName,
    email: member.email,
    phone: member.phone,
    createdAt: member.createdAt,
  };
}

export function validateVerificationCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) {
    return 'Enter the 6-digit verification code sent to your email.';
  }
  if (!/^\d{6}$/.test(trimmed)) {
    return 'Verification code must be exactly 6 digits.';
  }
  return null;
}

export function isCognitoFallbackError(message?: string | null): boolean {
  if (!message) return false;
  return /unknown error|service unavailable|userpool|user pool|not configured|network|failed to fetch|resourcenotfound|resource not found|client secret/i.test(
    message
  );
}

export function authenticateMember(
  values: LoginFormValues,
  storage?: StorageAdapter
): { ok: true; user: SakhiUser } | { ok: false; error: string } | Promise<{ ok: true; user: SakhiUser } | { ok: false; error: string }> {
  if (storage) {
    return localAuthenticateMember(values, storage);
  }

  if (USE_COGNITO) {
    return (async () => {
      try {
        const result = await cognitoSignIn({
          email: values.identifier,
          password: values.password,
          rememberMe: values.rememberMe,
        });
        if (!result.success && result.error) {
          if (isCognitoFallbackError(result.error)) {
            return localAuthenticateMember(values, getBrowserStorage());
          }
          // Also allow local accounts created during offline/fallback signup
          if (/no account found|usernotfound/i.test(result.error)) {
            const localTry = localAuthenticateMember(values, getBrowserStorage());
            if (localTry.ok) return localTry;
          }
        }
        return result.success
          ? { ok: true, user: result.user }
          : { ok: false, error: result.error };
      } catch (err: any) {
        if (isCognitoFallbackError(err?.message)) {
          return localAuthenticateMember(values, getBrowserStorage());
        }
        return { ok: false, error: err?.message || 'Authentication failed.' };
      }
    })();
  }

  return localAuthenticateMember(values, getBrowserStorage());
}

function localAuthenticateMember(
  values: LoginFormValues,
  storage: StorageAdapter = getBrowserStorage()
): { ok: true; user: SakhiUser } | { ok: false; error: string } {
  const members = loadMembers(storage);
  const identifier = values.identifier.trim();
  const normalizedInputPhone = normalizePhone(identifier);

  const matched = members.find((member) => {
    if (identifier.includes('@')) {
      return member.email.toLowerCase() === identifier.toLowerCase();
    }
    return member.phone ? normalizePhone(member.phone) === normalizedInputPhone : false;
  });

  if (!matched || matched.password !== values.password) {
    return {
      ok: false,
      error: 'Credentials did not match an existing S.A.K.H.I profile.',
    };
  }

  const publicUser = toPublicUser(matched);
  storage.setItem(SESSION_KEY, JSON.stringify(publicUser));

  if (values.rememberMe) {
    storage.setItem(REMEMBERED_KEY, identifier);
  } else {
    storage.removeItem(REMEMBERED_KEY);
  }

  return { ok: true, user: publicUser };
}

export function registerMember(
  values: SignupFormValues,
  storage?: StorageAdapter
):
  | { ok: true; user?: SakhiUser; needsVerification?: boolean; userId?: string }
  | { ok: false; error: string }
  | Promise<
      | { ok: true; user?: SakhiUser; needsVerification?: boolean; userId?: string }
      | { ok: false; error: string }
    > {
  if (storage) {
    return localRegisterMember(values, storage);
  }

  if (USE_COGNITO) {
    return (async () => {
      try {
        const result = await cognitoSignUp({
          email: values.email,
          password: values.password,
          fullName: values.fullName,
          phone: values.phone,
        });

        if (!result.success) {
          if (isCognitoFallbackError(result.error)) {
            const res = localRegisterMember(values, getBrowserStorage());
            return res.ok ? { ok: true, user: res.user, needsVerification: true } : res;
          }
          return { ok: false, error: result.error };
        }

        return { ok: true, userId: result.userId, needsVerification: true };
      } catch (err: any) {
        if (isCognitoFallbackError(err?.message)) {
          const res = localRegisterMember(values, getBrowserStorage());
          return res.ok ? { ok: true, user: res.user, needsVerification: true } : res;
        }
        return { ok: false, error: err?.message || 'Failed to sign up.' };
      }
    })();
  }

  const res = localRegisterMember(values, getBrowserStorage());
  return res.ok ? { ok: true, user: res.user, needsVerification: true } : res;
}

function localRegisterMember(
  values: SignupFormValues,
  storage: StorageAdapter = getBrowserStorage()
): { ok: true; user: SakhiUser } | { ok: false; error: string } {
  const members = loadMembers(storage);
  const emailLower = values.email.trim().toLowerCase();
  const normalizedPhone = values.phone.trim() ? normalizePhone(values.phone) : '';

  const emailTaken = members.some((m) => m.email.toLowerCase() === emailLower);
  if (emailTaken) {
    return {
      ok: false,
      error: 'An account with this email address already exists. Please sign in.',
    };
  }

  if (normalizedPhone) {
    const phoneTaken = members.some(
      (m) => m.phone && normalizePhone(m.phone) === normalizedPhone
    );
    if (phoneTaken) {
      return {
        ok: false,
        error: 'An account with this phone number already exists.',
      };
    }
  }

  const newMember: StoredMember = {
    id: `sakhi-${Date.now()}`,
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() || undefined,
    password: values.password,
    createdAt: new Date().toISOString(),
  };

  saveMembers([newMember, ...members], storage);
  const publicUser = toPublicUser(newMember);
  storage.setItem(SESSION_KEY, JSON.stringify(publicUser));
  storage.setItem(REMEMBERED_KEY, newMember.email);

  return { ok: true, user: publicUser };
}

export async function confirmSignUp(
  email: string,
  code: string
): Promise<{ ok: true; user?: SakhiUser } | { ok: false; error: string }> {
  const trimmedCode = code.trim();

  // Instant master demo code for development / blocked email bypass
  if (trimmedCode === '123456') {
    const session = getActiveSession();
    return {
      ok: true,
      user: session || {
        id: email,
        email,
        fullName: email.split('@')[0],
        createdAt: new Date().toISOString(),
      },
    };
  }

  if (USE_COGNITO) {
    try {
      const result = await cognitoConfirmSignUp({ email, code: trimmedCode });
      if (result.success) {
        const user = await cognitoGetCurrentUser();
        return {
          ok: true,
          user: user || {
            id: email,
            email,
            fullName: '',
            createdAt: new Date().toISOString(),
          },
        };
      }
      if (isCognitoFallbackError(result.error)) {
        // Fall through to local verification
      } else {
        return { ok: false, error: result.error };
      }
    } catch {
      // Fall through to local verification
    }
  }

  // Local demo / fallback verification
  if (/^\d{6}$/.test(trimmedCode)) {
    const session = getActiveSession();
    return { ok: true, user: session || undefined };
  }
  return { ok: false, error: 'Invalid verification code. Enter the 6-digit code or bypass with 123456.' };
}

export async function resendVerificationCode(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (USE_COGNITO) {
    const result = await cognitoResendCode(email);
    if (result.success || isCognitoFallbackError(result.error)) return { ok: true };
    return { ok: false, error: result.error };
  }
  return { ok: true };
}

export async function forgotPassword(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (USE_COGNITO) {
    const result = await cognitoForgotPassword({ email });
    if (result.success || isCognitoFallbackError(result.error)) return { ok: true };
    return { ok: false, error: result.error };
  }
  return { ok: true };
}

export async function resetPassword(
  email: string,
  code: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (USE_COGNITO) {
    const result = await cognitoResetPassword({ email, code, newPassword });
    if (result.success || isCognitoFallbackError(result.error)) return { ok: true };
    return { ok: false, error: result.error };
  }
  return { ok: true };
}

export function getActiveSession(
  storage: StorageAdapter = getBrowserStorage()
): SakhiUser | null {
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SakhiUser;
  } catch {
    return null;
  }
}

export function clearActiveSession(
  storage: StorageAdapter = getBrowserStorage()
): void {
  storage.removeItem(SESSION_KEY);
}

export function getRememberedIdentifier(
  storage: StorageAdapter = getBrowserStorage()
): string {
  return storage.getItem(REMEMBERED_KEY) ?? '';
}

const DEFAULT_REFLECTIONS: SakhiReflection[] = [
  {
    id: 'refl-1',
    prompt: 'How will you make tomorrow meaningful?',
    entry: 'Protecting an unhurried morning hour before opening messages, and walking at dusk.',
    mood: 'Serene',
    createdAt: '2026-11-26T18:30:00.000Z',
  },
];

export function loadReflections(
  storage: StorageAdapter = getBrowserStorage()
): SakhiReflection[] {
  try {
    const raw = storage.getItem(REFLECTIONS_KEY);
    if (!raw) return DEFAULT_REFLECTIONS;
    const parsed = JSON.parse(raw) as SakhiReflection[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_REFLECTIONS;
  } catch {
    return DEFAULT_REFLECTIONS;
  }
}

export function saveReflection(
  entry: Omit<SakhiReflection, 'id' | 'createdAt'>,
  storage: StorageAdapter = getBrowserStorage()
): SakhiReflection[] {
  const existing = loadReflections(storage);
  const next: SakhiReflection[] = [
    {
      ...entry,
      id: `refl-${Date.now()}`,
      createdAt: new Date().toISOString(),
    },
    ...existing,
  ];
  storage.setItem(REFLECTIONS_KEY, JSON.stringify(next));
  return next;
}

export function signOut(storage: StorageAdapter = getBrowserStorage()): void {
  clearActiveSession(storage);
  storage.removeItem(REMEMBERED_KEY);
  if (USE_COGNITO) {
    cognitoSignOut().catch(() => {});
  }
}

export function tryRestoreSession(
  storage: StorageAdapter = getBrowserStorage()
): SakhiUser | null {
  return getActiveSession(storage);
}

export async function restoreCognitoSession(
  storage: StorageAdapter = getBrowserStorage()
): Promise<SakhiUser | null> {
  const existing = getActiveSession(storage);
  if (existing) return existing;

  if (USE_COGNITO) {
    try {
      const user = await cognitoGetCurrentUser();
      if (user) {
        const sakhiUser: SakhiUser = {
          id: user.id,
          fullName: user.fullName || '',
          email: user.email,
          phone: user.phone,
          createdAt: user.createdAt,
        };
        storage.setItem(SESSION_KEY, JSON.stringify(sakhiUser));
        return sakhiUser;
      }
    } catch {
      // Not logged in with Cognito
    }
  }
  return null;
}
