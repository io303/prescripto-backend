import userModel from '../models/userModel.js'
import bcrypt from 'bcrypt'
import { generateOTP, saveOTP, verifyOTPCode, sendOTPEmail } from '../utils/otpUtils.js'

// Step 1: Send OTP to email for password reset
export const sendForgotPasswordOTP = async (req, res) => {
  try {
    const { email } = req.body
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' })

    const user = await userModel.findOne({ email })
    if (!user) return res.status(404).json({ success: false, message: 'No account found with this email' })

    const otp = generateOTP()
    saveOTP(`reset_${email}`, otp)
    await sendOTPEmail(email, otp, user.name, 'reset')

    res.json({ success: true, message: `Password reset OTP sent to ${email}` })
  } catch (error) {
    console.error('Forgot Password OTP Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// Step 2: Verify OTP
export const verifyForgotPasswordOTP = async (req, res) => {
  try {
    const { email, otp } = req.body
    const result = verifyOTPCode(`reset_${email}`, otp)
    if (!result.valid) return res.status(400).json({ success: false, message: result.message })

    // Save a temporary verified flag
    saveOTP(`verified_${email}`, 'true')
    res.json({ success: true, message: 'OTP verified. You can now reset your password.' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Step 3: Reset Password
export const resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body
    if (!email || !newPassword)
      return res.status(400).json({ success: false, message: 'Email and new password required' })
    if (newPassword.length < 8)
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' })

    // Check verified flag
    const result = verifyOTPCode(`verified_${email}`, 'true')
    if (!result.valid)
      return res.status(400).json({ success: false, message: 'Please verify OTP first' })

    const hashedPassword = await bcrypt.hash(newPassword, 10)
    await userModel.findOneAndUpdate({ email }, { password: hashedPassword })

    res.json({ success: true, message: 'Password reset successfully! Please login.' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}
