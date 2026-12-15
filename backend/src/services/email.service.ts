
import nodemailer from 'nodemailer';
import type { SendMailOptions } from 'nodemailer';
import { config } from '../config/index.js';

const transporter = config.email.smtpConfigured
  ? nodemailer.createTransport({
      host: config.email.smtpHost,
      port: config.email.smtpPort,
      secure: config.email.smtpSecure,
      auth: {
        user: config.email.smtpUser,
        pass: config.email.smtpPass
      }
    })
  : null;

export class EmailService {
  private static async sendMail(options: SendMailOptions): Promise<void> {
    if (!transporter) {
      if (config.nodeEnv === 'development') {
        console.info('[EmailService] SMTP is not configured. Development email simulation is active.');
        return;
      }

      throw new Error('Email service is not configured.');
    }

    try {
      await transporter.sendMail(options);
      console.info(`[EmailService] Email successfully sent to ${options.to}`);
    } catch (error: unknown) {
      const smtpError = error as {
        message?: string;
        code?: string;
        command?: string;
        responseCode?: number;
      };

      console.error('[EmailService] SMTP delivery failed:', {
        message: smtpError.message,
        code: smtpError.code,
        command: smtpError.command,
        responseCode: smtpError.responseCode
      });

      throw error;
    }
  }

  static async sendVerificationCode(
    email: string,
    fullName: string,
    code: string
  ): Promise<void> {
    if (!transporter && config.nodeEnv === 'development') {
      console.info(`[DEV EMAIL VERIFICATION] Recipient: ${email} | Code: ${code}`);
      return;
    }

    await this.sendMail({
      from: config.email.emailFrom,
      to: email,
      subject: 'Verify your SecureOrg account',
      text: `Hello ${fullName},

Your SecureOrg email verification code is: ${code}

This code expires in 15 minutes. If you did not create this account, you can ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; color: #1f2937;">
          <h2>Welcome to SecureOrg</h2>
          <p>Hello ${this.escapeHtml(fullName)},</p>
          <p>Use the following verification code to activate your account:</p>
          <div style="font-size: 30px; font-weight: bold; letter-spacing: 8px; padding: 20px; background: #f3f4f6; text-align: center;">
            ${this.escapeHtml(code)}
          </div>
          <p>This code expires in 15 minutes.</p>
          <p>If you did not create this account, you can ignore this email.</p>
          <p>SecureOrg Security Team</p>
        </div>
      `
    });
  }

  static async sendPasswordResetEmail(
    email: string,
    fullName: string,
    resetToken: string
  ): Promise<void> {
    if (!transporter && config.nodeEnv === 'development') {
      console.info(`[DEV PASSWORD RESET] Recipient: ${email} | Token: ${resetToken}`);
      return;
    }

    await this.sendMail({
      from: config.email.emailFrom,
      to: email,
      subject: 'Reset your SecureOrg password',
      text: `Hello ${fullName},

You requested a password reset for your SecureOrg account.

Your password reset token is: ${resetToken}

This token expires in 15 minutes. If you did not request a password reset, you can ignore this email.

SecureOrg Security Team`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; color: #1f2937;">
          <h2>Password Reset Request</h2>
          <p>Hello ${this.escapeHtml(fullName)},</p>
          <p>You requested a password reset for your SecureOrg account. Use the token below:</p>
          <div style="font-family: monospace; font-size: 14px; font-weight: bold; padding: 16px; background: #f3f4f6; border-radius: 6px; word-break: break-all;">
            ${this.escapeHtml(resetToken)}
          </div>
          <p>This token expires in 15 minutes.</p>
          <p>If you did not request a password reset, you can ignore this email. Your account remains secure.</p>
          <p>SecureOrg Security Team</p>
        </div>
      `
    });
  }

  private static escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };

      return entities[character];
    });
  }
}
