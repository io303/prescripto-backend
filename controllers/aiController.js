import Groq from 'groq-sdk'
import doctorModel from '../models/doctorModel.js'
import fs from 'fs'
import path from 'path'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// ─── 1. Smart Disease Predictor ───────────────────────────────────────────────
export const predictDisease = async (req, res) => {
  try {
    const { symptoms, age, gender, duration } = req.body

    if (!symptoms || symptoms.length === 0)
      return res.status(400).json({ success: false, message: 'Please provide symptoms' })

    const doctors = await doctorModel.find({ available: true }).select('-password -email')
    const doctorsList = doctors.map(d =>
      `- ${d.name} | ${d.speciality} | Fee: Rs.${d.fees} | ID: ${d._id}`
    ).join('\n')

    const prompt = `You are an expert medical AI assistant. Analyze the following patient symptoms and provide a detailed assessment.

PATIENT INFO:
- Age: ${age || 'Not specified'}
- Gender: ${gender || 'Not specified'}
- Symptoms: ${Array.isArray(symptoms) ? symptoms.join(', ') : symptoms}
- Duration: ${duration || 'Not specified'}

AVAILABLE DOCTORS AT PRESCRIPTO:
${doctorsList || 'No doctors listed'}

Please respond in the following JSON format ONLY (no extra text):
{
  "possibleConditions": [
    {
      "name": "Condition name",
      "probability": "High/Medium/Low",
      "description": "Brief description",
      "symptoms_match": ["symptom1", "symptom2"]
    }
  ],
  "recommendedSpeciality": "Speciality name",
  "recommendedDoctors": [
    {
      "name": "Doctor name",
      "speciality": "Speciality",
      "fee": "Fee amount",
      "id": "doctor id"
    }
  ],
  "urgencyLevel": "Emergency/High/Medium/Low",
  "urgencyMessage": "What patient should do",
  "homeRemedies": ["remedy1", "remedy2"],
  "warningSymptoms": ["symptom to watch for"],
  "disclaimer": "Always consult a doctor for proper diagnosis"
}`

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
      temperature: 0.3,
      response_format: { type: 'json_object' },
    })

    const result = JSON.parse(completion.choices[0]?.message?.content || '{}')
    res.json({ success: true, result })

  } catch (error) {
    console.error('Disease Predict Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// ─── 2. Prescription OCR + Analysis ──────────────────────────────────────────
export const analyzePrescription = async (req, res) => {
  try {
    const imageFile = req.file
    if (!imageFile)
      return res.status(400).json({ success: false, message: 'Please upload a prescription image' })

    // Read image and convert to base64
    const imageBuffer = fs.readFileSync(imageFile.path)
    const base64Image = imageBuffer.toString('base64')
    const mimeType = imageFile.mimetype

    // Use Groq vision model
    const completion = await groq.chat.completions.create({
      model: 'llama-4-scout-17b-16e-instruct',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
            {
              type: 'text',
              text: `You are a medical prescription analyzer. Extract and analyze all information from this prescription image.

Respond ONLY in this JSON format (no extra text):
{
  "patientInfo": {
    "name": "patient name or null",
    "age": "age or null",
    "date": "prescription date or null",
    "doctorName": "doctor name or null",
    "hospitalClinic": "hospital/clinic name or null"
  },
  "medicines": [
    {
      "name": "medicine name",
      "genericName": "generic name if known",
      "dosage": "dosage amount",
      "frequency": "how often",
      "duration": "for how long",
      "instructions": "special instructions like after meal etc",
      "purpose": "what this medicine is typically used for",
      "sideEffects": ["common side effect 1", "common side effect 2"],
      "precautions": "important precautions"
    }
  ],
  "diagnosis": "diagnosis mentioned or null",
  "tests": ["test1", "test2"],
  "followUpDate": "follow up date or null",
  "specialInstructions": "any special instructions",
  "totalMedicines": 0,
  "readabilityScore": "Good/Fair/Poor",
  "warnings": ["any drug interactions or warnings"],
  "summary": "brief summary of the prescription"
}`
            }
          ]
        }
      ],
      max_tokens: 2000,
      temperature: 0.1,
    })

    // Clean up uploaded file
    fs.unlinkSync(imageFile.path)

    const result = JSON.parse(completion.choices[0]?.message?.content || '{}')
    res.json({ success: true, result })

  } catch (error) {
    console.error('OCR Error:', error)
    // Clean up file if exists
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path)
    }
    res.status(500).json({ success: false, message: error.message })
  }
}
