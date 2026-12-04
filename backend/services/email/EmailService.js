const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const path = require('path');

/**
 * Modular Email Service
 * Handles real-time SMTP delivery, live .env reloading, templating, and optional preview fallback.
 */
class EmailService {
  constructor() {
    this.transporter = null;
    this._etherealTransporter = null;
    this._testAccount = null;
    this._activeConfigSignature = '';
    this._initTransporter();
  }

  _reloadEnv() {
    if (process.env.NODE_ENV === 'test') return;
    const envPath = path.resolve(__dirname, '../../.env');
    dotenv.config({ path: envPath, override: true, quiet: true });
  }

  _initTransporter() {
    const service = process.env.SMTP_SERVICE;
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER;
    const rawPass = process.env.SMTP_PASS || '';
    const pass = (service === 'gmail' || (host && host.includes('gmail')))
      ? rawPass.replace(/\s+/g, '')
      : rawPass;

    const signature = `${service}|${host}|${port}|${user}|${pass}`;
    if (signature === this._activeConfigSignature && this.transporter) {
      return;
    }
    this._activeConfigSignature = signature;

    if (user && pass) {
      if (service === 'gmail' || (host && host.includes('gmail'))) {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user, pass },
        });
        console.log(`[EmailService] Configured Gmail transporter for ${user}`);
      } else if (host) {
        this.transporter = nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: { user, pass },
        });
        console.log(`[EmailService] Configured SMTP transporter with ${host}:${port}`);
      }
    } else {
      this.transporter = null;
      console.log('[EmailService] SMTP credentials not set in .env. Will use live test SMTP transporter on dispatch.');
    }
  }

  async _createEtherealTransporter() {
    if (!this._testAccount) {
      console.log('[EmailService] Initializing live Ethereal test mail transporter...');
      this._testAccount = await nodemailer.createTestAccount();
    }
    this._etherealTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: this._testAccount.user,
        pass: this._testAccount.pass,
      },
    });
    console.log(`[EmailService] Live Ethereal SMTP transporter connected (${this._testAccount.user})`);
    return this._etherealTransporter;
  }

  async _getTransporter() {
    this._reloadEnv();
    this._initTransporter();
    if (this.transporter) return this.transporter;
    if (this._etherealTransporter) return this._etherealTransporter;

    try {
      return await this._createEtherealTransporter();
    } catch (err) {
      console.warn('[EmailService] Could not initialize test transporter:', err.message);
      return null;
    }
  }

  async verifySmtp() {
    this._reloadEnv();
    this._initTransporter();

    const user = process.env.SMTP_USER || '';
    const host = process.env.SMTP_HOST || (process.env.SMTP_SERVICE === 'gmail' ? 'smtp.gmail.com' : '');
    const rawPass = process.env.SMTP_PASS || '';
    const isGmail = process.env.SMTP_SERVICE === 'gmail' || host.includes('gmail');

    if (!this.transporter) {
      return {
        configured: false,
        verified: false,
        user,
        host,
        error: 'SMTP credentials are not configured in backend/.env.',
      };
    }

    try {
      await this.transporter.verify();
      return {
        configured: true,
        verified: true,
        user,
        host,
        error: null,
      };
    } catch (err) {
      const cleanPass = rawPass.replace(/\s+/g, '');
      const looksLikeAppPassword = /^[a-zA-Z]{16}$/.test(cleanPass);
      const hint =
        isGmail && !looksLikeAppPassword
          ? 'Google blocks regular Gmail passwords on SMTP. Generate a 16-character App Password at https://myaccount.google.com/apppasswords (requires 2-Step Verification) and set it as SMTP_PASS in backend/.env.'
          : err.message;

      return {
        configured: true,
        verified: false,
        user,
        host,
        error: hint,
        rawError: err.message,
      };
    }
  }

  _normalizeFrom(from) {
    const raw = from || process.env.EMAIL_FROM || process.env.SMTP_USER || 'Arena AIML Events <events@arena.aiml>';
    const emailMatch = raw.match(/[\w.+-]+@[\w.-]+\.\w+/);
    if ((process.env.SMTP_SERVICE === 'gmail' || (process.env.SMTP_HOST || '').includes('gmail')) && process.env.SMTP_USER) {
      return `"Arena AIML" <${process.env.SMTP_USER}>`;
    }
    if (emailMatch && raw.includes('<') && raw.lastIndexOf('<') !== raw.indexOf('<')) {
      return `"Arena AIML" <${emailMatch[0]}>`;
    }
    return raw;
  }

  sanitizeHTML(html) {
    if (!html) return '';
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+="[^"]*"/g, '')
      .replace(/on\w+='[^']*'/g, '');
  }

  async sendEmail({ to, subject, html, text, from, allowFallback = false }) {
    // Normalize recipient list
    let recipients = [];
    if (typeof to === 'string') {
      recipients = to.split(/[,;\n]+/).map((e) => ({ email: e.trim() })).filter((e) => e.email);
    } else if (Array.isArray(to)) {
      recipients = to
        .map((item) => (typeof item === 'string' ? { email: item.trim() } : item))
        .filter((item) => item && item.email);
    }

    if (recipients.length === 0) {
      throw new Error('No valid recipients provided for email.');
    }

    const emailList = recipients.map((r) => r.email);
    const sanitizedHtml = this.sanitizeHTML(html);

    if (process.env.NODE_ENV !== 'test') {
      const activeTransporter = await this._getTransporter();
      const fromAddress = this._normalizeFrom(from);

      if (activeTransporter) {
        try {
          const info = await activeTransporter.sendMail({
            from: fromAddress,
            to: emailList.join(', '),
            subject,
            html: sanitizedHtml,
            text: text || '',
          });

          const previewUrl = nodemailer.getTestMessageUrl(info) || null;
          if (previewUrl) {
            console.log(`[EmailService] Test email dispatched! View sent email: ${previewUrl}`);
          } else {
            console.log(`[EmailService] Real-time email delivered directly to inbox(es): ${emailList.join(', ')}`);
          }

          return {
            success: true,
            messageId: info.messageId,
            acceptedCount: info.accepted?.length || emailList.length,
            rejectedCount: info.rejected?.length || 0,
            previewUrl,
            fallbackUsed: Boolean(previewUrl && this.transporter === null),
          };
        } catch (err) {
          console.error(`[EmailService] Primary SMTP Dispatch Failed: ${err.message}`);

          if (allowFallback) {
            try {
              const ethereal = await this._createEtherealTransporter();
              const fallbackInfo = await ethereal.sendMail({
                from: `"Arena AIML" <${this._testAccount.user}>`,
                to: emailList.join(', '),
                subject,
                html: sanitizedHtml,
                text: text || '',
              });
              const previewUrl = nodemailer.getTestMessageUrl(fallbackInfo) || null;
              return {
                success: true,
                fallbackUsed: true,
                smtpWarning: `Primary SMTP rejected credentials (${err.responseCode || 'auth error'}). Sent via Ethereal preview instead.`,
                messageId: fallbackInfo.messageId,
                acceptedCount: emailList.length,
                rejectedCount: 0,
                previewUrl,
              };
            } catch (fallbackErr) {
              throw new Error(`Email dispatch failed: ${fallbackErr.message}`);
            }
          }

          const isGmailAuth =
            (process.env.SMTP_SERVICE === 'gmail' || (process.env.SMTP_HOST || '').includes('gmail')) &&
            /535|Username and Password not accepted|BadCredentials/i.test(err.message);

          if (isGmailAuth) {
            const authErr = new Error(
              `Gmail rejected SMTP_PASS for ${process.env.SMTP_USER} (535 BadCredentials). Google requires a 16-character App Password from https://myaccount.google.com/apppasswords in backend/.env for real inbox delivery.`
            );
            authErr.statusCode = 400;
            throw authErr;
          }

          const smtpErr = new Error(`Email dispatch failed: ${err.message}`);
          smtpErr.statusCode = 502;
          throw smtpErr;
        }
      }
    }

    // Mock result for test suite
    console.log(`[EmailService - TEST] Sent "${subject}" to ${emailList.length} recipient(s): ${emailList.slice(0, 3).join(', ')}`);
    return {
      success: true,
      mock: true,
      messageId: `mock-msg-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      acceptedCount: emailList.length,
      rejectedCount: 0,
      previewUrl: null,
    };
  }
}

// Singleton export
const emailService = new EmailService();

module.exports = emailService;
