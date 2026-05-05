import express from 'express'
import {
  loginDoctor,
  appointmentsDoctor,
  completeAppointment,
  cancelAppointment,
  doctorList,
  changeAvailability,
  doctorProfile,
  updateDoctorProfile,
  doctorDashboard,
} from '../controllers/doctorController.js'
import { authDoctor, authAdmin } from '../middleware/auth.js'

const doctorRouter = express.Router()

doctorRouter.post('/login', loginDoctor)
doctorRouter.get('/list', doctorList)
doctorRouter.post('/change-availability', authAdmin, changeAvailability)
doctorRouter.get('/appointments', authDoctor, appointmentsDoctor)
doctorRouter.post('/complete-appointment', authDoctor, completeAppointment)
doctorRouter.post('/cancel-appointment', authDoctor, cancelAppointment)
doctorRouter.get('/profile', authDoctor, doctorProfile)
doctorRouter.post('/update-profile', authDoctor, updateDoctorProfile)
doctorRouter.get('/dashboard', authDoctor, doctorDashboard)

export default doctorRouter
