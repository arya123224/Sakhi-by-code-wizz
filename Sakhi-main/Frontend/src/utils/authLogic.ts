/**
 * Hybrid Authentication System for SAKHI
 * Supports both Local Storage (demo) and AWS Cognito
 */

import { USE_COGNITO } from './authConfig';

// Cognito imports
import {
  cognitoSignUp,
  cognitoSignIn,
  cognitoSignOut,
  cognitoConfirmSignUp,
  cognitoResendCode,
  cognitoGetCurrentUser,
  getRememberedEmail,
  type CognitoUser,
} from './cognitoAuth';

// Local storage types and functions
export interface SakhiUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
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

export type ValidationErrors<T extends string> = Partial<Record<T, string>>;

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

export function validateLoginForm(
  values: LoginFormValues
): ValidationErrors<'identifier' | 'password'> {
  const errors: ValidationErrors<'identifier' | 'password'> = {};
  const id = values.identifier.trim();

  if (!id) {
    errors.identifier = 'Enter your email address.';
  } else if (!isValidEmail(id)) {
    errors.identifier = 'Enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Enter your password to continue.';
  } else if (values.password.length < (USE_COGNITO ? 8 : 6)) {
    errors.password = `Password must be at least ${USE_COGNITO ? 8 : 6} characters.`;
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
  const hasNumber = /\d/.test(password);

  const criteriaMet = [hasUpper, hasLower, hasNumber].filter(Boolean).length;

  if (password.length >= 12 && criteriaMet === 3) {
    return { score: 3, label: 'Strong' };
  }
  if (password.length >= 10 && criteriaMet >= 2) {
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
    errors.phone = 'Enter a valid phone number or leave blank.';
  }

  if (!values.password) {
    errors.password = 'Create a password with at least 8 characters.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (USE_COGNITO) {
    const hasUpper = /[A-Z]/.test(values.password);
    const hasLower = /[a-z]/.test(values.password);
    const hasNumber = /\d/.test(values.password);

    if (!hasUpper || !hasLower || !hasNumber) {
      errors.password = 'Password must include uppercase, lowercase, and numbers.';
    }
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
    return 'Enter your email address.';
  }
  if (!isValidEmail(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateVerificationCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) {
    return 'Enter the verification code.';
  }
  if (!/^\d{6}$/.test(trimmed)) {
    return 'Code must be 6 digits.';
  }
  return null;
}
// Demo account for local storage mode
export const DEMO_MEMBER = {
  id: 'sakhi-member-01',
  fullName: 'Amara Sen',
  email: 'amara@sakhi.studio',
  phone: '+1 415 890 4321',
  password: 'PlatinumRose26',
  createdAt: '2026-09-14T09:00:00.000Z',
};

// Local storage functions (original implementation)
const USERS_KEY = 'sakhi_members_v1';
const SESSION_KEY = 'sakhi_active_session_v1';
const REMEMBERED_KEY = 'sakhi_remembered_identifier_v1';

type StoredMember = SakhiUser & { password: string };

function loadMembers(): StoredMember[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [DEMO_MEMBER as any];
    const parsed = JSON.parse(raw) as StoredMember[];
    const hasDemo = parsed.some((m) => m.email.toLowerCase() === DEMO_MEMBER.email.toLowerCase());
    return hasDemo ? parsed : [DEMO_MEMBER as any, ...parsed];
  } catch {
    return [DEMO_MEMBER as any];
  }
}

function saveMembers(members: StoredMember[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(members));
}

function localAuthenticateMember(
  values: LoginFormValues
): { ok: true; user: SakhiUser } | { ok: false; error: string } {
  const members = loadMembers();
  const identifier = values.identifier.trim();
  const normalizedInputPhone = normalizePhone(identifier);

  const matched = members.find((member) => {
    if (identifier.includes('@')) {
      return member.email.toLowerCase() === identifier.toLowerCase();
    }
    return member.phone ? normalizePhone(member.phone) === normalizedInputPhone : false;
  });

  if (!matched || matched.password !== values.password) {
    return { ok: false, error: 'Credentials did not match.' };
  }

  const { password, ...publicUser } = matched;
  localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));

  if (values.rememberMe) {
    localStorage.setItem(REMEMBERED_KEY, identifier);
  } else {
    localStorage.removeItem(REMEMBERED_KEY);
  }

  return { ok: true, user: publicUser };
}

function localRegisterMember(
  values: SignupFormValues
): { ok: true; user: SakhiUser } | { ok: false; error: string } {
  const members = loadMembers();
  const emailLower = values.email.trim().toLowerCase();

  const emailTaken = members.some((m) => m.email.toLowerCase() === emailLower);
  if (emailTaken) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const newMember: StoredMember = {
    id: `sakhi-${Date.now()}`,
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() || undefined,
    password: values.password,
    createdAt: new Date().toISOString(),
  } as any;

  saveMembers([newMember, ...members]);
  const { password, ...publicUser } = newMember;
  localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
  localStorage.setItem(REMEMBERED_KEY, newMember.email);

  return { ok: true, user: publicUser };
}

function localGetSession(): SakhiUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SakhiUser;
  } catch {
    return null;
  }
}

function localSignOut(): void {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(REMEMBERED_KEY);
}

function localGetRemembered(): string {
  return localStorage.getItem(REMEMBERED_KEY) || '';
}

// Main exported functions - hybrid implementation
export async function authenticateMember(
  values: LoginFormValues
): Promise<{ ok: true; user: SakhiUser } | { ok: false; error: string }> {
  if (USE_COGNITO) {
    const result = await cognitoSignIn({
      email: values.identifier,
      password: values.password,
      rememberMe: values.rememberMe,
    });
    return result.success
      ? { ok: true, user: result.user }
      : { ok: false, error: result.error };
  } else {
    return localAuthenticateMember(values);
  }
}

export async function registerMember(
  values: SignupFormValues
): Promise<
  | { ok: true; user?: SakhiUser; userId?: string; needsVerification?: boolean }
  | { ok: false; error: string }
> {
  if (USE_COGNITO) {
    const result = await cognitoSignUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
    });
    return result.success
      ? { ok: true, userId: result.userId, needsVerification: true }
      : { ok: false, error: result.error };
  } else {
    return localRegisterMember(values);
  }
}

export async function confirmSignUp(
  email: string,
  code: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (USE_COGNITO) {
    const result = await cognitoConfirmSignUp({ email, code });
    return result.success ? { ok: true } : { ok: false, error: result.error };
  }
  return { ok: true };
}

export async function resendVerificationCode(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (USE_COGNITO) {
    const result = await cognitoResendCode(email);
    return result.success ? { ok: true } : { ok: false, error: result.error };
  }
  return { ok: true };
}

export async function getActiveSession(): Promise<SakhiUser | null> {
  if (USE_COGNITO) {
    return cognitoGetCurrentUser();
  } else {
    return localGetSession();
  }
}

export async function signOut(): Promise<void> {
  if (USE_COGNITO) {
    await cognitoSignOut();
  } else {
    localSignOut();
  }
}

export async function tryRestoreSession(): Promise<SakhiUser | null> {
  return getActiveSession();
}

export function getRememberedIdentifier(): string {
  if (USE_COGNITO) {
    return getRememberedEmail();
  } else {
    return localGetRemembered();
  }
}
