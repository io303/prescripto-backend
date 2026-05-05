import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import validator from 'validator'
import { v2 as cloudinary } from 'cloudinary'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
import userModel from '../models/userModel.js'

// Admin Login
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body
    if (email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }
    const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '1d' })
    res.json({ success: true, token })
  } catch (error) {
    console.error('Admin login error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// Add Doctor
export const addDoctor = async (req, res) => {
  try {
    const { name, email, password, speciality, degree, experience, about, fees, address } = req.body
    const imageFile = req.file

    console.log('Add Doctor Body:', req.body)
    console.log('Image File:', imageFile)

    if (!name || !email || !password || !speciality || !degree || !experience || !about || !fees || !address) {
      return res.status(400).json({ success: false, message: 'Missing required details' })
    }

    if (!imageFile) {
      return res.status(400).json({ success: false, message: 'Doctor profile image is required' })
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' })
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' })
    }

    const existingDoctor = await doctorModel.findOne({ email })
    if (existingDoctor) {
      return res.status(400).json({ success: false, message: 'Doctor with this email already exists' })
    }

    console.log('Uploading to Cloudinary...')
    const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' })
    console.log('Cloudinary success:', imageUpload.secure_url)

    const hashedPassword = await bcrypt.hash(password, 10)

    const doctorData = {
      name, email,
      password: hashedPassword,
      image: imageUpload.secure_url,
      speciality, degree, experience, about,
      fees: Number(fees),
      address: JSON.parse(address),
      date: Date.now(),
    }

    const newDoctor = new doctorModel(doctorData)
    await newDoctor.save()

    res.json({ success: true, message: 'Doctor added successfully' })
  } catch (error) {
    console.error('Add Doctor Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// Get All Doctors (admin)
export const allDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select('-password')
    res.json({ success: true, doctors })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Get All Appointments
export const allAppointments = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({})
    res.json({ success: true, appointments })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Cancel Appointment (Admin)
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body
    const appointmentData = await appointmentModel.findById(appointmentId)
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

// Admin Dashboard Stats
export const adminDashboard = async (req, res) => {
  try {
    const doctors = await doctorModel.find({})
    const users = await userModel.find({})
    const appointments = await appointmentModel.find({})

    const dashData = {
      doctors: doctors.length,
      appointments: appointments.length,
      patients: users.length,
      latestAppointments: appointments.reverse().slice(0, 5),
    }
    res.json({ success: true, dashData })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}
