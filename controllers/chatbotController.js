import Groq from 'groq-sdk'
import doctorModel from '../models/doctorModel.js'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export const chatWithBot = async (req, res) => {
  try {
    const { messages, userInfo } = req.body

    const doctors = await doctorModel.find({ available: true }).select('-password -email')
    const doctorsList = doctors.map(d =>
      `- ${d.name} | ${d.speciality} | ${d.degree} | ${d.experience} | Fee: Rs.${d.fees}`
    ).join('\n')

    const systemPrompt = `You are "Priya", a friendly AI health assistant for Prescripto Medical Center.

Your job:
1. Understand patient symptoms and suggest the right doctor speciality
2. Recommend specific doctors from our available list below
3. Help with appointment scheduling guidance
4. Answer basic health questions

AVAILABLE DOCTORS:
${doctorsList || 'No doctors available currently'}

SPECIALITY GUIDE:
- General physician → Fever, cold, general checkup
- Gynecologist → Women health, pregnancy
- Dermatologist → Skin, hair, acne, rashes
- Pediatricians → Children health (below 18)
- Neurologist → Headaches, migraines, nerve issues
- Gastroenterologist → Stomach, digestion, acidity

BOOKING: Go to "All Doctors" page → Select doctor → Choose slot → Book

USER: ${userInfo ? `Name: ${userInfo.name}` : 'Guest'}

RULES:
- Be warm, empathetic and professional
- Keep responses short and clear (2-3 paragraphs max)
- Never diagnose — only suggest which specialist to see
- For emergencies, advise going to ER immediately
- Respond in same language as user (Hindi or English)`

    // Build messages for Groq — filter out initial assistant greeting
    const chatMessages = messages.filter(m => m.role === 'user' || m.role === 'assistant')

    // Find first user message and start from there
    const firstUserIdx = chatMessages.findIndex(m => m.role === 'user')
    const validMessages = firstUserIdx === -1 ? chatMessages : chatMessages.slice(firstUserIdx)

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        ...validMessages.map(m => ({ role: m.role, content: m.content })),
      ],
      max_tokens: 1024,
      temperature: 0.7,
    })

    const response = completion.choices[0]?.message?.content || 'Sorry, I could not process your request.'
    res.json({ success: true, message: response })

  } catch (error) {
    console.error('Chatbot Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}
