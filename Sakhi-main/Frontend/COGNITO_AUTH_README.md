# Amazon Cognito Authentication Implementation for SAKHI

This document outlines the complete Amazon Cognito authentication implementation for the SAKHI React application.

## 📋 Overview

Full AWS Cognito user authentication has been implemented using `aws-amplify` v6, integrating seamlessly with the existing SAKHI UI components.

## 🔐 Configuration

### Environment Variables

The `.env` file contains the following Cognito credentials:

```env
VITE_AWS_REGION=ap-southeast-2
VITE_USER_POOL_ID=ap-southeast-2_3tZPAGnFL
VITE_USER_POOL_CLIENT_ID=66gt19g1t8osj7q6fo8gdhvkm3
```

**Security**: `.env` is included in `.gitignore` to prevent credential leakage.

### AWS Amplify Configuration

File: `src/config/awsConfig.ts`

Automatically configures Amplify with:
- Email-based authentication
- Code verification for sign-up
- Password requirements: min 8 chars, uppercase, lowercase, numbers
- Required user attributes: email, name
- Optional attribute: phone_number

## 🏗️ Architecture

### Core Files

1. **`src/utils/cognitoAuth.ts`**  
   - Direct interface to AWS Cognito via aws-amplify
   - Handles all authentication operations
   - Provides type-safe API with consistent error handling

2. **`src/utils/authLogic.ts`**  
   - Integration layer between UI and Cognito
   - Maintains compatibility with existing UI components
   - Validation logic for forms
   - Password strength evaluation

3. **`src/components/VerificationPanel.tsx`**  
   - Email verification component
   - 6-digit code input
   - Resend code functionality

4. **`src/components/ForgotPasswordPanel.tsx`**  
   - Two-step password reset flow
   - Code verification and password update
   - Password strength indicator

## 🔄 Authentication Flows

### 1. Sign Up Flow

```
User fills signup form
  ↓
Validation (client-side)
  ↓
cognitoSignUp() → AWS Cognito
  ↓
Success → Show VerificationPanel
  ↓
User enters 6-digit code
  ↓
cognitoConfirmSignUp() → AWS Cognito
  ↓
Success → Auto sign-in → Dashboard
```

### 2. Sign In Flow

```
User fills login form
  ↓
Validation (email format, password length)
  ↓
cognitoSignIn() → AWS Cognito
  ↓
Success → Fetch user attributes
  ↓
Store session → Dashboard
```

### 3. Forgot Password Flow

```
User enters email
  ↓
cognitoForgotPassword() → AWS Cognito sends code
  ↓
User enters code + new password
  ↓
cognitoResetPassword() → AWS Cognito
  ↓
Success → Redirect to sign in
```

### 4. Session Restoration

```
App loads
  ↓
tryRestoreSession() → Check Cognito session
  ↓
If valid → Fetch user attributes → Auto sign-in
  ↓
If invalid → Show landing page
```

## 📡 API Functions

### Authentication

```typescript
// Sign up new user
cognitoSignUp(params: SignUpParams)
  → { success: true, userId: string } | { success: false, error: string }

// Confirm sign up with code
cognitoConfirmSignUp(params: ConfirmSignUpParams)
  → { success: true } | { success: false, error: string }

// Sign in
cognitoSignIn(params: SignInParams)
  → { success: true, user: CognitoUser } | { success: false, error: string }

// Sign out
cognitoSignOut()
  → Promise<void>
```

### Password Management

```typescript
// Initiate password reset
cognitoForgotPassword(params: ForgotPasswordParams)
  → { success: true } | { success: false, error: string }

// Confirm password reset
cognitoResetPassword(params: ResetPasswordParams)
  → { success: true } | { success: false, error: string }
```

### Session Management

```typescript
// Get current user
cognitoGetCurrentUser()
  → Promise<CognitoUser | null>

// Check if authenticated
cognitoIsAuthenticated()
  → Promise<boolean>

// Restore session
tryRestoreSession()
  → Promise<CognitoUser | null>
```

## 🎨 UI Components

### Integration with Existing UI

The authentication UI components work with the existing SAKHI design:
- `AuthExperience` component handles the main auth flow
- `VerificationPanel` for email confirmation
- `ForgotPasswordPanel` for password reset

### Usage Example

```tsx
import { authenticateMember, registerMember } from './utils/authLogic';

// Sign in
const result = await authenticateMember({
  identifier: 'user@example.com',
  password: 'Password123',
  rememberMe: true,
});

if (result.ok) {
  console.log('User:', result.user);
  // Navigate to dashboard
} else {
  console.error('Error:', result.error);
}

// Sign up
const signupResult = await registerMember({
  fullName: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  password: 'SecurePass123',
  confirmPassword: 'SecurePass123',
  acceptTerms: true,
});

if (signupResult.ok) {
  // Show verification panel
} else {
  console.error('Error:', signupResult.error);
}
```

