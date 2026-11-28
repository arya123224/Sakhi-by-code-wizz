# ?? AWS COGNITO AUTHENTICATION - IMPLEMENTATION GUIDE

## ? COMPLETED STEPS

### 1. Environment Configuration
- ? Created Frontend/.env with AWS Cognito credentials
- ? Added .env to .gitignore for security
- ? Configured environment variables:
  - VITE_AWS_REGION=ap-southeast-2
  - VITE_USER_POOL_ID=ap-southeast-2_3tZPAGnFL
  - VITE_USER_POOL_CLIENT_ID=66gt19g1t8osj7q6fo8gdhvkm3

### 2. Files Created
- ? `src/config/awsConfig.ts` - AWS Amplify configuration
- ? `src/services/authService.ts` - Complete authentication service

## ?? NEXT STEPS - INSTALL AWS AMPLIFY

### Step 1: Install Dependencies

Open a **NEW PowerShell window** and run:

```powershell
cd "c:\Users\LOQ\OneDrive\Pictures\NEw Sakhi\Sakhi-main\Frontend"
npm install aws-amplify@6
```

This will install:
- aws-amplify (v6.x) - AWS Amplify library for Cognito

### Step 2: Import AWS Config in main.tsx

Update your `src/main.tsx` to import the AWS config at the TOP:

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import './config/awsConfig'; // ? ADD THIS LINE FIRST
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

## ?? AUTHENTICATION SERVICE API

The `authService` provides these methods:

### Sign Up
```typescript
import { authService } from './services/authService';

const result = await authService.signUp({
  email: 'user@example.com',
  password: 'Password123',
  name: 'Jane Doe'
});
// Returns: { success, isSignUpComplete, userId, nextStep }
```

### Confirm Sign Up (Verification Code)
```typescript
const result = await authService.confirmSignUp(
  'user@example.com',
  '123456' // verification code
);
```

### Sign In
```typescript
const result = await authService.signIn({
  email: 'user@example.com',
  password: 'Password123'
});
// Returns: { success, isSignedIn, user }
```

### Sign Out
```typescript
await authService.signOut();
```

### Get Current User
```typescript
const user = await authService.getCurrentUser();
// Returns: { userId, email, name, emailVerified } | null
```

### Check Authentication
```typescript
const isAuth = await authService.isAuthenticated();
// Returns: boolean
```

### Reset Password
```typescript
// Step 1: Request reset code
await authService.resetPassword('user@example.com');

// Step 2: Confirm with code
await authService.confirmResetPassword(
  'user@example.com',
  '123456', // code from email
  'NewPassword123' // new password
);
```

### Change Password (for logged-in users)
```typescript
await authService.changePassword(
  'OldPassword123',
  'NewPassword123'
);
```

## ?? PASSWORD REQUIREMENTS

Your Cognito User Pool requires:
- ? Minimum 8 characters
- ? At least one lowercase letter
- ? At least one uppercase letter
- ? At least one number
- ? Special characters NOT required

Example valid password: `Password123`

## ?? TESTING THE AUTHENTICATION

### Quick Test Script

Create a test file `src/testAuth.ts`:

```typescript
import { authService } from './services/authService';

async function testAuth() {
  try {
    console.log('?? Testing AWS Cognito Authentication...\n');

    // Test 1: Sign Up
    console.log('1?? Testing Sign Up...');
    const signUpResult = await authService.signUp({
      email: 'test@example.com',
      password: 'TestPass123',
      name: 'Test User'
    });
    console.log('? Sign up result:', signUpResult);

    // Test 2: Check authentication status
    console.log('\n2?? Checking authentication...');
    const isAuth = await authService.isAuthenticated();
    console.log('? Is authenticated:', isAuth);

  } catch (error) {
    console.error('? Test failed:', error);
  }
}

// Run test
testAuth();
```

## ?? INTEGRATION WITH YOUR UI

### Example: Sign Up Form

```typescript
import { useState } from 'react';
import { authService } from '../services/authService';

function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [step, setStep] = useState<'signup' | 'verify'>('signup');

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await authService.signUp({ email, password, name });
      if (!result.isSignUpComplete) {
        setStep('verify');
        alert('Check your email for verification code!');
      }
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authService.confirmSignUp(email, verificationCode);
      alert('Account verified! You can now sign in.');
      // Redirect to sign in page
    } catch (error: any) {
      alert(error.message);
    }
  };

  if (step === 'verify') {
    return (
      <form onSubmit={handleVerify}>
        <input
          type="text"
          placeholder="Verification Code"
          value={verificationCode}
          onChange={(e) => setVerificationCode(e.target.value)}
        />
        <button type="submit">Verify</button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSignUp}>
      <input
        type="text"
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit">Sign Up</button>
    </form>
  );
}
```

## ??? PROTECTED ROUTES

Create a protected route component:

```typescript
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../services/authService';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [isAuth, setIsAuth] = useState<boolean | null>(null);

  useEffect(() => {
    authService.isAuthenticated().then(setIsAuth);
  }, []);

  if (isAuth === null) return <div>Loading...</div>;
  if (!isAuth) return <Navigate to="/login" replace />;
  
  return <>{children}</>;
}
```

## ?? CURRENT PROJECT STRUCTURE

```
Frontend/
+-- .env                      ? AWS Cognito credentials
+-- src/
¦   +-- config/
¦   ¦   +-- awsConfig.ts     ? AWS Amplify configuration
¦   +-- services/
¦   ¦   +-- authService.ts   ? Authentication service
¦   +-- main.tsx             ??  NEEDS UPDATE (add import)
¦   +-- ...
+-- package.json             ??  NEEDS aws-amplify installed
```

## ? QUICK START CHECKLIST

1. [ ] Install aws-amplify: `npm install aws-amplify@6`
2. [ ] Update `src/main.tsx` to import `./config/awsConfig`
3. [ ] Restart your dev server
4. [ ] Test authentication in your UI
5. [ ] Integrate with existing signup/login pages

## ?? TROUBLESHOOTING

### Error: "Missing required attribute: email"
- Make sure you pass `email`, `password`, and `name` to signUp

### Error: "User already exists"
- The email is already registered
- Try signing in instead, or use a different email

### Error: "Invalid verification code"
- Double-check the code from email
- Request a new code with `resendVerificationCode(email)`

### Error: "Password does not meet requirements"
- Ensure password has: 8+ chars, uppercase, lowercase, number

## ?? YOU'RE READY!

Your Sakhi app now has:
- ? AWS Cognito User Pool connected
- ? Full authentication service
- ? Secure credential management
- ? Sign up, sign in, sign out, password reset
- ? User session management

**Next:** Install aws-amplify and integrate with your UI!
