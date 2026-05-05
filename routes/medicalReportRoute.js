import express from 'express'
import {
  createMedicalReport,
  updateMedicalReport,
  getReportByAppointment,
  getPatientReports,
  getDoctorReports,
  getReportPDFData,
} from '../controllers/medicalReportController.js'
import { authUser, authDoctor } from '../middleware/auth.js'

const reportRouter = express.Router()

// Doctor routes
reportRouter.post('/create', authDoctor, createMedicalReport)
reportRouter.put('/update/:reportId', authDoctor, updateMedicalReport)
reportRouter.get('/doctor-reports', authDoctor, getDoctorReports)

// Patient routes
reportRouter.get('/my-reports', authUser, getPatientReports)

// Shared (doctor or patient)
reportRouter.get('/appointment/:appointmentId', getReportByAppointment)
reportRouter.get('/:reportId', getReportPDFData)

export default reportRouter
