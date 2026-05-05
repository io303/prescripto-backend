import validator from 'validator'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { v2 as cloudinary } from 'cloudinary'
import userModel from '../models/userModel.js'
import appointmentModel from '../models/appointmentModel.js'
import doctorModel from '../models/doctorModel.js'
import { generateOTP, saveOTP, verifyOTPCode, sendOTPEmail } from '../utils/otpUtils.js'

// ─── STEP 1: Send OTP for Registration ───────────────────────────────────────
export const sendRegisterOTP = async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'All fields required' })
    if (!validator.isEmail(email))
      return res.status(400).json({ success: false, message: 'Invalid email' })
    if (password.length < 8)
      return res.status(400).json({ success: false, message: 'Password min 8 characters' })

    const exists = await userModel.findOne({ email })
    if (exists)
      return res.status(400).json({ success: false, message: 'Email already registered' })

    const otp = generateOTP()
    saveOTP(email, otp)
    await sendOTPEmail(email, otp, name)

    res.json({ success: true, message: `OTP sent to ${email}` })
  } catch (error) {
    console.error('Send Register OTP Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── STEP 2: Verify OTP & Register ────────────────────────────────────────────
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, otp } = req.body
    if (!otp)
      return res.status(400).json({ success: false, message: 'OTP is required' })

    const result = verifyOTPCode(email, otp)
    if (!result.valid)
      return res.status(400).json({ success: false, message: result.message })

    const hashedPassword = await bcrypt.hash(password, 10)
    const newUser = new userModel({ name, email, password: hashedPassword })
    const user = await newUser.save()

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ success: true, token, message: 'Account created successfully!' })
  } catch (error) {
    console.error('Register Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── STEP 1: Send OTP for Login ───────────────────────────────────────────────
export const sendLoginOTP = async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await userModel.findOne({ email })
    if (!user)
      return res.status(404).json({ success: false, message: 'User not found' })

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const otp = generateOTP()
    saveOTP(email, otp)
    await sendOTPEmail(email, otp, user.name)

    res.json({ success: true, message: `OTP sent to ${email}` })
  } catch (error) {
    console.error('Send Login OTP Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── STEP 2: Verify OTP & Login ───────────────────────────────────────────────
export const loginUser = async (req, res) => {
  try {
    const { email, otp } = req.body
    if (!otp)
      return res.status(400).json({ success: false, message: 'OTP is required' })

    const result = verifyOTPCode(email, otp)
    if (!result.valid)
      return res.status(400).json({ success: false, message: result.message })

    const user = await userModel.findOne({ email })
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ success: true, token })
  } catch (error) {
    console.error('Login Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── Get User Profile ─────────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const userData = await userModel.findById(req.userId).select('-password')
    res.json({ success: true, userData })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── Update User Profile ──────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, address, dob, gender } = req.body
    const imageFile = req.file
    if (!name || !phone || !dob || !gender)
      return res.status(400).json({ success: false, message: 'Data missing' })

    await userModel.findByIdAndUpdate(req.userId, {
      name, phone, address: JSON.parse(address), dob, gender,
    })

    if (imageFile) {
      const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' })
      await userModel.findByIdAndUpdate(req.userId, { image: imageUpload.secure_url })
    }

    res.json({ success: true, message: 'Profile updated successfully' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── Book Appointment ─────────────────────────────────────────────────────────
export const bookAppointment = async (req, res) => {
  try {
    const { docId, slotDate, slotTime } = req.body
    const docData = await doctorModel.findById(docId).select('-password')
    if (!docData.available)
      return res.status(400).json({ success: false, message: 'Doctor not available' })

    let slots_booked = docData.slots_booked
    if (slots_booked[slotDate]) {
      if (slots_booked[slotDate].includes(slotTime))
        return res.status(400).json({ success: false, message: 'Slot not available' })
      else slots_booked[slotDate].push(slotTime)
    } else {
      slots_booked[slotDate] = [slotTime]
    }

    const userData = await userModel.findById(req.userId).select('-password')
    delete docData.slots_booked

    const newAppointment = new appointmentModel({
      userId: req.userId, docId, userData, docData,
      amount: docData.fees, slotTime, slotDate, date: Date.now(),
    })
    await newAppointment.save()
    await doctorModel.findByIdAndUpdate(docId, { slots_booked })
    res.json({ success: true, message: 'Appointment booked successfully' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── List Appointments ────────────────────────────────────────────────────────
export const listAppointment = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({ userId: req.userId })
    res.json({ success: true, appointments })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── Cancel Appointment ───────────────────────────────────────────────────────
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body
    const appointmentData = await appointmentModel.findById(appointmentId)
    if (appointmentData.userId !== req.userId)
      return res.status(401).json({ success: false, message: 'Unauthorized action' })

    await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })

    const { docId, slotDate, slotTime } = appointmentData
    const doctorData = await doctorModel.findById(docId)
    let slots_booked = doctorData.slots_booked
    slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)
    await doctorModel.findByIdAndUpdate(docId, { slots_booked })

    res.json({ success: true, message: 'Appointment cancelled' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── Direct Login (No OTP) ────────────────────────────────────────────────────
export const directLogin = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required' })

    const user = await userModel.findOne({ email })
    if (!user)
      return res.status(404).json({ success: false, message: 'User not found' })

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ success: true, token })
  } catch (error) {
    console.error('Direct Login Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}
