/**
 * LocalFix Official Email Delivery Service
 *
 * Professional transactional email sender with Gmail SMTP & custom provider support.
 * All credentials are read securely from environment variables.
 */

const nodemailer = require('nodemailer');

/**
 * Resolve effective SMTP configuration
 */
function getSmtpConfig() {
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
  const rawPass = process.env.SMTP_APP_PASSWORD || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
  const pass = rawPass.replace(/\s+/g, ''); // Strip any accidental spaces from Google App Password
  let host = (process.env.SMTP_HOST || '').trim();
  let port = Number(process.env.SMTP_PORT) || 0;
  let secure = process.env.SMTP_SECURE === 'true';

  const isGmail = user.toLowerCase().endsWith('@gmail.com') || host.includes('gmail');
  if (isGmail && !host) {
    host = 'smtp.gmail.com';
    port = port || 465;
    secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
  }

  return { user, pass, host, port: port || 587, secure, isGmail };
}

/**
 * Generate Clean, Professional Transactional HTML Template for LocalFix
 */
function generateOtpEmailHtml({ otp, expiryMinutes = 5 }) {
  const cleanOtp = String(otp || '').trim().padStart(6, '0');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your LocalFix verification code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);">
          <!-- Header -->
          <tr>
            <td style="padding: 24px 32px 20px 32px; border-bottom: 1px solid #f1f5f9;">
              <span style="font-size: 22px; font-weight: 700; color: #0f172a; letter-spacing: -0.5px;">Local<span style="color: #0284c7;">Fix</span></span>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding: 32px 32px 24px 32px;">
              <h1 style="font-size: 18px; font-weight: 600; color: #0f172a; margin: 0 0 14px 0; line-height: 1.4;">Your verification code</h1>
              <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 20px 0;">
                Use the following 6-digit code to complete your verification on LocalFix:
              </p>
              
              <!-- 6-digit Code Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 0 0 20px 0;">
                <tr>
                  <td align="center" style="background-color: #f1f5f9; border-radius: 6px; padding: 18px 24px;">
                    <span style="font-family: SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #0f172a; display: inline-block; padding-left: 8px;">${cleanOtp}</span>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 0 0 16px 0;">
                This code expires in <strong>${expiryMinutes} minutes</strong>.
              </p>
              
              <div style="background-color: #fefce8; border-left: 3px solid #eab308; padding: 12px 14px; border-radius: 4px; margin: 0 0 16px 0;">
                <p style="font-size: 13px; color: #854d0e; line-height: 1.5; margin: 0;">
                  <strong>Security warning:</strong> Never share this code with anyone. LocalFix staff will never ask you for your verification code.
                </p>
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 18px 32px; background-color: #f8fafc; border-top: 1px solid #f1f5f9;">
              <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0 0 6px 0;">
                This is an automated account-security email from LocalFix. If you did not request this code, no action is needed.
              </p>
              <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0;">
                Questions or support? Contact our official team at <a href="mailto:fixxlocal@gmail.com" style="color: #0284c7; text-decoration: none;">fixxlocal@gmail.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Generate Plain-Text Fallback
 */
function generateOtpPlainText({ otp, expiryMinutes = 5 }) {
  const cleanOtp = String(otp || '').trim().padStart(6, '0');
  return `LocalFix Verification Code

Your verification code is: ${cleanOtp}

This code expires in ${expiryMinutes} minutes.

Security warning: Never share this code with anyone. LocalFix will never ask you for your code.

Questions or support? Contact us at fixxlocal@gmail.com

This is an automated account-security email from LocalFix.`;
}

/**
 * Build Nodemailer Transporter with explicit timeouts and IPv4 forcing
 * to prevent cloud hosts from hanging indefinitely on blocked SMTP ports.
 */
function createSmtpTransporter() {
  const { user, pass, host, port, secure, isGmail } = getSmtpConfig();
  if (!user || !pass) return null;

  const timeoutOpts = {
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    family: 4,
  };

  if (isGmail && host === 'smtp.gmail.com' && port === 465) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
      ...timeoutOpts,
    });
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    ...timeoutOpts,
  });
}

/**
 * Resolve sender name & email safely
 */
function resolveSenderInfo() {
  const { user } = getSmtpConfig();
  const rawFrom = (process.env.EMAIL_FROM || '').trim();
  const match = rawFrom.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || 'LocalFix').trim(),
      email: (user || match[2]).trim(),
    };
  }
  return {
    name: 'LocalFix',
    email: (user || rawFrom || 'fixxlocal@gmail.com').trim(),
  };
}

/**
 * Send email using SMTP
 */
async function sendViaSmtp({ to, subject, html, text }) {
  const { name, email: senderEmail } = resolveSenderInfo();
  const transporter = createSmtpTransporter();
  if (!transporter) return false;

  // Ensure From matches authenticated address to avoid spam rejection
  const senderAddress = `"${name}" <${senderEmail}>`;

  const mailOptions = {
    from: senderAddress,
    to,
    subject,
    text,
    html,
    replyTo: senderEmail,
    headers: {
      'X-Priority': '1',
      'X-Auto-Response-Suppress': 'OOF, AutoReply',
    },
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return { provider: 'gmail', messageId: info.messageId };
  } catch (err) {
    if (err.code === 'EAUTH' || (err.response && err.response.includes('535'))) {
      const customErr = new Error(
        'Gmail authentication failed. Verify that 2-Step Verification is enabled and you are using a 16-character Google App Password in SMTP_APP_PASSWORD.'
      );
      customErr.code = 'SMTP_AUTH_FAILED';
      throw customErr;
    }
    if (['ETIMEDOUT', 'ECONNREFUSED', 'ESOCKET', 'ENETUNREACH', 'ECONNRESET'].includes(err.code) || /timeout/i.test(err.message)) {
      const timeoutErr = new Error(
        'SMTP connection timed out or was blocked by the hosting network. Configure BREVO_API_KEY or RESEND_API_KEY (HTTPS port 443) for cloud email delivery.'
      );
      timeoutErr.code = 'SMTP_TIMEOUT_OR_BLOCKED';
      throw timeoutErr;
    }
    throw err;
  }
}

