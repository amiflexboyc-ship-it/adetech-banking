import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

let resend = null;
const getResendClient = () => {
  if (!resend && process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
};

const getSender = () => {
  return process.env.EMAIL_FROM || 'AdeTech Banking <onboarding@resend.dev>';
};

// Send emails through Resend API
const sendEmail = async ({ to, subject, html, text }) => {
  const client = getResendClient();
  if (!client) {
    throw new Error('RESEND_API_KEY is missing from environment variables.');
  }

  try {
    const { data, error } = await client.emails.send({
      from: getSender(),
      to,
      subject,
      html,
      text
    });

    if (error) {
      console.error('[Email Service] Resend error:', error);
      throw new Error(error.message);
    }

    console.log(`[Email Service] Email successfully sent to ${to}`);

    return data;
  } catch (error) {
    console.error('[Email Service] Failed to send email:', error.message);
    throw error;
  }
};

// Reusable AdeTech email template
const buildEmailTemplate = ({ title, preheader, bodyHtml }) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
body {
  margin: 0;
  padding: 0;
  background-color: #050e1a;
  font-family: Arial, sans-serif;
  color: #e2e8f0;
}
.wrapper {
  max-width: 600px;
  margin: 24px auto;
  background-color: #071527;
  border: 1px solid rgba(59,130,246,0.25);
  border-radius: 14px;
  overflow: hidden;
}
.header {
  background: #0a1d36;
  padding: 32px;
  text-align: center;
}
.logo-text {
  font-size: 24px;
  font-weight: 800;
  color: white;
}
.logo-sub {
  font-size: 11px;
  color: #38bdf8;
  margin-top: 5px;
}
.content {
  padding: 36px;
}
.headline {
  font-size: 20px;
  color: white;
}
.paragraph {
  font-size: 15px;
  line-height: 1.6;
  color: #cbd5e1;
}
.otp-card {
  background: #0d2545;
  border: 1px solid rgba(59,130,246,0.35);
  border-radius: 10px;
  padding: 24px;
  text-align: center;
  margin: 28px 0;
}
.otp-code {
  font-family: monospace;
  font-size: 38px;
  font-weight: 800;
  letter-spacing: 12px;
  color: #38bdf8;
  margin: 12px 0;
}
.otp-expiry {
  font-size: 12px;
  color: #94a3b8;
}
.notice-box {
  background: rgba(30,58,138,0.15);
  border-left: 3px solid #3b82f6;
  padding: 14px;
  font-size: 13px;
  color: #93c5fd;
}
.footer {
  background: #040c17;
  padding: 24px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}
</style>
</head>
<body>
<div style="display:none">${preheader || title}</div>
<div class="wrapper">
  <div class="header">
    <div class="logo-text">AdeTech Bank</div>
    <div class="logo-sub">Digital Banking</div>
  </div>
  <div class="content">
    ${bodyHtml}
  </div>
  <div class="footer">
    <div>AdeTech Banking Customer Support</div>
    <div>amiflexboyc@gmail.com | 09077108987</div>
    <p>Never share your verification codes with anyone.</p>
  </div>
</div>
</body>
</html>
`.trim();
};

// Reusable OTP email
const sendOTPEmail = async ({ email, name, otp, title, heading, message, subject }) => {
  const recipient = name || 'Valued Customer';

  const bodyHtml = `
    <h2 class="headline">${heading}</h2>
    <p class="paragraph">Hello ${recipient},</p>
    <p class="paragraph">${message}</p>

    <div class="otp-card">
      <div>YOUR SECURITY CODE</div>
      <div class="otp-code">${otp}</div>
      <div class="otp-expiry">Valid for 10 minutes</div>
    </div>

    <div class="notice-box">
      Never share this code with anyone.
      If you did not request this code, please ignore this email.
    </div>
  `;

  const html = buildEmailTemplate({
    title,
    preheader: 'Your AdeTech security verification code.',
    bodyHtml
  });

  const text = `${heading}\n\nHello ${recipient},\n\n${message}\n\nYour verification code is: ${otp}\n\nThis code expires in 10 minutes. Never share it with anyone.`;

  return sendEmail({
    to: email,
    subject,
    html,
    text
  });
};

export const emailService = {

  // Registration verification OTP
  sendVerificationOTP: async (email, name, otp) => {
    return sendOTPEmail({
      email,
      name,
      otp,
      title: 'AdeTech Email Verification',
      heading: 'Email Verification Code',
      message: 'Thank you for choosing AdeTech Banking. Use the code below to verify your email address.',
      subject: 'AdeTech Banking - Email Verification Code'
    });
  },

  // Transfer authorization OTP
  sendTransferOTP: async (email, name, otp, amount, recipientName) => {
    return sendOTPEmail({
      email,
      name,
      otp,
      title: 'AdeTech Transfer Authorization',
      heading: 'Transfer Authorization Code',
      message: `A transfer of ₦${Number(amount).toLocaleString('en-NG')} to ${recipientName} was requested. Use the code below to authorize it.`,
      subject: 'AdeTech Banking - Transfer Authorization'
    });
  },

  // Welcome email after successful verification
  sendWelcomeEmail: async (email, name, accountNumber) => {
    const recipient = name || 'Valued Customer';

    const bodyHtml = `
      <h2 class="headline">Welcome to AdeTech Banking!</h2>
      <p class="paragraph">Dear ${recipient},</p>
      <p class="paragraph">
        Your email has been verified successfully.
        Thank you for choosing AdeTech Banking.
      </p>
      <div class="otp-card">
        <div>YOUR ACCOUNT NUMBER</div>
        <div style="font-size:26px;color:#38bdf8;margin:15px;">
          ${accountNumber || 'Not available'}
        </div>
      </div>
    `;

    const html = buildEmailTemplate({
      title: 'Welcome to AdeTech Banking',
      preheader: 'Your email verification was successful.',
      bodyHtml
    });

    return sendEmail({
      to: email,
      subject: 'Welcome to AdeTech Banking',
      html,
      text: `Welcome to AdeTech Banking, ${recipient}. Your email has been verified successfully. Account number: ${accountNumber || 'Not available'}.`
    });
  },

  // Password reset OTP
  sendPasswordResetOTP: async (email, name, otp) => {
    return sendOTPEmail({
      email,
      name,
      otp,
      title: 'AdeTech Password Reset',
      heading: 'Password Reset Code',
      message: 'We received a request to reset your AdeTech Banking password. Use the code below to continue.',
      subject: 'AdeTech Banking - Password Reset Code'
    });
  },

  // Transaction notification
  sendTransactionAlert: async (email, name, txn) => {
    const recipient = name || 'Customer';
    const isCredit = txn.type === 'credit';
    const typeLabel = isCredit ? 'CREDIT ALERT' : 'DEBIT ALERT';

    const bodyHtml = `
      <h2 class="headline">${typeLabel}</h2>
      <p class="paragraph">Hello ${recipient},</p>

      <div class="otp-card">
        <div>TRANSACTION AMOUNT</div>
        <div style="font-size:30px;color:#38bdf8;margin:15px;">
          ${isCredit ? '+' : '-'}₦${Number(txn.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
        </div>
        <p>Reference: ${txn.reference}</p>
        <p>${txn.description || 'Electronic Transaction'}</p>
      </div>
    `;

    const html = buildEmailTemplate({
      title: `AdeTech Banking - ${typeLabel}`,
      preheader: `${typeLabel}: ₦${txn.amount}`,
      bodyHtml
    });

    return sendEmail({
      to: email,
      subject: `AdeTech Banking - ${typeLabel}`,
      html,
      text: `${typeLabel}\nAmount: ₦${txn.amount}\nReference: ${txn.reference}\nDescription: ${txn.description || 'Electronic Transaction'}`
    });
  },

  // Custom email
  sendCustomMail: async ({ to, subject, html, text }) => {
    return sendEmail({
      to,
      subject,
      html,
      text
    });
  }
};

export default emailService;