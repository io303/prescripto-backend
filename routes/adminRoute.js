import express from 'express'
import {
  loginAdmin,
  addDoctor,
  allDoctors,
  allAppointments,
  cancelAppointment,
  adminDashboard,
} from '../controllers/adminController.js'
import { authAdmin } from '../middleware/auth.js'
import upload from '../middleware/multer.js'

const adminRouter = express.Router()

adminRouter.post('/login', loginAdmin)
adminRouter.post('/add-doctor', authAdmin, upload.single('image'), addDoctor)
adminRouter.get('/all-doctors', authAdmin, allDoctors)
adminRouter.get('/appointments', authAdmin, allAppointments)
adminRouter.post('/cancel-appointment', authAdmin, cancelAppointment)
adminRouter.get('/dashboard', authAdmin, adminDashboard)

export default adminRouter
