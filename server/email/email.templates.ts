export function generateNotificationEmailHtml(data: {
  name: string;
  email: string;
  scope?: string;
  message: string;
  ipAddress?: string;
}): string {
  const scopeBadge = data.scope
    ? `<span style="background-color: #06b6d4; color: #070c1b; padding: 4px 10px; border-radius: 9999px; font-weight: bold; font-size: 12px; font-family: monospace;">${escapeHtml(data.scope)}</span>`
    : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #070c1b; color: #f1f5f9; margin: 0; padding: 24px; }
    .card { background-color: #0d1527; border: 1px solid #1e293b; border-radius: 12px; max-width: 600px; margin: 0 auto; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    .header { background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%); padding: 24px; color: #ffffff; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 4px 0 0; font-size: 13px; opacity: 0.9; }
    .body { padding: 24px; }
    .info-row { display: flex; margin-bottom: 12px; font-size: 14px; }
    .label { color: #94a3b8; width: 90px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; font-family: monospace; }
    .value { color: #f8fafc; font-weight: 500; }
    .message-box { background-color: #070c1b; border: 1px solid #1e293b; border-radius: 8px; padding: 16px; margin-top: 16px; font-size: 14px; line-height: 1.6; color: #e2e8f0; white-space: pre-wrap; }
    .footer { padding: 16px 24px; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b; text-align: center; font-family: monospace; }
    .btn { display: inline-block; background-color: #06b6d4; color: #070c1b; font-weight: bold; text-decoration: none; padding: 10px 20px; border-radius: 6px; margin-top: 20px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>🚀 New Portfolio Inquiry</h1>
      <p>A visitor submitted a message through your portfolio contact form.</p>
    </div>
    <div class="body">
      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 6px; font-size: 12px; color: #94a3b8; font-family: monospace;">SENDER NAME</p>
        <p style="margin: 0; font-size: 16px; font-weight: bold; color: #ffffff;">${escapeHtml(data.name)}</p>
      </div>

      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 6px; font-size: 12px; color: #94a3b8; font-family: monospace;">EMAIL ADDRESS</p>
        <p style="margin: 0; font-size: 15px; color: #38bdf8;"><a href="mailto:${escapeHtml(data.email)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(data.email)}</a></p>
      </div>

      ${data.scope ? `
      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 6px; font-size: 12px; color: #94a3b8; font-family: monospace;">PROJECT DOMAIN</p>
        <p style="margin: 0;">${scopeBadge}</p>
      </div>` : ''}

      <div>
        <p style="margin: 0 0 6px; font-size: 12px; color: #94a3b8; font-family: monospace;">MESSAGE</p>
        <div class="message-box">${escapeHtml(data.message)}</div>
      </div>

      <div style="text-align: center; margin-top: 24px;">
        <a href="mailto:${escapeHtml(data.email)}?subject=Re: Portfolio Inquiry" class="btn">Reply Directly via Email</a>
      </div>
    </div>
    <div class="footer">
      Sent from Rayen Chaaben Portfolio Platform${data.ipAddress ? ` • IP: ${escapeHtml(data.ipAddress)}` : ''}
    </div>
  </div>
</body>
</html>
  `;
}

export function generateConfirmationEmailHtml(name: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #070c1b; color: #f1f5f9; margin: 0; padding: 24px; }
    .card { background-color: #0d1527; border: 1px solid #1e293b; border-radius: 12px; max-width: 600px; margin: 0 auto; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    .header { background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%); padding: 24px; color: #ffffff; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 800; }
    .body { padding: 24px; font-size: 14px; line-height: 1.6; color: #e2e8f0; }
    .footer { padding: 16px 24px; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>Thank you for reaching out, ${escapeHtml(name)}!</h1>
    </div>
    <div class="body">
      <p>I have received your message through my portfolio. Thank you for your interest!</p>
      <p>I will review your inquiry and get back to you within <strong>24 hours</strong>.</p>
      <p style="margin-top: 24px;">Best regards,<br><strong style="color: #38bdf8;">Rayen Chaaben</strong><br><span style="font-size: 12px; color: #94a3b8;">AI Full-Stack Developer</span></p>
    </div>
    <div class="footer">
      Rayen Chaaben • Sfax, Tunisia • rayenchaaben0704@gmail.com
    </div>
  </div>
</body>
</html>
  `;
}

export function generateOtpEmailHtml(otp: string, expiresInMinutes: number = 5): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #04060f; color: #f1f5f9; margin: 0; padding: 24px; }
    .card { background-color: #070c1b; border: 1px solid #1e293b; border-radius: 16px; max-width: 520px; margin: 0 auto; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
    .header { background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%); padding: 28px; color: #ffffff; text-align: center; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.95; font-family: monospace; }
    .body { padding: 32px 28px; text-align: center; }
    .notice { font-size: 14px; color: #94a3b8; line-height: 1.5; margin-bottom: 24px; }
    .otp-container { background-color: #04060f; border: 1px solid #06b6d4; border-radius: 12px; padding: 20px; margin: 0 auto 24px auto; max-width: 280px; box-shadow: 0 0 25px rgba(6, 182, 212, 0.2); }
    .otp-code { font-family: 'Courier New', Courier, monospace; font-size: 38px; font-weight: 800; letter-spacing: 8px; color: #00ffaa; text-align: center; }
    .expiry { font-size: 12px; color: #64748b; font-family: monospace; margin-bottom: 24px; }
    .warning { background-color: #0d1527; border-left: 3px solid #f59e0b; padding: 12px 16px; border-radius: 6px; font-size: 12px; color: #cbd5e1; text-align: left; line-height: 1.5; }
    .footer { padding: 16px 28px; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b; text-align: center; font-family: monospace; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>🛡️ AETHER Control Gateway</h1>
      <p>TWO-STEP VERIFICATION CODE</p>
    </div>
    <div class="body">
      <p class="notice">A login attempt was initiated for your portfolio CMS administration portal. Enter the verification code below to authorize your session:</p>
      
      <div class="otp-container">
        <div class="otp-code">${escapeHtml(otp)}</div>
      </div>

      <p class="expiry">⏱️ Code expires in <strong>${expiresInMinutes} minutes</strong>.</p>

      <div class="warning">
        <strong>Security Notice:</strong> Never share this code with anyone. If you did not initiate this login attempt, please change your master password immediately.
      </div>
    </div>
    <div class="footer">
      Rayen Chaaben Portfolio Platform • Automated Security Transmission
    </div>
  </div>
</body>
</html>
  `;
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

