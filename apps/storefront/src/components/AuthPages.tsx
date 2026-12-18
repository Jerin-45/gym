'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  UserPlus,
} from 'lucide-react';
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from '@ofs/firebase';
import { Badge, Button, Eyebrow, FormField, Heading, Input } from '@ofs/ui';
import { useStorefront } from './StorefrontProvider';

function mapFirebaseError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code.includes('user-not-found') || code.includes('invalid-credential')) {
    return 'Incorrect email or password. Check your credentials or reset your password.';
  }
  if (code.includes('email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code.includes('weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (code.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  return err instanceof Error ? err.message : 'Authentication failed.';
}

/* ---------------- Password Field with Visibility Toggle ---------------- */
const PasswordInput: React.FC<{
  id: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  hasError?: boolean;
}> = ({ id, value, onChange, placeholder = '••••••••', hasError }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        hasError={hasError}
        className="pr-11"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-0 top-0 bottom-0 w-11 flex items-center justify-center text-[#525252] hover:text-[#101010] cursor-pointer"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
};

/* ---------------- Demo Mode Notice Banner ---------------- */
const AuthModeBanner: React.FC<{ firebaseEnabled: boolean }> = ({
  firebaseEnabled,
}) =>
  firebaseEnabled ? (
    <div className="p-3 bg-[#F5F5F5] border border-[#E5E5E5] text-xs flex items-center justify-between gap-2">
      <span className="font-semibold text-[#101010]">
        Secured by Firebase Authentication
      </span>
      <Badge variant="black">LIVE AUTH</Badge>
    </div>
  ) : (
    <div className="p-3.5 bg-[#FFB703]/20 border border-[#FFB703] text-xs space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="font-extrabold uppercase tracking-wider text-[#101010]">
          Local Demo Authentication Active
        </span>
        <Badge variant="gold">DEMO AUTH</Badge>
      </div>
      <p className="text-[#525252]">
        Firebase credentials are not configured. Demo account:{' '}
        <strong className="text-[#101010]">customer@olympiafitness.in</strong>{' '}
        / <strong className="text-[#101010]">OFS-DEMO-1234</strong>
      </p>
    </div>
  );

/* ---------------- Login View ---------------- */
export const LoginPageView: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/account';
  const { refreshSession, showToast } = useStorefront();
  const firebaseEnabled = isFirebaseClientConfigured();

  const [email, setEmail] = useState(
    firebaseEnabled ? '' : 'customer@olympiafitness.in'
  );
  const [password, setPassword] = useState(
    firebaseEnabled ? '' : 'OFS-DEMO-1234'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!email.trim() || !email.includes('@')) {
      next.email = 'Enter a valid email address.';
    }
    if (!password || password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setLoading(true);
    try {
      if (firebaseEnabled) {
        const auth = await getFirebaseClientAuth();
        if (!auth) throw new Error('Firebase Auth unavailable.');
        const { signInWithEmailAndPassword } = await import('firebase/auth');
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        const idToken = await cred.user.getIdToken();
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'firebase', idToken }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error || 'Session creation failed.');
      } else {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'demo-login',
            email: email.trim(),
            password,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error || 'Invalid credentials.');
      }

      await refreshSession();
      showToast('Signed in to your OFS Athlete account.');
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setFormError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!firebaseEnabled) return;
    setFormError('');
    setLoading(true);
    try {
      const auth = await getFirebaseClientAuth();
      if (!auth) throw new Error('Firebase Auth unavailable.');
      const { GoogleAuthProvider, signInWithPopup } = await import(
        'firebase/auth'
      );
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'firebase',
          idToken,
          name: cred.user.displayName || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Google sign-in failed.');
      await refreshSession();
      showToast('Signed in with Google.');
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setFormError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] py-12 sm:py-16 px-4">
      <div className="max-w-md mx-auto bg-white border-2 border-[#101010] shadow-xl">
        <div className="bg-[#101010] text-white p-6 border-b border-neutral-800">
          <Eyebrow className="text-[#FFB703]">OFS Athlete Access</Eyebrow>
          <Heading as="h1" size="lg" className="text-white mt-1">
            Customer Sign In
          </Heading>
          <p className="text-xs text-neutral-300 mt-1">
            Access your saved addresses, order history, and checkout.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <AuthModeBanner firebaseEnabled={firebaseEnabled} />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField
              label="Email Address"
              htmlFor="login-email"
              required
              error={errors.email}
            >
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                hasError={Boolean(errors.email)}
                placeholder="you@example.com"
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="login-password"
              required
              error={errors.password}
            >
              <PasswordInput
                id="login-password"
                value={password}
                onChange={setPassword}
                hasError={Boolean(errors.password)}
              />
            </FormField>

            <div className="flex items-center justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-[#D90429] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 bg-[#D90429]/10 border border-[#D90429] text-xs font-semibold text-[#D90429]"
              >
                {formError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={loading}
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Signing In...' : 'Sign In'}</span>
            </Button>
          </form>

          {firebaseEnabled && (
            <>
              <div className="relative text-center">
                <span className="px-3 bg-white text-[11px] font-bold uppercase tracking-wider text-[#737373] relative z-10">
                  Or Continue With
                </span>
                <div className="absolute inset-x-0 top-1/2 h-px bg-[#E5E5E5]" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                fullWidth
                disabled={loading}
                onClick={() => void handleGoogleSignIn()}
              >
                <span>Continue with Google</span>
              </Button>
            </>
          )}

          <div className="pt-4 border-t border-[#E5E5E5] text-center text-xs text-[#525252]">
            New to Olympia Fitness Solution?{' '}
            <Link
              href={`/register${nextPath !== '/account' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
              className="font-bold text-[#101010] underline hover:text-[#D90429]"
            >
              Create an Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Registration View ---------------- */
export const RegisterPageView: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/account';
  const { refreshSession, showToast } = useStorefront();
  const firebaseEnabled = isFirebaseClientConfigured();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) {
      next.name = 'Full name is required.';
    }
    if (!email.trim() || !email.includes('@')) {
      next.email = 'Enter a valid email address.';
    }
    if (phone.trim() && !/^\d{10}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      next.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setLoading(true);
    try {
      if (firebaseEnabled) {
        const auth = await getFirebaseClientAuth();
        if (!auth) throw new Error('Firebase Auth unavailable.');
        const { createUserWithEmailAndPassword, updateProfile } = await import(
          'firebase/auth'
        );
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await updateProfile(cred.user, { displayName: name.trim() });
        const idToken = await cred.user.getIdToken();
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'firebase',
            idToken,
            name: name.trim(),
            phone: phone.trim(),
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error || 'Registration failed.');
      } else {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'demo-register',
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error || 'Registration failed.');
      }

      await refreshSession();
      showToast('Welcome to Olympia Fitness Solution!');
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setFormError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] py-12 sm:py-16 px-4">
      <div className="max-w-lg mx-auto bg-white border-2 border-[#101010] shadow-xl">
        <div className="bg-[#101010] text-white p-6 border-b border-neutral-800">
          <Eyebrow className="text-[#FFB703]">Join OFS Madurai</Eyebrow>
          <Heading as="h1" size="lg" className="text-white mt-1">
            Create Athlete Account
          </Heading>
          <p className="text-xs text-neutral-300 mt-1">
            Save shipping addresses, manage your wishlist, and track every order.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <AuthModeBanner firebaseEnabled={firebaseEnabled} />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Full Name"
                htmlFor="reg-name"
                required
                error={errors.name}
              >
                <Input
                  id="reg-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  hasError={Boolean(errors.name)}
                  placeholder="Athlete Name"
                />
              </FormField>
              <FormField
                label="Mobile Number"
                htmlFor="reg-phone"
                error={errors.phone}
              >
                <Input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  hasError={Boolean(errors.phone)}
                  placeholder="10-digit mobile"
                />
              </FormField>
            </div>

            <FormField
              label="Email Address"
              htmlFor="reg-email"
              required
              error={errors.email}
            >
              <Input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                hasError={Boolean(errors.email)}
                placeholder="you@example.com"
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Password"
                htmlFor="reg-pw"
                required
                error={errors.password}
              >
                <PasswordInput
                  id="reg-pw"
                  value={password}
                  onChange={setPassword}
                  hasError={Boolean(errors.password)}
                />
              </FormField>
              <FormField
                label="Confirm Password"
                htmlFor="reg-cpw"
                required
                error={errors.confirmPassword}
              >
                <PasswordInput
                  id="reg-cpw"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  hasError={Boolean(errors.confirmPassword)}
                />
              </FormField>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 bg-[#D90429]/10 border border-[#D90429] text-xs font-semibold text-[#D90429]"
              >
                {formError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={loading}
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
            </Button>
          </form>

          <div className="pt-4 border-t border-[#E5E5E5] text-center text-xs text-[#525252]">
            Already registered?{' '}
            <Link
              href={`/login${nextPath !== '/account' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
              className="font-bold text-[#101010] underline hover:text-[#D90429]"
            >
              Sign In Here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Forgot Password View ---------------- */
export const ForgotPasswordPageView: React.FC = () => {
  const firebaseEnabled = isFirebaseClientConfigured();
  const [email, setEmail] = useState('');
  const [demoNewPw, setDemoNewPw] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSentMessage('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      if (firebaseEnabled) {
        const auth = await getFirebaseClientAuth();
        if (!auth) throw new Error('Firebase Auth unavailable.');
        const { sendPasswordResetEmail } = await import('firebase/auth');
        await sendPasswordResetEmail(auth, email.trim());
        setSentMessage(
          `Password reset link sent to ${email.trim()}. Check your inbox.`
        );
      } else {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'demo-forgot-password',
            email: email.trim(),
            newPassword: demoNewPw.trim() || undefined,
          }),
        });
        const data = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) throw new Error(data.error || 'Reset failed.');
        setSentMessage(
          data.message || 'Demo password reset processed locally.'
        );
      }
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] py-12 sm:py-16 px-4">
      <div className="max-w-md mx-auto bg-white border-2 border-[#101010] shadow-xl">
        <div className="bg-[#101010] text-white p-6 border-b border-neutral-800">
          <Eyebrow className="text-[#FFB703]">Account Recovery</Eyebrow>
          <Heading as="h1" size="lg" className="text-white mt-1">
            Reset Password
          </Heading>
          <p className="text-xs text-neutral-300 mt-1">
            Recover access to your Olympia Fitness Solution account.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <AuthModeBanner firebaseEnabled={firebaseEnabled} />

          {sentMessage ? (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#D90429] mx-auto" />
              <p className="text-sm font-semibold text-[#101010]">
                {sentMessage}
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center h-10 px-5 bg-[#101010] text-white text-xs font-bold uppercase tracking-wider rounded-[2px]"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField label="Registered Email" htmlFor="fp-email" required>
                <Input
                  id="fp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </FormField>

              {!firebaseEnabled && (
                <FormField
                  label="New Demo Password (Optional)"
                  htmlFor="fp-demo-pw"
                  hint="In Local Demo Mode, enter a new 6+ char password to update it immediately."
                >
                  <PasswordInput
                    id="fp-demo-pw"
                    value={demoNewPw}
                    onChange={setDemoNewPw}
                  />
                </FormField>
              )}

              {error && (
                <p className="text-xs font-semibold text-[#D90429]" role="alert">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
              >
                {firebaseEnabled ? (
                  <Mail className="w-4 h-4" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>
                  {loading
                    ? 'Processing...'
                    : firebaseEnabled
                      ? 'Send Reset Link'
                      : 'Simulate Password Reset'}
                </span>
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-[#E5E5E5] text-center text-xs text-[#525252]">
            Remembered your password?{' '}
            <Link
              href="/login"
              className="font-bold text-[#101010] underline hover:text-[#D90429]"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
