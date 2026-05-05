import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'

// Doctor Login
export const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body
    const doctor = await doctorModel.findOne({ email })
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' })

    const isMatch = await bcrypt.compare(password, doctor.password)
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const token = jwt.sign({ id: doctor._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ success: true, token })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Get Doctor Appointments
export const appointmentsDoctor = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({ docId: req.doctorId })
    res.json({ success: true, appointments })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Complete Appointment
export const completeAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body
    const appointment = await appointmentModel.findById(appointmentId)
    if (appointment.docId !== req.doctorId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' })
    }
    await appointmentModel.findByIdAndUpdate(appointmentId, { isCompleted: true })
    res.json({ success: true, message: 'Appointment completed' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Cancel Appointment (Doctor)
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body
    const appointment = await appointmentModel.findById(appointmentId)
    if (appointment.docId !== req.doctorId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' })
    }
    await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })
    res.json({ success: true, message: 'Appointment cancelled' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Get All Doctors (public)
export const doctorList = async (req, res) => {
  try {
    const doctors = await doctorModel.find({ available: true }).select('-password -email')
    res.json({ success: true, doctors })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Change Availability
export const changeAvailability = async (req, res) => {
  try {
    const { docId } = req.body
    const docData = await doctorModel.findById(docId)
    await doctorModel.findByIdAndUpdate(docId, { available: !docData.available })
    res.json({ success: true, message: 'Availability changed' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Doctor Profile
export const doctorProfile = async (req, res) => {
  try {
    const profileData = await doctorModel.findById(req.doctorId).select('-password')
    res.json({ success: true, profileData })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Update Doctor Profile
export const updateDoctorProfile = async (req, res) => {
  try {
    const { fees, address, available } = req.body
    await doctorModel.findByIdAndUpdate(req.doctorId, { fees, address, available })
    res.json({ success: true, message: 'Profile updated' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

// Doctor Dashboard
export const doctorDashboard = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({ docId: req.doctorId })
    let earnings = 0
    appointments.forEach(item => {
      if (item.isCompleted || item.payment) earnings += item.amount
    })
    let patients = []
    appointments.forEach(item => {
      if (!patients.includes(item.userId)) patients.push(item.userId)
    })
    const dashData = {
      earnings,
      appointments: appointments.length,
      patients: patients.length,
      latestAppointments: appointments.reverse().slice(0, 5),
    }
    res.json({ success: true, dashData })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}
