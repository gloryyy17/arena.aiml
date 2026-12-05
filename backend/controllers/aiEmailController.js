const aiService = require('../services/ai/AIService');
const emailService = require('../services/email/EmailService');
const AIGeneration = require('../models/AIGeneration');
const EmailCampaign = require('../models/EmailCampaign');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');
const { isDbConnected } = require('../config/db');
const mockStore = require('../config/mockStore');

// In-memory campaign history fallback when DB is disconnected
const mockCampaigns = [];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseCustomEmails = (items) => {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const parsed = [];
  for (const raw of items) {
    const text = typeof raw === 'string' ? raw : raw?.email || '';
    const tokens = text.split(/[\n,;\s]+/).map((t) => t.trim()).filter(Boolean);
    for (const token of tokens) {
      // Support "Name <email@domain>" or raw email
      const match = token.match(/<([^>]+)>/);
      const email = (match ? match[1] : token).trim().toLowerCase();
      if (EMAIL_REGEX.test(email) && !seen.has(email)) {
        seen.add(email);
        parsed.push({ email, name: typeof raw === 'object' ? raw?.name || '' : '' });
      }
    }
  }
  return parsed;
};

// @desc    Generate AI email copy
// @route   POST /api/ai/email/generate
// @access  Private (Faculty, Admin)
const generateEmail = async (req, res, next) => {
  try {
    const {
      emailType,
      eventTitle,
      eventDate,
      eventVenue,
      eventCategory,
      eventDescription,
      recipientType,
      emailPurpose,
      tone,
      callToAction,
      eventId,
    } = req.body;

    if (!eventTitle) {
      return res.status(400).json({ success: false, message: 'Event title is required for email generation.' });
    }

    const generation = await aiService.executeStructuredPrompt(
      'EMAIL_PROMPT',
      {
        emailType: emailType || 'invitation',
        eventTitle,
        eventDate,
        eventVenue,
        eventCategory,
        eventDescription,
        recipientType,
        emailPurpose,
        tone,
        callToAction,
      },
      { temperature: 0.35 }
    );

    // Persist generation record
    // Persist generation record
    let genId = `email-${Date.now()}`;
    try {
      const record = await AIGeneration.create({
        user: req.user._id,
        event: eventId || null,
        generationType: 'email',
        promptName: generation.metadata.promptName,
        promptVersion: generation.metadata.promptVersion,
        provider: generation.metadata.provider,
        model: generation.metadata.model,
        inputParameters: { emailType, eventTitle, recipientType, tone },
        result: generation.data,
        costTokens: generation.metadata.usage || {},
        status: 'success',
      });
      if (record?._id) genId = record._id;
    } catch {
      // In-memory mode
    }

    res.status(200).json({
      success: true,
      data: generation.data,
      metadata: {
        generationId: genId,
        provider: generation.metadata.provider,
        model: generation.metadata.model,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send email campaign to specified recipients
// @route   POST /api/ai/email/send
// @access  Private (Faculty, Admin)
const sendEmailCampaign = async (req, res, next) => {
  try {
    const {
      campaignName,
      subject,
      htmlBody,
      plainText,
      recipientType,
      customRecipients,
      eventId,
      confirmSend,
    } = req.body;

    // Safety rule: Never send without explicit user confirmation
    if (!confirmSend) {
      return res.status(400).json({
        success: false,
        message: 'Explicit user confirmation (confirmSend: true) is required before sending email campaigns.',
      });
    }

    if (!subject || !htmlBody) {
      return res.status(400).json({
        success: false,
        message: 'Subject and HTML body are required.',
      });
    }

    let recipientList = [];
    const parsedCustom = parseCustomEmails(customRecipients);

    if (recipientType === 'custom') {
      if (parsedCustom.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please provide at least one valid email address (e.g. student@sbjit.edu.in).',
        });
      }
      recipientList = parsedCustom;
    } else if (recipientType === 'sbjit_domain') {
      if (isDbConnected()) {
        const sbjitUsers = await User.find({
          email: /@sbjit\.edu\.in$/i,
          isActive: true,
        }).select('name email');
        recipientList = sbjitUsers.map((u) => ({ email: u.email, name: u.name }));
      } else {
        const sbjitUsers = mockStore.listUsers(
          (u) => u.isActive && u.email?.toLowerCase().endsWith('@sbjit.edu.in')
        );
        recipientList = sbjitUsers.map((u) => ({ email: u.email, name: u.name }));
      }
      // Also merge any custom @sbjit.edu.in or extra recipients pasted by admin
      for (const c of parsedCustom) {
        if (!recipientList.some((r) => r.email.toLowerCase() === c.email.toLowerCase())) {
          recipientList.push(c);
        }
      }
      if (recipientList.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No registered @sbjit.edu.in accounts found yet. Add custom @sbjit.edu.in addresses below or choose Custom Email List.',
        });
      }
    } else if (recipientType === 'registered_participants' && eventId) {
      if (isDbConnected()) {
        const registrations = await Registration.find({
          event: eventId,
          registrationStatus: 'confirmed',
        }).populate('student', 'name email');

        recipientList = registrations
          .map((r) => ({ email: r.student?.email, name: r.student?.name }))
          .filter((r) => r.email);
      }
    } else if (recipientType === 'all_students') {
      if (isDbConnected()) {
        const students = await User.find({ role: 'student', isActive: true }).select('name email');
        recipientList = students.map((s) => ({ email: s.email, name: s.name }));
      } else {
        const students = mockStore.listUsers((u) => u.role === 'student' && u.isActive);
        recipientList = students.map((s) => ({ email: s.email, name: s.name }));
      }
    } else if (recipientType === 'faculty') {
      if (isDbConnected()) {
        const faculty = await User.find({ role: 'faculty', isActive: true }).select('name email');
        recipientList = faculty.map((f) => ({ email: f.email, name: f.name }));
      } else {
        const faculty = mockStore.listUsers((u) => u.role === 'faculty' && u.isActive);
        recipientList = faculty.map((f) => ({ email: f.email, name: f.name }));
      }
    } else if (parsedCustom.length > 0) {
      recipientList = parsedCustom;
    }

    // Default fallback recipient if non-custom list is empty (e.g. current user for testing)
    if (recipientList.length === 0) {
      recipientList = [{ email: req.user.email, name: req.user.name }];
    }

    // Create campaign record
    let campaign = {
      _id: `campaign-${Date.now()}`,
      sender: req.user._id,
      name: campaignName || `Campaign: ${subject.slice(0, 40)}`,
      totalRecipients: recipientList.length,
      sentCount: 0,
      status: 'sending',
      createdAt: new Date().toISOString(),
    };

    if (isDbConnected()) {
      try {
        const dbCampaign = await EmailCampaign.create({
          name: campaignName || `Campaign: ${subject.slice(0, 40)}`,
          sender: req.user._id,
          event: eventId || null,
          subject,
          htmlBody,
          plainText: plainText || '',
          recipients: recipientList.map((r) => ({ email: r.email, name: r.name, status: 'pending' })),
          totalRecipients: recipientList.length,
          status: 'sending',
        });
        if (dbCampaign) campaign = dbCampaign;
      } catch {
        // Fallback
      }
    }

    // Execute email dispatch via EmailService
    const dispatchResult = await emailService.sendEmail({
      to: recipientList,
      subject,
      html: htmlBody,
      text: plainText,
      from: process.env.EMAIL_FROM || 'Arena AIML <events@arena.aiml>',
    });

    // Update campaign status
    campaign.status = 'completed';
    campaign.sentCount = dispatchResult.acceptedCount || recipientList.length;
    campaign.failedCount = dispatchResult.rejectedCount || 0;
    campaign.providerMessageId = dispatchResult.messageId || '';
    if (campaign.recipients && Array.isArray(campaign.recipients)) {
      campaign.recipients.forEach((r) => {
        r.status = 'sent';
        r.sentAt = new Date();
      });
    }

    if (campaign.save) {
      try {
        await campaign.save();
      } catch {
        // In-memory mode
      }
    } else {
      mockCampaigns.unshift(campaign);
    }

    res.status(200).json({
      success: true,
      message: dispatchResult.fallbackUsed
        ? `Email campaign "${campaign.name}" delivered to Ethereal preview for ${recipientList.length} recipient(s).`
        : `Email campaign "${campaign.name}" dispatched successfully to ${recipientList.length} recipient(s).`,
      warning: dispatchResult.smtpWarning || null,
      recipients: recipientList.map((r) => r.email),
      campaign: {
        id: campaign._id,
        name: campaign.name,
        totalRecipients: campaign.totalRecipients,
        sentCount: campaign.sentCount,
        status: campaign.status,
        previewUrl: dispatchResult.previewUrl || null,
        fallbackUsed: Boolean(dispatchResult.fallbackUsed),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sent email campaigns
// @route   GET /api/ai/email/campaigns
// @access  Private (Faculty, Admin)
const getCampaigns = async (req, res, next) => {
  try {
    let campaigns = [];
    if (isDbConnected()) {
      try {
        campaigns = await EmailCampaign.find({ sender: req.user._id })
          .populate('event', 'title startDate')
          .sort({ createdAt: -1 })
          .limit(30);
      } catch {
        campaigns = [];
      }
    } else {
      campaigns = mockCampaigns.filter((c) => String(c.sender) === String(req.user._id)).slice(0, 30);
    }

    res.status(200).json({ success: true, count: campaigns.length, campaigns });
  } catch (error) {
    next(error);
  }
};

// @desc    Get SMTP configuration status and optionally verify live SMTP connection
// @route   GET /api/ai/email/status
// @access  Private (Faculty, Admin)
const getEmailStatus = async (req, res, next) => {
  try {
    const shouldVerify = req.query.verify === 'true';
    const status = emailService.getStatus();

    if (!shouldVerify) {
      return res.status(200).json({
        success: true,
        email: status,
      });
    }

    const verification = await emailService.verifySmtp();
    res.status(200).json({
      success: true,
      email: status,
      verification,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generateEmail,
  sendEmailCampaign,
  getCampaigns,
  getEmailStatus,
};
