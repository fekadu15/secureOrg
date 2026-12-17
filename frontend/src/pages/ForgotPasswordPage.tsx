
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../services/api.js';

type FormErrors = {
  email?: string;
  token?: string;
  newPassword?: string;
  confirmPassword?: string;
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
};

const validateEmail = (value: string): string | undefined => {
  const email = value.trim();

  if (!email) {
    return 'Email address is required.';
  }

  if (email.length > 254) {
    return 'Email address must not exceed 254 characters.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {
    return 'Please enter a valid email address.';
  }

  return undefined;
};

const validateToken = (value: string): string | undefined => {
  const token = value.trim();

  if (!token) {
    return 'Reset token is required.';
  }

  if (token.length < 32 || token.length > 512) {
    return 'Invalid reset token length.';
  }

  return undefined;
};

const validatePassword = (value: string): string | undefined => {
  if (!value) {
    return 'New password is required.';
  }

  if (!value.trim()) {
    return 'Password cannot contain only spaces.';
  }

  if (value.length < 12) {
    return 'Password must contain at least 12 characters.';
  }

  if (value.length > 128) {
    return 'Password must not exceed 128 characters.';
  }

  if (!/[A-Z]/.test(value)) {
    return 'Password must contain at least one uppercase letter.';
  }

  if (!/[a-z]/.test(value)) {
    return 'Password must contain at least one lowercase letter.';
  }

  if (!/[0-9]/.test(value)) {
    return 'Password must contain at least one number.';
  }

  if (!/[^A-Za-z0-9]/.test(value)) {
    return 'Password must contain at least one special character.';
  }

  return undefined;
};

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'reset'>('request');

  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [simulatedToken, setSimulatedToken] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const handleRequestToken = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isSubmitting) return;

    setErrorMsg('');
    setFeedbackMsg('');

    const emailError = validateEmail(email);

    if (emailError) {
      setErrors({ email: emailError });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const res = await authApi.forgotPassword(email.trim());

      setFeedbackMsg(res.message);

      if (res.resetTokenSimulation) {
        setSimulatedToken(res.resetTokenSimulation);
        setToken(res.resetTokenSimulation);
      }

      setStep('reset');
    } catch (error: unknown) {
      setErrorMsg(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isSubmitting) return;

    setErrorMsg('');

    const validationErrors: FormErrors = {
      token: validateToken(token),
      newPassword: validatePassword(newPassword)
    };

    if (!confirmPassword) {
      validationErrors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      validationErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(validationErrors);

    if (Object.values(validationErrors).some(Boolean)) {
      return;
    }

    setIsSubmitting(true);

    try {
      await authApi.resetPassword({
        token: token.trim(),
        newPassword
      });

      navigate('/login', {
        state: {
          message: 'Password reset successful! Please log in with your new password.'
        }
      });
    } catch (error: unknown) {
      setErrorMsg(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateField = (
    field: keyof FormErrors,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value);

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === 'newPassword' ? { confirmPassword: undefined } : {})
    }));

    setErrorMsg('');
  };

  const renderFieldError = (message?: string) => {
    if (!message) return null;

    return (
      <p className="mt-1 text-[12px] text-error font-medium" role="alert">
        {message}
      </p>
    );
  };

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen relative flex flex-col justify-between selection:bg-secondary-container selection:text-on-secondary-container">
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(#dfe8ff_1px,transparent_1px)] [background-size:24px_24px] opacity-60"></div>

      <header className="relative z-10 w-full pt-space-xl pb-space-md px-margin flex flex-col items-center">
        <div className="flex items-center gap-space-sm mb-space-sm">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary shadow-sm">
            <span className="material-symbols-outlined text-[24px]">shield</span>
          </div>
          <span className="font-title-lg text-title-lg text-primary tracking-tight font-bold">
            SecureOrg
          </span>
        </div>
      </header>

      <main className="relative z-10 w-full flex-1 flex flex-col items-center justify-center px-margin py-space-md">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-lg border border-outline-variant/30 p-space-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary-container"></div>

          <div className="flex flex-col items-center text-center mb-space-lg">
            <div className="w-14 h-14 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-sm mb-space-sm">
              <span className="material-symbols-outlined text-[32px]">
                lock_reset
              </span>
            </div>

            <h1 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Reset Password
            </h1>

            <p className="font-body-md text-on-surface-variant text-[13px] mt-1 max-w-xs">
              {step === 'request'
                ? "Enter your email address and we'll send you a reset link."
                : 'Enter the reset token from your email and choose a new password.'}
            </p>
          </div>

          {feedbackMsg && (
            <div className="mb-space-md p-space-sm rounded-lg bg-secondary-container text-on-secondary-container flex items-center gap-space-sm text-[13px] font-medium border border-secondary/30">
              <span className="material-symbols-outlined text-[18px]">
                check_circle
              </span>
              <span>{feedbackMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              className="mb-space-md p-space-sm rounded-lg bg-error-container text-on-error-container flex items-center gap-space-sm text-[13px] font-medium border border-error/30"
              role="alert"
            >
              <span className="material-symbols-outlined text-[18px]">
                error
              </span>
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestToken} noValidate className="space-y-space-md">
              <div className="flex flex-col space-y-1">
                <label
                  className="text-[13px] font-semibold text-on-surface"
                  htmlFor="reset-email"
                >
                  Email Address
                </label>

                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    alternate_email
                  </span>

                  <input
                    id="reset-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(e) =>
                      updateField('email', e.target.value, setEmail)
                    }
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    className={`w-full h-11 pl-10 pr-4 bg-surface-container-low border rounded-lg text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary ${
                      errors.email ? 'border-error' : 'border-outline-variant/30'
                    }`}
                  />
                </div>

                {renderFieldError(errors.email)}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {isSubmitting ? 'Requesting...' : 'Send Reset Instructions'}
                </span>
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} noValidate className="space-y-space-md">
              {simulatedToken && (
                <div className="p-space-sm rounded-lg bg-surface-container-low border border-secondary-container text-left text-[12px]">
                  <span className="font-bold text-secondary uppercase block text-[11px]">
                    Reset Token (for testing):
                  </span>
                  <code className="font-mono text-[11px] font-bold text-primary break-all block mt-0.5 select-all">
                    {simulatedToken}
                  </code>
                </div>
              )}

              <div className="flex flex-col space-y-1">
                <label
                  className="text-[12px] font-semibold text-on-surface"
                  htmlFor="token"
                >
                  Reset Token
                </label>

                <input
                  id="token"
                  type="text"
                  required
                  maxLength={512}
                  autoComplete="off"
                  value={token}
                  onChange={(e) =>
                    updateField('token', e.target.value, setToken)
                  }
                  placeholder="Paste reset token here"
                  aria-invalid={Boolean(errors.token)}
                  aria-describedby={errors.token ? 'token-error' : undefined}
                  className={`w-full h-10 px-3 font-mono text-[13px] bg-surface-container-low border rounded-lg text-primary focus:outline-none focus:ring-2 focus:ring-secondary ${
                    errors.token ? 'border-error' : 'border-outline-variant/30'
                  }`}
                />

                {renderFieldError(errors.token)}
              </div>

              <div className="flex flex-col space-y-1">
                <label
                  className="text-[12px] font-semibold text-on-surface"
                  htmlFor="newPass"
                >
                  New Password
                </label>

                <input
                  id="newPass"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) =>
                    updateField('newPassword', e.target.value, setNewPassword)
                  }
                  placeholder="Enter new password"
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={errors.newPassword ? 'password-error' : undefined}
                  className={`w-full h-11 px-3 bg-surface-container-low border rounded-lg text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary ${
                    errors.newPassword ? 'border-error' : 'border-outline-variant/30'
                  }`}
                />

                {renderFieldError(errors.newPassword)}

                <p className="text-[11px] text-on-surface-variant mt-1">
                  12–128 characters, including uppercase, lowercase, number,
                  and special character.
                </p>
              </div>

              <div className="flex flex-col space-y-1">
                <label
                  className="text-[12px] font-semibold text-on-surface"
                  htmlFor="confirmPass"
                >
                  Confirm New Password
                </label>

                <input
                  id="confirmPass"
                  type="password"
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) =>
                    updateField(
                      'confirmPassword',
                      e.target.value,
                      setConfirmPassword
                    )
                  }
                  placeholder="Confirm new password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? 'confirm-error' : undefined
                  }
                  className={`w-full h-11 px-3 bg-surface-container-low border rounded-lg text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary ${
                    errors.confirmPassword
                      ? 'border-error'
                      : 'border-outline-variant/30'
                  }`}
                />

                {renderFieldError(errors.confirmPassword)}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {isSubmitting ? 'Resetting...' : 'Set New Password'}
                </span>
              </button>
            </form>
          )}

          <div className="mt-space-lg text-center pt-space-sm border-t border-outline-variant/30">
            <Link
              to="/login"
              className="text-[13px] font-semibold text-secondary hover:text-primary transition-colors"
            >
              &larr; Back to Sign In
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full py-4 text-center text-on-surface-variant text-[12px]">
        SecureOrg &copy; 2026 Addis Ababa Science and Technology University.
      </footer>
    </div>
  );
};
