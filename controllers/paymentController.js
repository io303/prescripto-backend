import Razorpay from 'razorpay'
import appointmentModel from '../models/appointmentModel.js'
import crypto from 'crypto'

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
})

// Create Razorpay Order
export const createPaymentOrder = async (req, res) => {
  try {
    const { appointmentId } = req.body
    const appointment = await appointmentModel.findById(appointmentId)

    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
    if (appointment.cancelled) return res.status(400).json({ success: false, message: 'Appointment is cancelled' })
    if (appointment.payment) return res.status(400).json({ success: false, message: 'Already paid' })
    if (appointment.userId !== req.userId) return res.status(401).json({ success: false, message: 'Unauthorized' })

    const options = {
      amount: appointment.amount * 100, // paise mein
      currency: process.env.CURRENCY || 'INR',
      receipt: `receipt_${appointmentId}`,
      notes: { appointmentId },
    }

    const order = await razorpay.orders.create(options)
    res.json({ success: true, order, key: process.env.RAZORPAY_KEY_ID })
  } catch (error) {
    console.error('Create Payment Order Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// Verify Payment Signature
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, appointmentId } = req.body

    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed' })
    }

    await appointmentModel.findByIdAndUpdate(appointmentId, { payment: true })
    res.json({ success: true, message: 'Payment successful!' })
  } catch (error) {
    console.error('Verify Payment Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}
