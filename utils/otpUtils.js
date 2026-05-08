import nodemailer from 'nodemailer'

const otpStore = {}

export const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString()

export const saveOTP = (key, value) => {
  otpStore[key] = { otp: value, expiresAt: Date.now() + 10 * 60 * 1000 }
}

export const verifyOTPCode = (key, value) => {
  const record = otpStore[key]
  if (!record) return { valid: false, message: 'OTP not found. Please request again.' }
  if (Date.now() > record.expiresAt) {
    delete otpStore[key]
    return { valid: false, message: 'OTP expired. Please request again.' }
  }
  if (record.otp !== value) return { valid: false, message: 'Invalid OTP.' }
  delete otpStore[key]
  return { valid: true }
}

export const sendOTPEmail = async (email, otp, name = 'User', type = 'verify') => {
  const isReset = type === 'reset'

  // Using Brevo SMTP (free - 300 emails/day, works from any server)
  const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 587,
    auth: {
      user: process.env.BREVO_EMAIL,
      pass: process.env.BREVO_SMTP_KEY,
    },
  })

  await transporter.sendMail({
    from: `"Prescripto" <${process.env.BREVO_EMAIL}>`,
    to: email,
    subject: isReset ? 'Prescripto - Password Reset OTP' : 'Prescripto - Email Verification OTP',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #e5e7eb;border-radius:12px;">
        <div style="text-align:center;margin-bottom:24px;">
          <div style="background:#3B82F6;display:inline-block;padding:10px 24px;border-radius:8px;">
            <h2 style="color:white;margin:0;">Prescripto</h2>
          </div>
        </div>
        <h3 style="color:#1f2937;">${isReset ? 'Reset Your Password' : 'Verify Your Email'}</h3>
        <p style="color:#6b7280;">Hello <strong>${name}</strong>,</p>
        <p style="color:#6b7280;">${isReset ? 'Use this OTP to reset your password.' : 'Use this OTP to verify your email and complete registration.'}</p>
        <div style="text-align:center;margin:30px 0;">
          <span style="font-size:42px;font-weight:bold;letter-spacing:12px;color:#3B82F6;background:#EFF6FF;padding:16px 32px;border-radius:12px;display:inline-block;">
            ${otp}
          </span>
        </div>
        <p style="color:#6b7280;font-size:14px;">Valid for <strong>10 minutes</strong>. Do not share.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
        <p style="color:#9ca3af;font-size:12px;text-align:center;">If you did not request this, ignore this email.</p>
      </div>
    `,
  })
}
