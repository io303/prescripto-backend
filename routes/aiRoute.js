import express from 'express'
import { predictDisease, analyzePrescription } from '../controllers/aiController.js'
import upload from '../middleware/multer.js'

const aiRouter = express.Router()

aiRouter.post('/predict-disease', predictDisease)
aiRouter.post('/analyze-prescription', upload.single('prescription'), analyzePrescription)

export default aiRouter
