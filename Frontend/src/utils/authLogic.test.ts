import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_MEMBER,
  authenticateMember,
  clearActiveSession,
  evaluatePasswordStrength,
  getActiveSession,
  getRememberedIdentifier,
  isCognitoFallbackError,
  registerMember,
  saveReflection,
  loadReflections,
  validateForgotIdentifier,
  validateLoginForm,
  validateSignupForm,
  validateVerificationCode,
  validateForgotPassword,
  validateResetPasswordForm,
  type StorageAdapter,
} from './authLogic';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

test('validateLoginForm catches empty and malformed identifiers', () => {
  const emptyErrors = validateLoginForm({
    identifier: '',
    password: '',
    rememberMe: false,
  });
  assert.ok(emptyErrors.identifier);
  assert.ok(emptyErrors.password);

  const badEmail = validateLoginForm({
    identifier: 'not-an-email@',
    password: 'Password1',
    rememberMe: false,
  });
  assert.ok(badEmail.identifier);
  assert.equal(badEmail.password, undefined);

  const validPhone = validateLoginForm({
    identifier: '+1 (415) 890-4321',
    password: 'Password1',
    rememberMe: true,
  });
  assert.deepEqual(validPhone, {});
});

test('validateSignupForm enforces name, email, optional phone, matching passwords, and terms', () => {
  const invalid = validateSignupForm({
    fullName: 'A',
    email: 'bad',
    phone: '123',
    password: 'short',
    confirmPassword: 'different',
    acceptTerms: false,
  });

  assert.ok(invalid.fullName);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.password);
  assert.ok(invalid.confirmPassword);
  assert.ok(invalid.acceptTerms);

  const valid = validateSignupForm({
    fullName: 'Meera Kapoor',
    email: 'meera@sakhi.studio',
    phone: '',
    password: 'PlatinumUser9',
    confirmPassword: 'PlatinumUser9',
    acceptTerms: true,
  });
  assert.deepEqual(valid, {});
});

test('evaluatePasswordStrength scores fragile, balanced, and strong passwords', () => {
  assert.equal(evaluatePasswordStrength('abc').score, 1);
  assert.equal(evaluatePasswordStrength('platinum1').score, 2);
  assert.equal(evaluatePasswordStrength('PlatinumRose26!').score, 3);
});

test('authenticateMember and registerMember persist sessions and remembered identifiers', () => {
  const storage = createMemoryStorage();

  const demoAuth = authenticateMember(
    {
      identifier: DEMO_MEMBER.email,
      password: DEMO_MEMBER.password,
      rememberMe: true,
    },
    storage
  );
  assert.equal(demoAuth.ok, true);
  assert.equal(getRememberedIdentifier(storage), DEMO_MEMBER.email);
  assert.equal(getActiveSession(storage)?.email, DEMO_MEMBER.email);

  clearActiveSession(storage);
  assert.equal(getActiveSession(storage), null);

  const reg = registerMember(
    {
      fullName: 'Nadia Lin',
      email: 'nadia@sakhi.studio',
      phone: '+44 20 7946 0921',
      password: 'VelvetSilver9',
      confirmPassword: 'VelvetSilver9',
      acceptTerms: true,
    },
    storage
  );
  assert.equal(reg.ok, true);
  assert.equal(getActiveSession(storage)?.fullName, 'Nadia Lin');

  clearActiveSession(storage);
  const phoneLogin = authenticateMember(
    {
      identifier: '442079460921',
      password: 'VelvetSilver9',
      rememberMe: false,
    },
    storage
  );
  assert.equal(phoneLogin.ok, true);
  assert.equal(getRememberedIdentifier(storage), '');
});

test('validateForgotIdentifier and saveReflection work deterministically', () => {
  const storage = createMemoryStorage();
  assert.ok(validateForgotIdentifier(''));
  assert.equal(validateForgotIdentifier('amara@sakhi.studio'), null);

  const updated = saveReflection(
    {
      prompt: 'How will you make tomorrow meaningful?',
      entry: 'Morning stillness and focused studio time.',
      mood: 'Focused',
    },
    storage
  );
  assert.equal(updated.length, 2);
  assert.equal(loadReflections(storage)[0].mood, 'Focused');
});

test('validateVerificationCode, validateForgotPassword, and validateResetPasswordForm validate inputs correctly', () => {
  assert.ok(validateVerificationCode(''));
  assert.ok(validateVerificationCode('12345'));
  assert.ok(validateVerificationCode('1234567'));
  assert.ok(validateVerificationCode('abcdef'));
  assert.equal(validateVerificationCode('123456'), null);

  assert.ok(validateForgotPassword(''));
  assert.ok(validateForgotPassword('invalid-email'));
  assert.equal(validateForgotPassword('user@example.com'), null);

  const resetErrors = validateResetPasswordForm({
    email: '',
    code: '123',
    newPassword: 'short',
    confirmNewPassword: 'different',
  });
  assert.ok(resetErrors.email);
  assert.ok(resetErrors.code);
  assert.ok(resetErrors.newPassword);
  assert.ok(resetErrors.confirmNewPassword);

  const validReset = validateResetPasswordForm({
    email: 'user@example.com',
    code: '654321',
    newPassword: 'SecurePassword123!',
    confirmNewPassword: 'SecurePassword123!',
  });
  assert.deepEqual(validReset, {});
});

test('isCognitoFallbackError flags Unknown error and UserPool misconfigurations while keeping credential errors', () => {
  assert.equal(isCognitoFallbackError('Unknown error'), true);
  assert.equal(isCognitoFallbackError('Cognito service unavailable (Unknown error)'), true);
  assert.equal(isCognitoFallbackError('Auth UserPool not configured.'), true);
  assert.equal(isCognitoFallbackError('Failed to fetch'), true);
  assert.equal(isCognitoFallbackError('An account with this email already exists. Please sign in.'), false);
  assert.equal(isCognitoFallbackError('Incorrect email or password. Please try again.'), false);
});
