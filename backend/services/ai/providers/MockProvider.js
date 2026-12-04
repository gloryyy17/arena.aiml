const BaseProvider = require('./BaseProvider');

/**
 * Deterministic Mock AI Provider
 * Used for fast, zero-cost automated testing, CI/CD, and local offline development.
 */
class MockProvider extends BaseProvider {
  constructor(config = {}) {
    super(config);
    this.providerName = 'mock';
  }

  isAvailable() {
    return true;
  }

  async generateText({ prompt, systemInstruction, temperature = 0.7 }) {
    return {
      text: `[Mock AI Response] Response for: ${prompt.slice(0, 80)}...`,
      usage: { promptTokens: 42, completionTokens: 64, totalTokens: 106 },
      model: 'mock-model-v1',
      provider: this.providerName,
    };
  }

  async generateStructuredJSON({ prompt, systemInstruction, schema, temperature = 0.2 }) {
    let mockResult = {};

    const lower = (prompt + ' ' + (systemInstruction || '')).toLowerCase();
    const props = schema?.properties || {};

    // 1. CHATBOT: Identified by schema.properties.answer or chatbot prompt
    if (props.answer || lower.includes('chatbot_prompt') || lower.includes('official ai event concierge') || lower.includes('user question:')) {
      let userQuery = lower;
      const uqIdx = lower.lastIndexOf('user question:');
      if (uqIdx !== -1) {
        userQuery = lower.slice(uqIdx + 'user question:'.length).split('please answer')[0].trim();
      }

      let answer = '';
      let suggestedQueries = [
        'What events are happening this week?',
        'Tell me about the AI Hackathon',
        'How do I register for an event?',
      ];
      let referencedEventIds = [];

      // Conversational intent checks
      const isHowAreYou = /how\s*(are\s*you|was\s*your\s*day|is\s*your\s*day|'s\s*it\s*going|are\s*things|have\s*you\s*been|do\s*you\s*do)/i.test(userQuery);
      const isWhatsUp = /what('s|\s*is)\s*(up|new|happening|cooking)|wassup|sup\b/i.test(userQuery);
      const isWhoAreYou = /who\s*(are\s*you|made\s*you|created\s*you)|what\s*are\s*you|tell\s*me\s*about\s*yourself/i.test(userQuery);
      const isGratitude = /thank(s|\s*you)|\bthx\b|appreciate\s*it/i.test(userQuery);
      const isGreeting = /^(hi|hello|hey|greetings|good\s*(morning|afternoon|evening|day))\b/i.test(userQuery.trim());
      const isJoke = /joke|make\s*me\s*laugh|funny|humor/i.test(userQuery);
      const isBored = /bored|what\s*should\s*i\s*do|something\s*fun|entertain\s*me/i.test(userQuery);

      if (isHowAreYou) {
        answer = "My day has been wonderful, thank you for asking! 😊 I've been busy helping students discover upcoming campus hackathons and fests. How has your day been going? Are you looking for any particular events or just exploring campus activities?";
        suggestedQueries = ['My day is going great!', 'What events are happening this week?', 'Show Technical workshops'];
      } else if (isWhatsUp) {
        answer = "Not much, just staying on top of all the latest campus event schedules and chatting with students! How about you? Anything exciting on your schedule today?";
        suggestedQueries = ['Tell me about AI Hackathon', 'Show upcoming fests', 'How do I register for an event?'];
      } else if (isWhoAreYou) {
        answer = "I'm your Arena AI Concierge! 🤖 Think of me as your campus companion. I can chat with you, help you discover hackathons and cultural fests, answer questions about venues and schedules, or guide you through registrations and digital certificates.";
        suggestedQueries = ['What events can I register for?', 'Show free events', 'How do digital certificates work?'];
      } else if (isGratitude) {
        answer = "You're very welcome! 😊 Always happy to help. Let me know if you need anything else or want recommendations for upcoming events!";
        suggestedQueries = ['Show recommended events', 'What events are happening this week?', 'Show Technical workshops'];
      } else if (isJoke) {
        answer = "Why do programmers prefer dark mode? Because light attracts bugs! 😄 Speaking of coding, we also have the 24-hour **AI Hackathon 2026** coming up if you feel like building something cool!";
        suggestedQueries = ['Tell me about the AI Hackathon', 'Show other workshops', 'Tell me another joke'];
        referencedEventIds = ['sample-ai-hackathon'];
      } else if (isBored) {
        answer = "If you're looking for something fun or engaging to do, there's plenty happening around campus! You can test your creativity at the **AI Hackathon 2026**, enjoy live performances at **Rangmanch Cultural Fest**, learn hands-on Figma at the **UI/UX Design Masterclass**, or join the **Inter-College Cricket Cup**. What type of activity sounds fun to you?";
        suggestedQueries = ['Tell me about Rangmanch', 'Tell me about UI/UX Workshop', 'Show Cricket Cup'];
        referencedEventIds = ['sample-ai-hackathon', 'sample-rangmanch', 'sample-ui-ux-design', 'sample-cricket-cup'];
      } else if (isGreeting) {
        answer = "Hello there! 👋 Great to chat with you today. How are you doing? Feel free to ask me anything about upcoming events, hackathons, registrations, or just chat!";
        suggestedQueries = ['How was your day?', 'What events are happening this week?', 'Show Technical workshops'];
      } else if (userQuery.includes('hackathon') || userQuery.includes('genesis') || userQuery.includes('technical') || userQuery.includes('ai event')) {
        answer = 'The flagship **AI Hackathon 2026** is scheduled for Sep 15–16 in the Main Auditorium & Innovation Lab! It is a 24-hour sprint focusing on generative AI, intelligent agents, and neural interfaces. Registration is free and open to all students directly on your dashboard.';
        suggestedQueries = ['How do I register for AI Hackathon?', 'What is the hackathon schedule?', 'Are certificates provided?'];
        referencedEventIds = ['sample-ai-hackathon'];
      } else if (userQuery.includes('rangmanch') || userQuery.includes('cultural') || userQuery.includes('dance') || userQuery.includes('music') || userQuery.includes('drama')) {
        answer = 'The **Cultural Fest: Rangmanch** will take place on Sep 20–21 at the Open Air Theatre (OAT)! It features inter-departmental dance, music, drama competitions, and street plays. Entry is completely free.';
        suggestedQueries = ['What competitions are in Rangmanch?', 'Can I register for Rangmanch?', 'Show other events'];
        referencedEventIds = ['sample-rangmanch'];
      } else if (userQuery.includes('design') || userQuery.includes('ui') || userQuery.includes('ux') || userQuery.includes('figma') || userQuery.includes('workshop')) {
        answer = 'The **UI/UX Design Masterclass** is on Sep 25 from 2:00 PM to 6:00 PM in Design Studio Lab 3. It covers hands-on Figma component architecture, micro-interactions, and modern glassmorphic web styling. Entry fee is ₹50.';
        suggestedQueries = ['How do I pay the ₹50 fee?', 'What tools are required?', 'Show all workshops'];
        referencedEventIds = ['sample-ui-ux-design'];
      } else if (userQuery.includes('cricket') || userQuery.includes('sports') || userQuery.includes('cup') || userQuery.includes('tournament')) {
        answer = 'The **Inter-College Cricket Cup** kicks off on Oct 2 at the Sports Ground! It is an annual 20-over knockout tournament between AIML colleges. Free team registration on your dashboard.';
        suggestedQueries = ['What is the match schedule?', 'Who is the sports coordinator?', 'Show all events'];
        referencedEventIds = ['sample-cricket-cup'];
      } else if (userQuery.includes('register') || userQuery.includes('how to register') || userQuery.includes('registration') || userQuery.includes('join')) {
        answer = 'Registering for an event on Arena is simple:\n1. Browse through the events on the Arena board or your dashboard.\n2. Click on the event card to view full venue, itinerary, and coordinator details.\n3. Click **"Register Now"** to confirm your spot.\n\nYou can track and manage all your active registrations under **"My Registrations"** on your dashboard.';
        suggestedQueries = ['What events can I register for?', 'Can I cancel a registration?', 'Are digital certificates provided?'];
        referencedEventIds = ['sample-ai-hackathon', 'sample-rangmanch'];
      } else if (userQuery.includes('certificate') || userQuery.includes('digital certificate')) {
        answer = 'Yes! All participants who attend registered Arena events receive a verified digital certificate. You will be able to view and download your certificates directly from your student dashboard once attendance is confirmed.';
        suggestedQueries = ['How do I view my registrations?', 'Show upcoming events', 'What events are free?'];
      } else if (userQuery.includes('week') || userQuery.includes('upcoming') || userQuery.includes('available') || userQuery.includes('show') || userQuery.includes('events') || userQuery.includes('free')) {
        answer = 'Here are the active approved events upcoming on the Arena board:\n\n• **AI Hackathon 2026** (Technical) — Sep 15–16 | Main Auditorium (Free)\n• **Cultural Fest: Rangmanch** (Cultural) — Sep 20–21 | Open Air Theatre (Free)\n• **UI/UX Design Masterclass** (Workshop) — Sep 25 | Design Studio Lab 3 (₹50)\n• **Inter-College Cricket Cup** (Sports) — Oct 2–5 | Sports Ground (Free)\n\nClick any event card to register!';
        suggestedQueries = ['How do I register for AI Hackathon?', 'Show Technical workshops', 'Are there any fees?'];
        referencedEventIds = ['sample-ai-hackathon', 'sample-rangmanch', 'sample-ui-ux-design', 'sample-cricket-cup'];
      } else {
        answer = `I hear you! As your campus AI companion, I'm here to chat, answer questions, and help you find great hackathons, workshops, and fests around campus. Feel free to tell me what you're interested in or ask about what's going on this week!`;
        suggestedQueries = [
          'What events are happening this week?',
          'Tell me about the AI Hackathon',
          'Show Technical workshops',
        ];
      }

      mockResult = {
        answer,
        suggestedQueries,
        referencedEventIds,
        message: 'Mock chatbot response generated successfully.',
        timestamp: new Date().toISOString(),
      };
    }
    // 2. EMAIL STUDIO: Identified by schema.properties.subject or email prompt
    else if (props.subject || props.html_body || lower.includes('email_campaign_prompt') || lower.includes('email studio')) {
      const extractField = (label, fallback = '') => {
        const regex = new RegExp(`-\\s*${label}:\\s*(.+)`, 'i');
        const match = prompt.match(regex);
        return match ? match[1].trim() : fallback;
      };

      const escapeHtml = (str) =>
        String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

      const emailTypeRaw = extractField('Email Type', 'invitation').toLowerCase();
      const eventTitle = extractField('Event Title', 'AI Genesis Hackathon 2026');
      const eventDate = extractField('Date & Time', 'Upcoming Campus Schedule');
      const eventVenue = extractField('Venue', 'Campus Tech Arena');
      const eventCategory = extractField('Category', 'Technical');
      const eventDesc = extractField(
        'Event Context',
        'Experience live workshops, keynotes, hands-on sessions, and official certification.'
      );
      const emailPurpose = extractField(
        'Specific Purpose/Note',
        'Encourage students across departments to participate and confirm their spot.'
      );
      const callToAction = extractField('Call to Action', 'Register Your Spot Now');
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

      const typeSubjects = {
        invitation: `You're Invited: ${eventTitle} • Arena AIML`,
        announcement: `Just Announced: ${eventTitle} at ${eventVenue}`,
        reminder: `Reminder: ${eventTitle} is Coming Up Soon!`,
        confirmation: `Confirmed: Your Spot for ${eventTitle}`,
        promotional: `Don't Miss Out: ${eventTitle} — Register Today`,
        thank_you: `Thank You for Joining ${eventTitle}!`,
        feedback_request: `Share Your Feedback on ${eventTitle}`,
        cancellation: `Important Schedule Update: ${eventTitle}`,
      };

      const typeHeadings = {
        invitation: `You're Invited to ${eventTitle}`,
        announcement: `Introducing ${eventTitle}`,
        reminder: `Final Call for ${eventTitle}`,
        confirmation: `You're Registered for ${eventTitle}`,
        promotional: `Reserve Your Spot at ${eventTitle}`,
        thank_you: `Thank You for Attending ${eventTitle}`,
        feedback_request: `We'd Love Your Feedback on ${eventTitle}`,
        cancellation: `Schedule Update for ${eventTitle}`,
      };

      const subject = typeSubjects[emailTypeRaw] || `Event Update: ${eventTitle} • Arena AIML`;
      const heading = typeHeadings[emailTypeRaw] || eventTitle;
      const previewText = `${eventCategory} • ${eventDate} at ${eventVenue}. ${callToAction}!`.slice(0, 110);

      const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#FAF9F5;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1A1A1C;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF9F5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E7E4DC;border-radius:24px;overflow:hidden;box-shadow:0 12px 32px rgba(26,26,28,0.06);">
          <!-- Top Brand Banner -->
          <tr>
            <td style="background:linear-gradient(135deg,#1E2B60 0%,#5B47FB 100%);padding:28px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <p style="margin:0;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:rgba(255,255,255,0.78);">
                      AIML ARENA • S.B. JAIN INSTITUTE
                    </p>
                    <h1 style="margin:10px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;color:#FFFFFF;font-weight:700;">
                      ${escapeHtml(heading)}
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:14px;">
                    <span style="display:inline-block;background-color:#C4F135;color:#1A1A1C;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;padding:5px 12px;border-radius:999px;">
                      ${escapeHtml(eventCategory)} • ${escapeHtml(emailTypeRaw.replace('_', ' '))}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#1A1A1C;">
                Hello,
              </p>
              <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:#3F3F46;">
                ${escapeHtml(eventDesc)}
              </p>

              <!-- Event Logistics Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF9F5;border:1px solid #E7E4DC;border-radius:16px;margin-bottom:24px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="padding:4px 0;font-size:12px;font-family:'JetBrains Mono',monospace;color:#71717A;text-transform:uppercase;width:110px;">Date &amp; Time</td>
                        <td style="padding:4px 0;font-size:14px;font-weight:600;color:#1A1A1C;">${escapeHtml(eventDate)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:12px;font-family:'JetBrains Mono',monospace;color:#71717A;text-transform:uppercase;">Venue</td>
                        <td style="padding:4px 0;font-size:14px;font-weight:600;color:#1A1A1C;">${escapeHtml(eventVenue)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:12px;font-family:'JetBrains Mono',monospace;color:#71717A;text-transform:uppercase;">Category</td>
                        <td style="padding:4px 0;font-size:14px;font-weight:600;color:#5B47FB;">${escapeHtml(eventCategory)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Highlights -->
              <p style="margin:0 0 10px 0;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#5B47FB;">
                What to Expect
              </p>
              <ul style="margin:0 0 24px 0;padding-left:18px;font-size:14px;line-height:1.75;color:#3F3F46;">
                <li>${escapeHtml(emailPurpose)}</li>
                <li>Instant QR admission pass in your Arena Student Dashboard</li>
                <li>Official QR-verified S.B. Jain &amp; AURON digital certificates for attendees</li>
              </ul>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 6px 0;">
                <tr>
                  <td align="center" style="background-color:#5B47FB;border-radius:999px;">
                    <a href="${escapeHtml(clientUrl)}/dashboard" target="_blank" style="display:inline-block;padding:14px 30px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;font-family:'Inter',sans-serif;">
                      ${escapeHtml(callToAction)} →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#FAF9F5;border-top:1px solid #E7E4DC;padding:20px 32px;text-align:center;">
              <p style="margin:0 0 4px 0;font-family:'JetBrains Mono',monospace;font-size:11px;color:#52525B;">
                Arena.AIML • S.B. Jain Institute of Technology, Management &amp; Research
              </p>
              <p style="margin:0;font-size:11px;color:#71717A;">
                Sent via Arena AIML Campus Hub • <a href="${escapeHtml(clientUrl)}" style="color:#5B47FB;text-decoration:none;">Open Event Board</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

      mockResult = {
        subject,
        preview_text: previewText,
        html_body: htmlBody,
        plain_text: `${heading}\n\n${eventDesc}\n\nDate & Time: ${eventDate}\nVenue: ${eventVenue}\nCategory: ${eventCategory}\n\nHighlights:\n- ${emailPurpose}\n- Instant QR admission pass in your Arena Student Dashboard\n- Official QR-verified S.B. Jain & AURON digital certificates\n\n${callToAction}: ${clientUrl}/dashboard`,
      };
    }
    // 3. FEEDBACK ANALYSIS: Identified by schema.properties.overall_sentiment
    else if (props.overall_sentiment || props.sentimentScore || props.sentiment_score || lower.includes('feedback_analysis_prompt')) {
      mockResult = {
        overall_sentiment: 'positive',
        sentiment_score: 0.84,
        positive_percentage: 75,
        neutral_percentage: 15,
        negative_percentage: 10,
        positive_themes: ['Engaging speakers', 'Comprehensive hands-on labs', 'Great networking'],
        negative_themes: ['Registration desk queue', 'Audio echo in room 3'],
        neutral_themes: ['Standard schedule pacing', 'Adequate seating'],
        topics: ['AI Workshop', 'Logistics', 'Venue Facilities'],
        complaints: ['Registration took longer than expected during morning rush'],
        suggestions: ['Provide digital fast-track check-in via QR code', 'Record sessions for later viewing'],
        priority_issues: ['Optimize entrance check-in workflow', 'Upgrade room 3 microphone acoustics'],
        summary: 'Attendees expressed high satisfaction with event content and speakers, with minor recommendations to streamline check-in lines and room acoustics.',
      };
    }
    // 4. RECOMMENDATIONS: Identified by schema.properties.explanation or score
    else if (props.explanation || props.score || lower.includes('recommendation_engine')) {
      mockResult = {
        score: 0.94,
        explanation: 'Matches your registered interest in Artificial Intelligence, Workshops, and previous attendance in Technical events.',
        reason: 'Matches your registered interest in Artificial Intelligence, Workshops, and previous attendance in Technical events.',
        highlight_tags: ['AI', 'Workshop', 'Technical'],
        key_signals: ['Category match: Technical', 'Tag overlap: AI, Machine Learning', 'High popularity rating'],
      };
    }
    // 5. EVENT COPY GENERATOR: Identified by schema.properties.short_description
    else if (props.short_description || props.shortDescription || props.highlights || lower.includes('event_description') || lower.includes('event description')) {
      mockResult = {
        short_description: 'An immersive hands-on session on advanced AI architectures, neural networks, and event innovations.',
        long_description: 'Join us for an electrifying deep-dive exploring modern AI engineering, intelligent event systems, and hands-on coding workshops led by industry leaders.',
        highlights: [
          'Live interactive coding labs and practical walkthroughs',
          'Keynote addresses from AI industry specialists',
          'Networking sessions with cross-department peers',
          'Exclusive project showcases and digital certification',
        ],
        social_caption: '🚀 Ready to supercharge your AI skills? Join us at AIML Arena for an unforgettable experience! Register today #AIMLArena #AIInnovation',
        call_to_action: 'Reserve your spot today — seats are limited!',
        hashtags: ['#AIMLArena', '#ArtificialIntelligence', '#TechEvent', '#Hackathon2026'],
        seo_description: 'Explore cutting-edge artificial intelligence, event tech, and industry best practices at AIML Arena.',
      };
    }
    // 6. DEFAULT FALLBACK
    else {
      mockResult = {
        answer: 'I can help you explore upcoming events, register, view schedules, and connect with organisers on Arena AIML.',
        suggestedQueries: ['What events are happening this week?', 'How do I register?', 'Show Technical events'],
        message: 'Mock structured output generated successfully.',
        timestamp: new Date().toISOString(),
      };
    }

    return {
      data: mockResult,
      rawText: JSON.stringify(mockResult),
      usage: { promptTokens: 30, completionTokens: 90, totalTokens: 120 },
      model: 'mock-model-v1',
      provider: this.providerName,
    };
  }

  async generateImage({ prompt, size = '1024x1024', style = 'modern' }) {
    const [width, height] = size.includes('x') ? size.split('x') : [1024, 1024];

    // High quality themed Unsplash event poster images based on style
    const styleImages = {
      cyberpunk: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1024&h=1024&fit=crop&auto=format',
      modern_abstract: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024&h=1024&fit=crop&auto=format',
      minimalist: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=1024&h=1024&fit=crop&auto=format',
      retro: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=1024&h=1024&fit=crop&auto=format',
      vibrant_3d: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=1024&h=1024&fit=crop&auto=format',
      corporate: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1024&h=1024&fit=crop&auto=format',
    };

    const imageUrl = styleImages[style] || styleImages.modern_abstract;

    return {
      imageUrl,
      provider: this.providerName,
      metadata: {
        prompt,
        size,
        style,
        generatedAt: new Date().toISOString(),
        mock: true,
      },
    };
  }
}

module.exports = MockProvider;
