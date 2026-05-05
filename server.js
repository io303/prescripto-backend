import express from 'express'
import cors from 'cors'
import http from 'http'
import 'dotenv/config'
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import { initSocket } from './config/socket.js'
import userRouter from './routes/userRoute.js'
import doctorRouter from './routes/doctorRoute.js'
import adminRouter from './routes/adminRoute.js'
import appointmentRouter from './routes/appointmentRoute.js'
import reportRouter from './routes/reportRoute.js'
import chatRouter from './routes/chatRoute.js'
import aiRouter from './routes/aiRoute.js'

const app = express()
const server = http.createServer(app)
const port = process.env.PORT || 4000

connectDB()
connectCloudinary()
initSocket(server)

// CORS — allow frontend URLs
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL, // set this on Render
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
}))

app.use(express.json())

app.use('/api/user', userRouter)
app.use('/api/admin', adminRouter)
app.use('/api/doctor', doctorRouter)
app.use('/api/appointment', appointmentRouter)
app.use('/api/report', reportRouter)
app.use('/api/chat', chatRouter)
app.use('/api/ai', aiRouter)

app.get('/', (req, res) => res.send('Prescripto API is running ✅'))

app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ success: false, message: 'Internal Server Error' })
})

server.listen(port, () => console.log(`Server running on port ${port}`))
