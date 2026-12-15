
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from '@simplewebauthn/server';

import type {
  RegistrationResponseJSON,
  AuthenticationResponseJSON,
  AuthenticatorTransportFuture
} from '@simplewebauthn/server';

import { prisma } from '../utils/prisma.js';
import { config } from '../config/index.js';

const REGISTRATION_PURPOSE = 'WEBAUTHN_REGISTRATION';
const AUTHENTICATION_PURPOSE = 'WEBAUTHN_AUTHENTICATION';

const CHALLENGE_EXPIRY_MINUTES = 5;

export class WebAuthnService {
  /**
   * Generate registration options for a user's security key.
   */
  static async generateRegistrationOptions(userId: string, userName: string) {
    const existingCredentials = await prisma.webAuthnCredential.findMany({
      where: { userId },
      select: {
        credentialId: true,
        transports: true
      }
    });

    const options = await generateRegistrationOptions({
      rpName: config.webauthn.rpName,
      rpID: config.webauthn.rpID,
      userID: new TextEncoder().encode(userId),
      userName,
      userDisplayName: userName,
      attestationType: 'none',
      excludeCredentials: existingCredentials.map((credential) => ({
        id: credential.credentialId,
        transports: credential.transports as AuthenticatorTransportFuture[]
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred'
      },
      timeout: 60000
    });

    await this.storeChallenge(
      userId,
      options.challenge,
      REGISTRATION_PURPOSE
    );

    return options;
  }

  /**
   * Verify and save a newly registered security key.
   */
  static async verifyRegistration(
    userId: string,
    response: RegistrationResponseJSON,
    credentialName = 'My Passkey'
  ) {
    const challenge = await this.getChallenge(
      userId,
      REGISTRATION_PURPOSE
    );

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: config.webauthn.origin,
      expectedRPID: config.webauthn.rpID
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw new Error('WebAuthn registration verification failed.');
    }

    const registrationInfo = verification.registrationInfo;
    const credential = registrationInfo.credential;

    const savedCredential = await prisma.$transaction(async (tx) => {
      const consumedChallenge = await tx.webAuthnChallenge.deleteMany({
        where: {
          id: challenge.id,
          userId,
          purpose: REGISTRATION_PURPOSE,
          expiresAt: { gt: new Date() }
        }
      });

      if (consumedChallenge.count !== 1) {
        throw new Error('Registration challenge expired or already used.');
      }

      return tx.webAuthnCredential.create({
        data: {
          userId,
          credentialId: credential.id,
          publicKey: Buffer.from(credential.publicKey),
          counter: credential.counter,
          transports: credential.transports ?? [],
          deviceType: registrationInfo.credentialDeviceType,
          backedUp: registrationInfo.credentialBackedUp,
          name: credentialName.trim().slice(0, 100) || 'My Passkey'
        }
      });
    });

    return {
      id: savedCredential.id,
      credentialId: savedCredential.credentialId,
      name: savedCredential.name,
      deviceType: savedCredential.deviceType,
      backedUp: savedCredential.backedUp,
      createdAt: savedCredential.createdAt
    };
  }

  /**
   * Generate authentication options for a user's registered security keys.
   */
  static async generateAuthenticationOptions(userId: string) {
    const credentials = await prisma.webAuthnCredential.findMany({
      where: { userId },
      select: {
        credentialId: true,
        transports: true
      }
    });

    if (credentials.length === 0) {
      throw new Error('No registered security keys found for this account.');
    }

    const options = await generateAuthenticationOptions({
      rpID: config.webauthn.rpID,
      allowCredentials: credentials.map((credential) => ({
        id: credential.credentialId,
        transports: credential.transports as AuthenticatorTransportFuture[]
      })),
      userVerification: 'preferred',
      timeout: 60000
    });

    await this.storeChallenge(
      userId,
      options.challenge,
      AUTHENTICATION_PURPOSE
    );

    return options;
  }

  /**
   * Verify a security key authentication response.
   */
  static async verifyAuthentication(
    userId: string,
    response: AuthenticationResponseJSON
  ) {
    const challenge = await this.getChallenge(
      userId,
      AUTHENTICATION_PURPOSE
    );

    const credential = await prisma.webAuthnCredential.findUnique({
      where: {
        credentialId: response.id
      }
    });

    if (!credential || credential.userId !== userId) {
      throw new Error('Security key is not registered to this account.');
    }

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: config.webauthn.origin,
      expectedRPID: config.webauthn.rpID,
      credential: {
        id: credential.credentialId,
        publicKey: new Uint8Array(credential.publicKey),
        counter: credential.counter,
        transports: credential.transports as AuthenticatorTransportFuture[]
      }
    });

    if (!verification.verified) {
      throw new Error('WebAuthn authentication verification failed.');
    }

    const authenticationInfo = verification.authenticationInfo;

    await prisma.$transaction(async (tx) => {
      const consumedChallenge = await tx.webAuthnChallenge.deleteMany({
        where: {
          id: challenge.id,
          userId,
          purpose: AUTHENTICATION_PURPOSE,
          expiresAt: { gt: new Date() }
        }
      });

      if (consumedChallenge.count !== 1) {
        throw new Error('Authentication challenge expired or already used.');
      }

      await tx.webAuthnCredential.update({
        where: { id: credential.id },
        data: {
          counter: authenticationInfo.newCounter,
          lastUsedAt: new Date()
        }
      });
    });

    return {
      verified: true,
      userId,
      credentialId: credential.credentialId
    };
  }

  /**
   * Store a challenge with a five-minute expiration.
   */
  private static async storeChallenge(
    userId: string,
    challenge: string,
    purpose: string
  ) {
    const expiresAt = new Date(
      Date.now() + CHALLENGE_EXPIRY_MINUTES * 60 * 1000
    );

    await prisma.webAuthnChallenge.create({
      data: {
        userId,
        challenge,
        purpose,
        expiresAt
      }
    });
  }

  /**
   * Retrieve the latest valid challenge for a user and purpose.
   */
  private static async getChallenge(userId: string, purpose: string) {
    const challenge = await prisma.webAuthnChallenge.findFirst({
      where: {
        userId,
        purpose,
        expiresAt: { gt: new Date() }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (!challenge) {
      throw new Error('Challenge expired or not found. Please try again.');
    }

    return challenge;
  }
}
