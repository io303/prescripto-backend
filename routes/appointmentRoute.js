import express from 'express'
import appointmentModel from '../models/appointmentModel.js'

const appointmentRouter = express.Router()

// Get single appointment by ID (public endpoint for receipt/details)
appointmentRouter.get('/:id', async (req, res) => {
  try {
    const appointment = await appointmentModel.findById(req.params.id)
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
    res.json({ success: true, appointment })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

export default appointmentRouter
