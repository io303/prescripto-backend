import express from 'express'
import {
  createMedicalReport,
  getReportByAppointment,
  getPatientReports,
  generateReportPDF,
} from '../controllers/medicalReportController.js'
import { authUser, authDoctor } from '../middleware/auth.js'

const reportRouter = express.Router()

// Doctor creates report
reportRouter.post('/create', authDoctor, createMedicalReport)

// Get report by appointment ID (doctor or patient)
reportRouter.get('/appointment/:appointmentId', getReportByAppointment)

// Get all reports for logged-in patient
reportRouter.get('/my-reports', authUser, getPatientReports)

// Generate PDF
reportRouter.get('/pdf/:reportId', generateReportPDF)

export default reportRouter
