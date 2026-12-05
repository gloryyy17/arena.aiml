const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const aiService = require('../services/ai/AIService');
const emailService = require('../services/email/EmailService');

const ENV_KEYS = [
  'NODE_ENV',
  'AI_PROVIDER',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'OPENAI_API_KEY',
  'OPENAI_MODEL',
  'SMTP_SERVICE',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURE',
  'SMTP_USER',
  'SMTP_PASS',
  'EMAIL_SERVICE',
  'EMAIL_HOST',
  'EMAIL_PORT',
  'EMAIL_USER',
  'EMAIL_PASS',
  'EMAIL_FROM',
  'RESEND_API_KEY',
  'BREVO_API_KEY',
];

describe('Production AI Provider, Health Check & SMTP Configuration', () => {
  const originalEnv = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      originalEnv[key] = process.env[key];
      delete process.env[key];
    }
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-12345';
    emailService._activeConfigSignature = '';
    emailService.transporter = null;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    for (const key of ENV_KEYS) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    emailService._activeConfigSignature = '';
    emailService._initTransporter();
  });

  describe('GET /api/health AI provider resolution', () => {
    test('reports mock fallback in production when AI_PROVIDER=gemini but GEMINI_API_KEY is missing', async () => {
      process.env.NODE_ENV = 'production';
      process.env.AI_PROVIDER = 'gemini';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.aiProvider).toBe('mock');
      expect(res.body.ai).toMatchObject({
        provider: 'mock',
        configuredProvider: 'gemini',
        liveConfigured: false,
        isMockFallback: true,
      });
    });

    test('reports gemini in production when GEMINI_API_KEY is configured dynamically', async () => {
      process.env.NODE_ENV = 'production';
      process.env.AI_PROVIDER = 'gemini';
      process.env.GEMINI_API_KEY = 'test-gemini-key-value';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.aiProvider).toBe('gemini');
      expect(res.body.ai).toMatchObject({
        provider: 'gemini',
        liveConfigured: true,
        isMockFallback: false,
        availableProviders: {
          gemini: true,
          openai: false,
          mock: true,
        },
      });
      expect(JSON.stringify(res.body)).not.toContain('test-gemini-key-value');
    });

    test('auto-discovers openai in production when OPENAI_API_KEY is set without GEMINI_API_KEY', async () => {
      process.env.NODE_ENV = 'production';
      process.env.OPENAI_API_KEY = 'test-openai-key-value';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.aiProvider).toBe('openai');
      expect(res.body.ai.liveConfigured).toBe(true);
      expect(JSON.stringify(res.body)).not.toContain('test-openai-key-value');
    });

    test('respects explicit AI_PROVIDER=mock in production without marking fallback', async () => {
      process.env.NODE_ENV = 'production';
      process.env.AI_PROVIDER = 'mock';
      process.env.GEMINI_API_KEY = 'test-gemini-key-value';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.aiProvider).toBe('mock');
      expect(res.body.ai.liveConfigured).toBe(false);
      expect(res.body.ai.isMockFallback).toBe(false);
    });

    test('AIService.getActiveProvider resolves live provider when ignoreTestEnv is true', () => {
      process.env.GEMINI_API_KEY = 'test-gemini-key-value';
      expect(aiService.getActiveProvider().providerName).toBe('mock');
      expect(aiService.getActiveProvider({ ignoreTestEnv: true }).providerName).toBe('gemini');
    });
  });

  describe('EmailService SMTP & Render credential configuration', () => {
    test('reports unconfigured ethereal fallback when no SMTP or EMAIL credentials exist', async () => {
      process.env.NODE_ENV = 'production';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toEqual({
        configured: false,
        mode: 'ethereal-fallback',
        host: null,
        port: 587,
        secure: false,
      });

      const verifyRes = await emailService.verifySmtp();
      expect(verifyRes.configured).toBe(false);
      expect(verifyRes.verified).toBe(false);
    });

    test('configures custom SMTP transporter using SMTP_* variables', async () => {
      process.env.NODE_ENV = 'production';
      process.env.SMTP_HOST = 'smtp-relay.brevo.com';
      process.env.SMTP_PORT = '465';
      process.env.SMTP_USER = 'mailer@arena.aiml';
      process.env.SMTP_PASS = 'super-secret-smtp-pass';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toEqual({
        configured: true,
        mode: 'smtp',
        host: 'smtp-relay.brevo.com',
        port: 465,
        secure: true,
      });
      expect(JSON.stringify(res.body)).not.toContain('super-secret-smtp-pass');
      expect(JSON.stringify(res.body)).not.toContain('mailer@arena.aiml');
    });

    test('supports legacy Render EMAIL_USER/EMAIL_PASS aliases and auto-detects Gmail', async () => {
      process.env.NODE_ENV = 'production';
      process.env.EMAIL_USER = 'arena.events@gmail.com';
      process.env.EMAIL_PASS = 'abcd efgh ijkl mnop';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toEqual({
        configured: true,
        mode: 'gmail-smtp',
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
      });
      expect(emailService._resolveConfig().pass).toBe('abcdefghijklmnop');
    });

    test('GET /api/ai/email/status requires faculty/admin auth and verifies SMTP on ?verify=true', async () => {
      const studentToken = jwt.sign(
        { id: 'mock-user-student-1', role: 'student', email: 'student@arena.aiml' },
        process.env.JWT_SECRET
      );
      const facultyToken = jwt.sign(
        { id: 'mock-user-faculty-1', role: 'faculty', email: 'faculty@arena.aiml' },
        process.env.JWT_SECRET
      );

      const unauthRes = await request(app).get('/api/ai/email/status');
      expect(unauthRes.statusCode).toBe(401);

      const forbiddenRes = await request(app)
        .get('/api/ai/email/status')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(forbiddenRes.statusCode).toBe(403);

      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_PORT = '587';
      process.env.SMTP_USER = 'noreply@example.com';
      process.env.SMTP_PASS = 'secret-pass';
      emailService._initTransporter();
      jest.spyOn(emailService.transporter, 'verify').mockResolvedValue(true);

      const okRes = await request(app)
        .get('/api/ai/email/status?verify=true')
        .set('Authorization', `Bearer ${facultyToken}`);

      expect(okRes.statusCode).toBe(200);
      expect(okRes.body.success).toBe(true);
      expect(okRes.body.email).toMatchObject({
        configured: true,
        mode: 'smtp',
        host: 'smtp.example.com',
      });
      expect(okRes.body.verification).toMatchObject({
        configured: true,
        verified: true,
        host: 'smtp.example.com',
        error: null,
      });
    });
  });

  describe('Live AI provider resilience & graceful fallback', () => {
    test('AIService falls back to MockProvider when live Gemini provider throws', async () => {
      process.env.NODE_ENV = 'production';
      process.env.AI_PROVIDER = 'gemini';
      process.env.GEMINI_API_KEY = 'fake-live-key';

      jest.spyOn(aiService.geminiProvider, 'generateStructuredJSON').mockRejectedValue(
        new Error('Gemini API Error (429): Quota exceeded')
      );

      const res = await aiService.executeStructuredPrompt(
        'CHATBOT_PROMPT',
        { userQuery: 'How do I register for an event?', userName: 'Test', userRole: 'student' },
        { useCache: false }
      );

      expect(res.data.answer).toBeDefined();
      expect(res.metadata.provider).toBe('mock');
      expect(res.metadata.fallbackFrom).toBe('gemini');
    });

    test('GeminiProvider retries without responseSchema when Gemini rejects schema with HTTP 400', async () => {
      process.env.GEMINI_API_KEY = 'fake-live-key';
      const fetchSpy = jest
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce({
          ok: false,
          status: 400,
          text: async () => 'Invalid responseSchema',
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [{ content: { parts: [{ text: '{"answer":"Hello!"}' }] } }],
            usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 },
          }),
        });

      const result = await aiService.geminiProvider.generateStructuredJSON({
        prompt: 'Hi',
        schema: { type: 'object', properties: { answer: { type: 'string' } } },
      });

      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(result.data).toEqual({ answer: 'Hello!' });
    });

    test('reports configured HTTPS email API mode when RESEND_API_KEY is set', async () => {
      process.env.NODE_ENV = 'production';
      process.env.RESEND_API_KEY = 're_test_key_123';

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toEqual({
        configured: true,
        mode: 'resend-api',
        host: 'api.resend.com',
        port: 443,
        secure: true,
      });
      expect(JSON.stringify(res.body)).not.toContain('re_test_key_123');

      // Ensure Resend uses onboarding@resend.dev instead of lingering Gmail SMTP_USER when EMAIL_FROM is unset
      process.env.SMTP_SERVICE = 'gmail';
      process.env.SMTP_USER = 'old.user@gmail.com';
      expect(emailService._normalizeFrom()).toBe('Arena AIML <onboarding@resend.dev>');

      process.env.EMAIL_FROM = 'Arena AIML <events@verified-domain.com>';
      expect(emailService._normalizeFrom()).toBe('Arena AIML <events@verified-domain.com>');
    });
  });
});
