
import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticateJwt } from '../middleware/auth.middleware.js';
import {
  authRateLimiter,
  mfaRateLimiter
} from '../middleware/rateLimit.middleware.js';

const router = Router();

// Registration and email verification
router.post('/register', authRateLimiter, AuthController.register);
router.post('/verify-email', mfaRateLimiter, AuthController.verifyEmail);
router.post('/resend-verification', authRateLimiter, AuthController.resendVerification);

// Password authentication
router.post('/login', authRateLimiter, AuthController.login);
router.post('/forgot-password', authRateLimiter, AuthController.forgotPassword);
router.post('/reset-password', authRateLimiter, AuthController.resetPassword);

// MFA authentication
router.post('/verify-mfa', mfaRateLimiter, AuthController.verifyMfa);

// Session management
router.post('/refresh-token', authRateLimiter, AuthController.refreshToken);
router.post('/logout', authenticateJwt, AuthController.logout);
router.get('/me', authenticateJwt, AuthController.getMe);

// TOTP MFA enrollment and management
router.post(
  '/mfa/enroll',
  authenticateJwt,
  mfaRateLimiter,
  AuthController.initiateMfaEnrollment
);

router.post(
  '/mfa/confirm',
  authenticateJwt,
  mfaRateLimiter,
  AuthController.finalizeMfaEnrollment
);

router.delete(
  '/mfa',
  authenticateJwt,
  AuthController.disableMfa
);

// FIDO2 / WebAuthn security key management
router.post(
  '/webauthn/register/options',
  authenticateJwt,
  mfaRateLimiter,
  AuthController.generateWebAuthnRegistrationOptions
);

router.post(
  '/webauthn/register/verify',
  authenticateJwt,
  mfaRateLimiter,
  AuthController.verifyWebAuthnRegistration
);

// FIDO2 / WebAuthn login
router.post(
  '/webauthn/authenticate/options',
  authRateLimiter,
  AuthController.generateWebAuthnAuthenticationOptions
);

router.post(
  '/webauthn/authenticate/verify',
  authRateLimiter,
  AuthController.verifyWebAuthnAuthentication
);

export default router;