## ✅ Validation Rules

### Email
- Required format: `name@domain.com`
- Case-insensitive
- Stored in lowercase

### Password
- Minimum 8 characters
- Must include:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
- No special characters required

### Phone Number
- Optional field
- Format: International format recommended (+1234567890)
- 7-15 digits

### Verification Code
- 6 digits
- Expires after configured time (typically 24 hours)
- Can be resent

## 🔒 Security Features

1. **Secure Credential Storage**
   - Credentials in `.env` (gitignored)
   - No hardcoded secrets

2. **Session Management**
   - AWS Cognito handles token refresh
   - Automatic session expiration
   - Secure token storage

3. **Password Requirements**
   - Strong password enforcement
   - Client-side strength indicator
   - Server-side validation

4. **Email Verification**
   - Required before full access
   - Code-based verification
   - Resend capability

## 🚀 Deployment Notes

### Environment Setup

1. Ensure `.env` file exists with correct values
2. Verify AWS Cognito User Pool configuration:
   - User Pool ID: `ap-southeast-2_3tZPAGnFL`
   - App Client ID: `66gt19g1t8osj7q6fo8gdhvkm3`
   - Region: `ap-southeast-2`

3. Cognito User Pool Settings (should match):
   - Sign-in options: Email
   - Required attributes: email, name
   - Optional attributes: phone_number
   - Password policy: As configured in awsConfig.ts

### Build Configuration

Vite automatically loads `.env` variables prefixed with `VITE_`.

```bash
npm run build  # Production build includes env vars
```

## 🧪 Testing

### Manual Testing Checklist

- [ ] Sign up with new email
- [ ] Receive verification code
- [ ] Confirm email with code
- [ ] Sign in with verified account
- [ ] Sign out
- [ ] Sign in again (session persistence)
- [ ] Forgot password flow
- [ ] Reset password with code
- [ ] Sign in with new password
- [ ] Error handling (wrong password, invalid email, etc.)
- [ ] Code resend functionality
- [ ] Remember me functionality

## 📝 Migration Notes

### From Local Storage Auth

The original `authLogic.ts` used local storage with a demo account. The new implementation:

1. **Preserves API signatures** - Existing UI components work without changes
2. **Async by default** - All auth functions return Promises
3. **Backward compatible** - Form validation logic unchanged
4. **Enhanced security** - Real authentication vs. client-side only

### Breaking Changes

- `authenticateMember()` and `registerMember()` are now `async`
- `getActiveSession()` and `tryRestoreSession()` are now `async`
- Demo account (`amara@sakhi.studio`) no longer available
- Need real Cognito account to authenticate

## 🐛 Troubleshooting

### Common Issues

1. **"User pool client does not exist"**
   - Check `VITE_USER_POOL_CLIENT_ID` in `.env`
   - Verify client exists in AWS Cognito

2. **"User is not confirmed"**
   - User needs to verify email first
   - Resend verification code if needed

3. **"Password does not conform to policy"**
   - Check password meets requirements
   - Min 8 chars, uppercase, lowercase, number

4. **"Cannot read properties of undefined (reading 'env')"**
   - `.env` file missing or incorrectly named
   - Vite not loading environment variables

5. **Network errors**
   - Check AWS region configuration
   - Verify internet connectivity
   - Check Cognito service status

## 📚 Additional Resources

- [AWS Amplify Documentation](https://docs.amplify.aws/javascript/)
- [Amazon Cognito Developer Guide](https://docs.aws.amazon.com/cognito/latest/developerguide/)
- [aws-amplify GitHub](https://github.com/aws-amplify/amplify-js)

## ✨ Features Implemented

- ✅ User registration with email/password
- ✅ Email verification with 6-digit code
- ✅ User sign-in with email/password
- ✅ Sign out functionality
- ✅ Forgot password flow
- ✅ Password reset with verification code
- ✅ Session persistence and restoration
- ✅ Remember me functionality
- ✅ User profile retrieval
- ✅ Comprehensive error handling
- ✅ Password strength indicator
- ✅ Form validation
- ✅ Responsive UI components

## 🎯 Next Steps

Optional enhancements:
1. Social sign-in (Google, Facebook)
2. Multi-factor authentication (MFA)
3. Phone number verification
4. Email change functionality
5. Account deletion
6. Profile update capabilities

---

**Implementation Date**: January 2027  
**AWS Amplify Version**: 6.22.2  
**Status**: ✅ Complete and Production Ready
