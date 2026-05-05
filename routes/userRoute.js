import express from 'express'
import {
  sendRegisterOTP, registerUser,
  sendLoginOTP, loginUser,
  directLogin,
  getProfile, updateProfile,
  bookAppointment, listAppointment, cancelAppointment,
} from '../controllers/userController.js'
import {
  sendForgotPasswordOTP,
  verifyForgotPasswordOTP,
  resetPassword,
} from '../controllers/forgotPasswordController.js'
import { createPaymentOrder, verifyPayment } from '../controllers/paymentController.js'
import { authUser } from '../middleware/auth.js'
import upload from '../middleware/multer.js'

const userRouter = express.Router()

// Auth — Sign Up with OTP
userRouter.post('/send-register-otp', sendRegisterOTP)
userRouter.post('/register', registerUser)

// Auth — Login Direct (No OTP)
userRouter.post('/direct-login', directLogin)

// Auth — Login with OTP (kept for reference, not used in UI)
userRouter.post('/send-login-otp', sendLoginOTP)
userRouter.post('/login', loginUser)

// Forgot Password
userRouter.post('/forgot-password-otp', sendForgotPasswordOTP)
userRouter.post('/verify-reset-otp', verifyForgotPasswordOTP)
userRouter.post('/reset-password', resetPassword)

// Profile
userRouter.get('/get-profile', authUser, getProfile)
userRouter.post('/update-profile', upload.single('image'), authUser, updateProfile)

// Appointments
userRouter.post('/book-appointment', authUser, bookAppointment)
userRouter.get('/appointments', authUser, listAppointment)
userRouter.post('/cancel-appointment', authUser, cancelAppointment)

// Payment
userRouter.post('/create-payment-order', authUser, createPaymentOrder)
userRouter.post('/verify-payment', authUser, verifyPayment)

export default userRouter