/**
 * Send email via Brevo HTTP REST API (HTTPS Port 443 — bypasses SMTP port blocks)
 */
async function sendViaBrevo({ to, subject, html, text }) {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  if (!apiKey) return false;

  const sender = resolveSenderInfo();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: to }],
        replyTo: { email: sender.email, name: sender.name },
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(
        res.status === 401
          ? 'Brevo API authentication failed. Please verify BREVO_API_KEY in environment variables.'
          : data.message || `Brevo delivery failed with status ${res.status}`
      );
      err.code = res.status === 401 ? 'EMAIL_AUTH_FAILED' : 'EMAIL_DELIVERY_FAILED';
      throw err;
    }
    return { provider: 'brevo', messageId: data.messageId };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Brevo email API request timed out.');
      timeoutErr.code = 'EMAIL_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Send email via Resend HTTP REST API (HTTPS Port 443 — bypasses SMTP port blocks)
 */
async function sendViaResend({ to, subject, html, text }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;

  const sender = resolveSenderInfo();
  const fromHeader = process.env.RESEND_FROM || process.env.EMAIL_FROM || `"${sender.name}" <${sender.email}>`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(
        res.status === 401 || res.status === 403
          ? (data.message || 'Resend API authentication or sender domain verification failed. Check RESEND_API_KEY and RESEND_FROM.')
          : data.message || `Resend delivery failed with status ${res.status}`
      );
      err.code = res.status === 401 ? 'EMAIL_AUTH_FAILED' : 'EMAIL_DELIVERY_FAILED';
      throw err;
    }
    return { provider: 'resend', id: data.id };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Resend email API request timed out.');
      timeoutErr.code = 'EMAIL_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Main sendOtpEmail dispatcher
 * - Prioritizes HTTPS Email APIs (Brevo / Resend over Port 443) whenever configured,
 *   bypassing cloud hosts (such as Render Free Tier) that block outbound SMTP ports 25/465/587.
 * - Falls back to SMTP only if no HTTPS API provider is configured (e.g. local dev).
 */
async function sendOtpEmail({ email, otp, expiryMinutes = 5, purpose = 'login' }) {
  const subject = 'Your LocalFix verification code';
  const html = generateOtpEmailHtml({ otp, expiryMinutes });
  const text = generateOtpPlainText({ otp, expiryMinutes });

  const { user, pass } = getSmtpConfig();
  const hasSmtp = Boolean(user && pass);
  const hasBrevo = Boolean((process.env.BREVO_API_KEY || '').trim());
  const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());
  const forcedProvider = (process.env.EMAIL_PROVIDER || '').trim().toLowerCase();

  // Respect explicit EMAIL_PROVIDER override if provided
  if (forcedProvider === 'resend' && hasResend) {
    return await sendViaResend({ to: email, subject, html, text });
  }
  if (forcedProvider === 'brevo' && hasBrevo) {
    return await sendViaBrevo({ to: email, subject, html, text });
  }

  // Always prefer reliable HTTPS REST APIs (Port 443) whenever configured
  if (hasBrevo) {
    try {
      return await sendViaBrevo({ to: email, subject, html, text });
    } catch (brevoErr) {
      if (hasResend) return await sendViaResend({ to: email, subject, html, text });
      throw brevoErr;
    }
  }

  if (hasResend) {
    return await sendViaResend({ to: email, subject, html, text });
  }

  // Local / paid-host SMTP fallback when no HTTPS email API key is present
  if (hasSmtp) {
    return await sendViaSmtp({ to: email, subject, html, text });
  }

  const error = new Error(
    'Email delivery service is not configured. Please add BREVO_API_KEY or RESEND_API_KEY (or SMTP credentials for local dev) to environment variables.'
  );
  error.code = 'EMAIL_NOT_CONFIGURED';
  throw error;
}

async function verifyEmailConfig() {
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  if (brevoKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch('https://api.brevo.com/v3/account', {
        headers: { 'api-key': brevoKey, 'Accept': 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { ok: false, provider: 'brevo', error: data.message || `Brevo API returned status ${res.status}` };
      }
      return { ok: true, provider: 'brevo' };
    } catch (err) {
      return { ok: false, provider: 'brevo', error: err.message };
    } finally {
      clearTimeout(timer);
    }
  }

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    return { ok: true, provider: 'resend' };
  }

  const { user, pass } = getSmtpConfig();
  if (!user || !pass) {
    return { ok: false, error: 'BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials not set in environment.' };
  }
  const transporter = createSmtpTransporter();
  if (!transporter) {
    return { ok: false, error: 'Could not create SMTP transporter.' };
  }
  try {
    await transporter.verify();
    return { ok: true, provider: 'smtp' };
  } catch (err) {
    return { ok: false, provider: 'smtp', error: err.message };
  }
}

module.exports = {
  sendOtpEmail,
  generateOtpEmailHtml,
  generateOtpPlainText,
  getSmtpConfig,
  verifyEmailConfig,
};
