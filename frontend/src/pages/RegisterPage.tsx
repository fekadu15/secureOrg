
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Turnstile } from '@marsidev/react-turnstile';
import { authApi } from '../services/api.js';

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullNameError, setFullNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [captchaError, setCaptchaError] = useState('');

  const hasMinLength = password.length >= 12;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const passwordsMatch =
    password === confirmPassword && confirmPassword.length > 0;

  const passedRuleCount = [
    hasMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol
  ].filter(Boolean).length;

  const passwordStrengthLabel =
    passedRuleCount <= 2
      ? 'Weak'
      : passedRuleCount <= 4
        ? 'Moderate'
        : 'Strong & Compliant';

  const strengthColor =
    passedRuleCount <= 2
      ? 'bg-error'
      : passedRuleCount <= 4
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  const resetTurnstile = (): void => {
    setTurnstileToken('');
    setTurnstileKey((previous) => previous + 1);
  };

  const handleRegister = async (
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    if (isSubmitting) return;

    setErrorMsg('');
    setFullNameError('');
    setEmailError('');
    setPhoneError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setCaptchaError('');

    let isValid = true;

    const trimmedFullName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const normalizedPhone = trimmedPhone.replace(/[\s()-]/g, '');

    if (!trimmedFullName) {
      setFullNameError('Full name is required.');
      isValid = false;
    } else if (trimmedFullName.length < 2) {
      setFullNameError('Full name must contain at least 2 characters.');
      isValid = false;
    } else if (trimmedFullName.length > 100) {
      setFullNameError('Full name cannot exceed 100 characters.');
      isValid = false;
    }

    if (!normalizedEmail) {
      setEmailError('Email address is required.');
      isValid = false;
    } else if (
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setEmailError('Enter a valid email address.');
      isValid = false;
    }

    if (
      normalizedPhone &&
      !/^\+?[1-9]\d{6,14}$/.test(normalizedPhone)
    ) {
      setPhoneError(
        'Enter a valid phone number, including the country code.'
      );
      isValid = false;
    }

    if (
      !hasMinLength ||
      !hasUpper ||
      !hasLower ||
      !hasNumber ||
      !hasSymbol
    ) {
      setPasswordError(
        'Password must contain at least 12 characters, uppercase and lowercase letters, a number, and a special symbol.'
      );
      isValid = false;
    }

    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password.');
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match.');
      isValid = false;
    }

    if (!turnstileToken) {
      setCaptchaError('Please complete the security verification.');
      isValid = false;
    }

    if (!isValid) return;

    setIsSubmitting(true);

    try {
      await authApi.register({
        fullName: trimmedFullName,
        email: normalizedEmail,
        phone: normalizedPhone || undefined,
        password,
        turnstileToken
      });

      navigate('/verify-email', {
        replace: true,
        state: { email: normalizedEmail }
      });
    } catch (error: unknown) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Registration failed. Please check your information.'
      );

      // Turnstile tokens are single-use. Require a fresh verification.
      resetTurnstile();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (hasError: boolean): string =>
    `w-full h-11 px-3 bg-surface-container-low border rounded-lg text-[14px] text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary transition-all ${
      hasError ? 'border-error' : 'border-outline-variant/30'
    }`;

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen relative flex flex-col justify-between selection:bg-secondary-container selection:text-on-secondary-container">
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(#dfe8ff_1px,transparent_1px)] [background-size:24px_24px] opacity-60" />

      <main className="relative z-10 w-full flex-1 flex flex-col items-center justify-center px-margin py-space-md">
        <div className="flex flex-col w-full items-center justify-center max-w-xl mx-auto">
          <div className="w-full bg-surface-container-lowest rounded-xl shadow-md border border-outline-variant/30 p-space-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary-container" />

            <div className="flex flex-col items-center text-center mb-space-md">
              <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center shadow-md mb-space-sm text-on-primary">
                <span
                  className="material-symbols-outlined text-[30px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  person_add
                </span>
              </div>

              <h1 className="font-headline-sm text-headline-sm text-on-surface font-bold tracking-tight">
                Create an Account
              </h1>

              <p className="text-[12px] text-on-surface-variant mt-1">
                Register your organizational account securely.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-space-md p-space-sm rounded-lg bg-error-container text-on-error-container flex items-center gap-space-sm text-[13px] font-medium border border-error/30"
              >
                <span className="material-symbols-outlined text-[18px]">
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleRegister}
              noValidate
              className="space-y-space-md"
            >
              <div className="flex flex-col space-y-1">
                <label
                  className="font-label-lg text-[13px] font-semibold"
                  htmlFor="fullName"
                >
                  Full Name
                </label>

                <input
                  id="fullName"
                  type="text"
                  required
                  maxLength={100}
                  value={fullName}
                  aria-invalid={Boolean(fullNameError)}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    setFullNameError('');
                  }}
                  placeholder="Your full name"
                  className={inputClass(Boolean(fullNameError))}
                />

                {fullNameError && (
                  <span className="text-error text-[12px]" role="alert">
                    {fullNameError}
                  </span>
                )}
              </div>

              <div className="flex flex-col space-y-1">
                <label
                  className="font-label-lg text-[13px] font-semibold"
                  htmlFor="reg-email"
                >
                  Organizational Email Address
                </label>

                <input
                  id="reg-email"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  aria-invalid={Boolean(emailError)}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError('');
                  }}
                  placeholder="example@secureorg.test"
                  className={inputClass(Boolean(emailError))}
                />

                {emailError && (
                  <span className="text-error text-[12px]" role="alert">
                    {emailError}
                  </span>
                )}
              </div>

              <div className="flex flex-col space-y-1">
                <label
                  className="font-label-lg text-[13px] font-semibold"
                  htmlFor="phone"
                >
                  Mobile Number (Optional)
                </label>

                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  aria-invalid={Boolean(phoneError)}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setPhoneError('');
                  }}
                  placeholder="+251 9********"
                  className={inputClass(Boolean(phoneError))}
                />

                {phoneError && (
                  <span className="text-error text-[12px]" role="alert">
                    {phoneError}
                  </span>
                )}
              </div>

              <div className="flex flex-col space-y-1">
                <div className="flex justify-between items-center">
                  <label
                    className="font-label-lg text-[13px] font-semibold"
                    htmlFor="reg-password"
                  >
                    Password
                  </label>

                  <span className="text-[11px] font-bold text-on-surface-variant">
                    Strength:{' '}
                    <span className="text-secondary">
                      {passwordStrengthLabel}
                    </span>
                  </span>
                </div>

                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    password
                  </span>

                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    aria-invalid={Boolean(passwordError)}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setPasswordError('');
                    }}
                    placeholder="Minimum 12 characters"
                    className={`w-full h-11 pl-10 pr-11 bg-surface-container-low border rounded-lg text-[14px] text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary transition-all ${
                      passwordError
                        ? 'border-error'
                        : 'border-outline-variant/30'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    className="absolute right-3 text-outline hover:text-on-surface p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {passwordError && (
                  <span className="text-error text-[12px]" role="alert">
                    {passwordError}
                  </span>
                )}

                <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full ${strengthColor} transition-all duration-300`}
                    style={{ width: `${(passedRuleCount / 5) * 100}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-1 pt-1 text-[11px]">
                  {[
                    [hasMinLength, '12+ Characters'],
                    [hasUpper, 'Uppercase (A-Z)'],
                    [hasLower, 'Lowercase (a-z)'],
                    [hasNumber, 'Numeric Digit (0-9)'],
                    [hasSymbol, 'Special Symbol (!@#$)']
                  ].map(([passed, label]) => (
                    <div
                      key={String(label)}
                      className={`flex items-center gap-1 ${
                        passed
                          ? 'text-emerald-700 font-semibold'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]">
                        {passed ? 'check_circle' : 'cancel'}
                      </span>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col space-y-1">
                <label
                  className="font-label-lg text-[13px] font-semibold"
                  htmlFor="confirm-pass"
                >
                  Confirm Password
                </label>

                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    lock_reset
                  </span>

                  <input
                    id="confirm-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    aria-invalid={Boolean(confirmPasswordError)}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setConfirmPasswordError('');
                    }}
                    placeholder="Re-enter your password"
                    className={`w-full h-11 pl-10 pr-11 bg-surface-container-low border rounded-lg text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary ${
                      confirmPasswordError
                        ? 'border-error'
                        : 'border-outline-variant/30'
                    }`}
                  />

                  {confirmPassword.length > 0 && (
                    <span
                      className={`material-symbols-outlined text-[18px] absolute right-3 ${
                        passwordsMatch ? 'text-emerald-600' : 'text-error'
                      }`}
                    >
                      {passwordsMatch ? 'check_circle' : 'error'}
                    </span>
                  )}
                </div>

                {confirmPasswordError && (
                  <span className="text-error text-[12px]" role="alert">
                    {confirmPasswordError}
                  </span>
                )}
              </div>

              <div className="p-space-sm rounded-lg bg-surface-container-low border border-outline-variant/30">
                <p className="text-[13px] font-semibold text-on-surface mb-2">
                  Security Verification
                </p>

                {TURNSTILE_SITE_KEY ? (
                  <Turnstile
                    key={turnstileKey}
                    siteKey={TURNSTILE_SITE_KEY}
                    onSuccess={(token) => {
                      setTurnstileToken(token);
                      setCaptchaError('');
                    }}
                    onExpire={() => {
                      setTurnstileToken('');
                      setCaptchaError(
                        'Verification expired. Please verify again.'
                      );
                    }}
                    onError={() => {
                      setTurnstileToken('');
                      setCaptchaError(
                        'Security verification failed. Please try again.'
                      );
                    }}
                  />
                ) : (
                  <p className="text-error text-[12px]" role="alert">
                    CAPTCHA configuration is missing. Please configure the
                    frontend Site Key.
                  </p>
                )}
              </div>

              {captchaError && (
                <span className="block text-error text-[12px]" role="alert">
                  {captchaError}
                </span>
              )}

              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !turnstileToken ||
                  !TURNSTILE_SITE_KEY
                }
                className="w-full h-12 bg-primary-container hover:bg-primary text-on-primary rounded-lg font-label-lg text-[14px] font-bold flex items-center justify-center gap-2 shadow-sm transition-all duration-150 active:scale-[0.99] mt-space-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">
                  how_to_reg
                </span>

                <span>
                  {isSubmitting ? 'Creating account...' : 'Create Account'}
                </span>

                <span className="material-symbols-outlined text-[18px] ml-0.5">
                  arrow_forward
                </span>
              </button>
            </form>

            <div className="mt-space-lg text-center">
              <span className="text-[13px] text-on-surface-variant">
                Already have an account?{' '}
              </span>

              <Link
                to="/login"
                className="text-[13px] font-bold text-secondary hover:text-primary transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full py-4 text-center text-on-surface-variant text-[12px]">
        SecureOrg &copy; 2026 Addis Ababa Science and Technology University.
        Computer System Security Project.
      </footer>
    </div>
  );
};
