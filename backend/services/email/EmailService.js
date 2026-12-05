const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const fs = require('fs');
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
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: true, quiet: true });
    }
  }

  _resolveConfig() {
    const user = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
    const rawPass = process.env.SMTP_PASS || process.env.EMAIL_PASS || '';
    let service = (process.env.SMTP_SERVICE || process.env.EMAIL_SERVICE || '').trim().toLowerCase();
    const explicitHost = (process.env.SMTP_HOST || process.env.EMAIL_HOST || '').trim();
    const port = Number(process.env.SMTP_PORT || process.env.EMAIL_PORT) || 587;
    const secureEnv = process.env.SMTP_SECURE;
    const secure = secureEnv !== undefined ? secureEnv === 'true' : port === 465;

    if (!service && !explicitHost && /@(gmail|googlemail)\.com$/i.test(user)) {
      service = 'gmail';
    }

    const isGmail = service === 'gmail' || explicitHost.toLowerCase().includes('gmail');
    const pass = isGmail ? rawPass.replace(/\s+/g, '') : rawPass;

    const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
    const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();

    return {
      service,
      explicitHost,
      host: explicitHost || (isGmail ? 'smtp.gmail.com' : ''),
      port,
      secure,
      user,
      rawPass,
      pass,
      isGmail,
      resendApiKey,
      brevoApiKey,
      httpProvider: resendApiKey ? 'resend' : brevoApiKey ? 'brevo' : null,
    };
  }

  _initTransporter() {
    const { service, explicitHost, port, secure, user, pass, isGmail, httpProvider } = this._resolveConfig();

    const signature = `${httpProvider}|${service}|${explicitHost}|${port}|${secure}|${user}|${pass}`;
    if (signature === this._activeConfigSignature && (this.transporter || !(user && pass))) {
      return;
    }
    this._activeConfigSignature = signature;

    const timeoutOptions = {
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    };

    if (user && pass) {
      if (isGmail) {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user, pass },
          ...timeoutOptions,
        });
        console.log(`[EmailService] Configured Gmail transporter for ${user}`);
      } else if (explicitHost) {
        this.transporter = nodemailer.createTransport({
          host: explicitHost,
          port,
          secure,
          auth: { user, pass },
          ...timeoutOptions,
        });
        console.log(`[EmailService] Configured SMTP transporter with ${explicitHost}:${port}`);
      } else {
        this.transporter = null;
        console.warn('[EmailService] SMTP user/pass provided without SMTP_HOST or SMTP_SERVICE. Falling back to test SMTP transporter.');
      }
    } else {
      this.transporter = null;
      if (httpProvider) {
        console.log(`[EmailService] Configured ${httpProvider.toUpperCase()} HTTPS email API.`);
      } else {
        console.log('[EmailService] SMTP credentials not configured (SMTP_USER/SMTP_PASS or EMAIL_USER/EMAIL_PASS). Will use live test SMTP transporter on dispatch.');
      }
    }
  }

  getStatus() {
    this._reloadEnv();
    this._initTransporter();
    const cfg = this._resolveConfig();
    const smtpConfigured = Boolean(this.transporter);
    const configured = Boolean(cfg.httpProvider || smtpConfigured);
    const mode = cfg.httpProvider
      ? `${cfg.httpProvider}-api`
      : smtpConfigured
      ? cfg.isGmail
        ? 'gmail-smtp'
        : 'smtp'
      : 'ethereal-fallback';

    return {
      configured,
      mode,
      host: cfg.httpProvider ? `api.${cfg.httpProvider}.com` : cfg.host || null,
      port: cfg.httpProvider ? 443 : cfg.port,
      secure: cfg.httpProvider ? true : cfg.secure,
    };
  }

  async _sendViaHttpProvider({ httpProvider, resendApiKey, brevoApiKey, from, toList, subject, html, text }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    try {
      if (httpProvider === 'resend') {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from,
            to: toList,
            subject,
            html,
            text: text || undefined,
          }),
          signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || data.error || `Resend API error (${res.status})`);
        }
        return {
          success: true,
          messageId: data.id || `resend-${Date.now()}`,
          acceptedCount: toList.length,
          rejectedCount: 0,
          previewUrl: null,
          fallbackUsed: false,
        };
      }

      if (httpProvider === 'brevo') {
        const fromMatch = from.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
        const sender = fromMatch
          ? { name: (fromMatch[1] || 'Arena AIML').trim(), email: fromMatch[2].trim() }
          : { name: 'Arena AIML', email: from.trim() };

        const res = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': brevoApiKey,
          },
          body: JSON.stringify({
            sender,
            to: toList.map((email) => ({ email })),
            subject,
            htmlContent: html,
            textContent: text || undefined,
          }),
          signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Brevo API error (${res.status})`);
        }
        return {
          success: true,
          messageId: data.messageId || `brevo-${Date.now()}`,
          acceptedCount: toList.length,
          rejectedCount: 0,
          previewUrl: null,
          fallbackUsed: false,
        };
      }
    } finally {
      clearTimeout(timer);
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

    const { user, host, rawPass, isGmail, httpProvider } = this._resolveConfig();

    if (httpProvider && !this.transporter) {
      return {
        configured: true,
        verified: true,
        user: user || 'http-api',
        host: `api.${httpProvider}.com`,
        error: null,
      };
    }

    if (!this.transporter) {
      const missingReason = user && rawPass && !host
        ? 'SMTP_HOST or SMTP_SERVICE is required when using non-Gmail SMTP credentials.'
        : 'SMTP credentials are not configured (set SMTP_USER/SMTP_PASS or EMAIL_USER/EMAIL_PASS in environment variables or backend/.env).';
      return {
        configured: false,
        verified: false,
        user,
        host,
        error: missingReason,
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
          ? 'Google blocks regular Gmail passwords on SMTP. Generate a 16-character App Password at https://myaccount.google.com/apppasswords (requires 2-Step Verification) and set it as SMTP_PASS.'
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
    const { user, isGmail, httpProvider } = this._resolveConfig();
    if (httpProvider === 'resend') {
      const resendFrom = (from || process.env.EMAIL_FROM || '').trim();
      if (resendFrom && !/@gmail\.com/i.test(resendFrom) && !/events@arena\.aiml/i.test(resendFrom)) {
        return resendFrom;
      }
      return 'Arena AIML <onboarding@resend.dev>';
    }

    const raw = from || process.env.EMAIL_FROM || user || 'Arena AIML Events <events@arena.aiml>';
    const emailMatch = raw.match(/[\w.+-]+@[\w.-]+\.\w+/);
    if (!httpProvider && isGmail && user) {
      return `"Arena AIML" <${user}>`;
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
      this._reloadEnv();
      this._initTransporter();
      const cfg = this._resolveConfig();
      const fromAddress = this._normalizeFrom(from);

      if (cfg.httpProvider) {
        try {
          const httpResult = await this._sendViaHttpProvider({
            httpProvider: cfg.httpProvider,
            resendApiKey: cfg.resendApiKey,
            brevoApiKey: cfg.brevoApiKey,
            from: fromAddress,
            toList: emailList,
            subject,
            html: sanitizedHtml,
            text,
          });
          console.log(`[EmailService] Email delivered via ${cfg.httpProvider.toUpperCase()} API to: ${emailList.join(', ')}`);
          return httpResult;
        } catch (httpErr) {
          const apiErr = new Error(`Email API dispatch failed (${cfg.httpProvider}): ${httpErr.message}`);
          apiErr.statusCode = 502;
          throw apiErr;
        }
      }

      const activeTransporter = await this._getTransporter();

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

          const { user, isGmail } = this._resolveConfig();
          const isGmailAuth =
            isGmail &&
            /535|Username and Password not accepted|BadCredentials/i.test(err.message);

          if (isGmailAuth) {
            const authErr = new Error(
              `Gmail rejected SMTP_PASS for ${user} (535 BadCredentials). Google requires a 16-character App Password from https://myaccount.google.com/apppasswords for real inbox delivery.`
            );
            authErr.statusCode = 400;
            throw authErr;
          }

          const isTimeoutOrNetwork = /timeout|ETIMEDOUT|ECONNREFUSED|ENETUNREACH|ECONNRESET/i.test(err.message);
          if (isTimeoutOrNetwork) {
            const netErr = new Error(
              `SMTP connection timed out (${err.message}). Render Free instances restrict outbound SMTP ports (465/587); configure RESEND_API_KEY or BREVO_API_KEY (HTTPS port 443) for reliable delivery on Render.`
            );
            netErr.statusCode = 502;
            throw netErr;
          }

          const smtpErr = new Error(`Email dispatch failed: ${err.message}`);
          smtpErr.statusCode = 502;
          throw smtpErr;
        }
      }

      const missingErr = new Error('No email transporter is available right now. Configure RESEND_API_KEY, BREVO_API_KEY, or SMTP credentials.');
      missingErr.statusCode = 503;
      throw missingErr;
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
