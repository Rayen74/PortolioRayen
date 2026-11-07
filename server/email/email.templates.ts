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

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

