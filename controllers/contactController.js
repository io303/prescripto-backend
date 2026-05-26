import { Resend } from 'resend'

export const submitContact = async (req, res) => {
  try {
    const { firstName, lastName, email, message } = req.body

    if (!firstName || !email || !message)
      return res.status(400).json({ success: false, message: 'Please fill all required fields' })

    console.log('Contact form submitted:', { firstName, lastName, email, message })

    // Send email only if RESEND_API_KEY is set
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY)

      // Notify admin
      await resend.emails.send({
        from: 'Prescripto <onboarding@resend.dev>',
        to: [process.env.ADMIN_EMAIL || 'admin@prescripto.com'],
        subject: `New Contact: ${firstName} ${lastName || ''}`,
        html: `
          <div style="font-family:Arial,sans-serif;padding:20px;">
            <h2>New Contact Message</h2>
            <p><strong>Name:</strong> ${firstName} ${lastName || ''}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Message:</strong> ${message}</p>
          </div>
        `,
      })

      // Confirm to user
      await resend.emails.send({
        from: 'Prescripto <onboarding@resend.dev>',
        to: [email],
        subject: 'We received your message — Prescripto',
        html: `
          <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #e5e7eb;border-radius:12px;">
            <div style="background:#3B82F6;padding:16px 24px;border-radius:8px;margin-bottom:24px;">
              <h2 style="color:white;margin:0;">Prescripto</h2>
            </div>
            <h3>Hi ${firstName}! 👋</h3>
            <p style="color:#6b7280;">Thank you for reaching out. We received your message and will get back to you within 24 hours.</p>
            <div style="background:#f9fafb;border-radius:8px;padding:16px;margin:20px 0;">
              <p style="font-weight:bold;">Your message:</p>
              <p style="color:#6b7280;font-style:italic;">"${message}"</p>
            </div>
            <p style="color:#6b7280;">Best regards,<br/><strong>Prescripto Team</strong></p>
          </div>
        `,
      })
    }

    res.json({ success: true, message: 'Message sent! We will get back to you soon.' })
  } catch (error) {
    console.error('Contact Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}
