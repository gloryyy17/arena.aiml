const BaseProvider = require('./BaseProvider');

/**
 * Google Gemini Model Provider
 * Uses Gemini REST API for high-speed, structured JSON generation and chat
 */
class GeminiProvider extends BaseProvider {
  constructor(config = {}) {
    super(config);
    this.providerName = 'gemini';
    this.configApiKey = config.apiKey || '';
    this.configTextModel = config.textModel || '';
    this.apiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models';
  }

  getApiKey() {
    return (this.configApiKey || process.env.GEMINI_API_KEY || '')
      .trim()
      .replace(/^["']|["']$/g, '')
      .trim();
  }

  async _postGenerateContent(url, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      return await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  getTextModel() {
    return (this.configTextModel || process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  }

  isAvailable() {
    return Boolean(this.getApiKey());
  }

  /**
   * Generate raw text response
   */
  async generateText({ prompt, systemInstruction, temperature = 0.7, maxTokens = 2048 }) {
    const apiKey = this.getApiKey();
    const textModel = this.getTextModel();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const url = `${this.apiEndpoint}/${textModel}:generateContent?key=${apiKey}`;

    const body = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
      },
    };

    if (systemInstruction) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    const response = await this._postGenerateContent(url, body);

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.map((p) => p.text).join('') || '';

    return {
      text,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: data.usageMetadata?.totalTokenCount || 0,
      },
      model: textModel,
      provider: this.providerName,
    };
  }

  /**
   * Generate structured JSON
   */
  async generateStructuredJSON({ prompt, systemInstruction, schema, temperature = 0.2 }) {
    const apiKey = this.getApiKey();
    const textModel = this.getTextModel();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const url = `${this.apiEndpoint}/${textModel}:generateContent?key=${apiKey}`;

    const body = {
      contents: [
        {
          role: 'user',
          parts: [{ text: `${prompt}\n\nIMPORTANT: Respond with valid, raw JSON only without markdown formatting or backticks.` }],
        },
      ],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
      },
    };

    if (systemInstruction) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    const callGemini = async (includeSchema) => {
      const requestBody = {
        ...body,
        generationConfig: { ...body.generationConfig },
      };
      if (includeSchema && schema) {
        requestBody.generationConfig.responseSchema = schema;
      }
      return await this._postGenerateContent(url, requestBody);
    };

    let response = await callGemini(true);
    if (!response.ok && response.status === 400 && schema) {
      response = await callGemini(false);
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    let rawText = candidate?.content?.parts?.map((p) => p.text).join('') || '{}';

    // Sanitize any accidental markdown code fences
    rawText = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();

    let parsedData;
    try {
      parsedData = JSON.parse(rawText);
    } catch (parseErr) {
      throw new Error(`Failed to parse Gemini structured JSON: ${parseErr.message}. Output was: ${rawText.slice(0, 200)}`);
    }

    return {
      data: parsedData,
      rawText,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: data.usageMetadata?.totalTokenCount || 0,
      },
      model: textModel,
      provider: this.providerName,
    };
  }

  /**
   * Generate image (using Pollinations / Imagen AI API via fetch)
   */
  async generateImage({ prompt, size = '1024x1024', style = 'modern' }) {
    // Generate an enhanced visual prompt
    const enhancedPrompt = encodeURIComponent(`${prompt}, ${style} style, high resolution, 8k, professional event poster design`);
    const [width, height] = size.includes('x') ? size.split('x') : [1024, 1024];
    const imageUrl = `https://image.pollinations.ai/prompt/${enhancedPrompt}?width=${width}&height=${height}&nologo=true&seed=${Date.now()}`;

    return {
      imageUrl,
      provider: 'gemini-pollinations',
      metadata: {
        prompt,
        size,
        style,
        generatedAt: new Date().toISOString(),
      },
    };
  }
}

module.exports = GeminiProvider;
