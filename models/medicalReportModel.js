import mongoose from 'mongoose'

const medicineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  frequency: { type: String, required: true },
  duration: { type: String, required: true },
  instructions: { type: String, default: '' },
})

const medicalReportSchema = new mongoose.Schema({
  appointmentId: { type: String, required: true, unique: true },
  patientId: { type: String, required: true },
  doctorId: { type: String, required: true },
  patientName: { type: String, required: true },
  patientAge: { type: String, default: '' },
  patientGender: { type: String, default: '' },
  patientPhone: { type: String, default: '' },
  patientAddress: { type: String, default: '' },
  doctorName: { type: String, required: true },
  doctorSpeciality: { type: String, required: true },
  doctorDegree: { type: String, default: '' },
  admitDate: { type: String, required: true },
  dischargeDate: { type: String, default: '' },
  slotDate: { type: String, required: true },
  slotTime: { type: String, required: true },
  chiefComplaint: { type: String, required: true },
  diagnosis: { type: String, required: true },
  symptoms: { type: String, default: '' },
  treatment: { type: String, default: '' },
  notes: { type: String, default: '' },
  medicines: [medicineSchema],
  bloodPressure: { type: String, default: '' },
  temperature: { type: String, default: '' },
  pulse: { type: String, default: '' },
  weight: { type: String, default: '' },
  consultationFee: { type: Number, default: 0 },
  medicineCharges: { type: Number, default: 0 },
  otherCharges: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  paymentStatus: { type: String, default: 'Paid' },
  reportNumber: { type: String, unique: true },
}, { timestamps: true })

medicalReportSchema.pre('save', async function (next) {
  if (!this.reportNumber) {
    const count = await mongoose.model('medicalreport').countDocuments()
    this.reportNumber = `RPT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`
  }
  next()
})

const medicalReportModel = mongoose.models.medicalreport ||
  mongoose.model('medicalreport', medicalReportSchema)

export default medicalReportModel
