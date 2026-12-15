
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { api, ApiError, authApi } from '../services/api.js';

interface VerificationLocationState {
  email?: string;
}

export const EmailVerificationPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const locationState = location.state as VerificationLocationState | null;

  const [email, setEmail] = useState(locationState?.email || '');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCountdown((current) => current - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setMessage('');

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedCode = code.trim();

    if (!normalizedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!/^\d{6}$/.test(normalizedCode)) {
      setError('Please enter the six-digit verification code.');
      return;
    }

    try {
      setLoading(true);

      await authApi.verifyEmail({
        email: normalizedEmail,
        token: normalizedCode
      });

      await refreshUser();

      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Email verification failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Please enter your email address.');
      return;
    }

    try {
      setError('');
      setMessage('');
      setResending(true);

      const response = await api.post<{ message: string }>(
        '/auth/resend-verification',
        { email: normalizedEmail }
      );

      setMessage(
        response.message ||
        'If your account is awaiting verification, a new code has been sent.'
      );

      setCode('');
      setResendCountdown(60);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to resend the verification code. Please try again.');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen relative flex flex-col justify-between selection:bg-secondary-container selection:text-on-secondary-container">
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(#dfe8ff_1px,transparent_1px)] [background-size:24px_24px] opacity-60"></div>

      <main className="relative z-10 w-full flex-1 flex flex-col items-center justify-center px-margin py-space-md">
        <div className="flex flex-col w-full items-center justify-center max-w-xl mx-auto">

          <div className="w-full mb-space-md flex items-center justify-between px-space-md py-space-xs rounded-lg bg-surface-container-low text-on-surface-variant shadow-sm border border-outline-variant/30">
          </div>

          <div className="w-full bg-surface-container-lowest rounded-xl shadow-md border border-outline-variant/30 p-space-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary-container"></div>

            <div className="flex flex-col items-center text-center mb-space-md">
              <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center shadow-md mb-space-sm text-on-primary">
                <span
                  className="material-symbols-outlined text-[30px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  mark_email_read
                </span>
              </div>

              <h1 className="font-headline-sm text-headline-sm text-on-surface font-bold tracking-tight">
                Verify Your Email
              </h1>

              <p className="mt-2 text-[13px] leading-6 text-on-surface-variant max-w-sm">
                We've sent a six-digit verification code to your email address.
                Enter the code below to activate your SecureOrg account.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-space-md p-space-sm rounded-lg bg-error-container text-on-error-container flex items-center gap-space-sm text-[13px] font-medium border border-error/30"
              >
                <span className="material-symbols-outlined text-[18px]">
                  error
                </span>
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div
                role="status"
                className="mb-space-md p-space-sm rounded-lg bg-surface-container-low text-on-surface flex items-center gap-space-sm text-[13px] font-medium border border-outline-variant/30"
              >
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  check_circle
                </span>
                <span>{message}</span>
              </div>
            )}

            <form onSubmit={handleVerify} noValidate className="space-y-space-md">
              <div className="flex flex-col space-y-1">
                <label
                  htmlFor="verification-email"
                  className="font-label-lg text-[13px] font-semibold text-on-surface"
                >
                  Email Address
                </label>

                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    alternate_email
                  </span>

                  <input
                    id="verification-email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="example@secureorg.test"
                    autoComplete="email"
                    className="w-full h-11 pl-10 pr-4 bg-surface-container-low border border-outline-variant/30 rounded-lg text-[14px] text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col space-y-1">
                <label
                  htmlFor="verification-code"
                  className="font-label-lg text-[13px] font-semibold text-on-surface"
                >
                  Email Verification Code
                </label>

                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    pin
                  </span>

                  <input
                    id="verification-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-full h-12 pl-10 pr-4 bg-surface-container-low border border-outline-variant/30 rounded-lg text-[20px] font-bold tracking-[0.5em] text-on-surface text-center focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary transition-all"
                  />
                </div>

                <p className="text-[11px] text-on-surface-variant mt-1">
                  Enter the six-digit code sent to your email. The code expires after 15 minutes.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6 || !email.trim()}
                className="w-full h-12 bg-primary-container hover:bg-primary text-on-primary rounded-lg font-label-lg text-[14px] font-bold flex items-center justify-center gap-2 shadow-sm transition-all duration-150 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">
                  verified_user
                </span>

                <span>
                  {loading ? 'Verifying...' : 'Verify Email'}
                </span>

                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </form>

            <div className="mt-space-lg border-t border-outline-variant/30 pt-space-md text-center">
              <p className="text-[13px] text-on-surface-variant">
                Didn't receive your verification code?
              </p>

              <button
                type="button"
                onClick={handleResend}
                disabled={resending || resendCountdown > 0 || !email.trim()}
                className="mt-2 text-[13px] font-bold text-secondary hover:text-primary transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resending
                  ? 'Sending...'
                  : resendCountdown > 0
                    ? `Resend code in ${resendCountdown}s`
                    : 'Resend Verification Code'}
              </button>
            </div>

            <div className="mt-space-md text-center">
              <Link
                to="/login"
                className="text-[13px] font-bold text-secondary hover:text-primary transition-colors"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full py-4 text-center text-on-surface-variant text-[12px]">
        SecureOrg &copy; 2026 Addis Ababa Science and Technology University. Computer System Security Project.
      </footer>
    </div>
  );
};

