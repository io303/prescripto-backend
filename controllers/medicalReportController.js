import medicalReportModel from '../models/medicalReportModel.js'
import appointmentModel from '../models/appointmentModel.js'
import puppeteer from 'puppeteer'

export const createMedicalReport = async (req, res) => {
  try {
    const {
      appointmentId, chiefComplaint, diagnosis, symptoms,
      treatment, notes, medicines, admitDate, dischargeDate, visitType,
      consultationFee, medicineCost, otherCharges, followUpDate, followUpNotes,
    } = req.body

    const appointment = await appointmentModel.findById(appointmentId)
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
    if (appointment.docId !== req.doctorId) return res.status(401).json({ success: false, message: 'Unauthorized' })

    const existing = await medicalReportModel.findOne({ appointmentId })
    if (existing) return res.status(400).json({ success: false, message: 'Report already exists for this appointment' })

    const total = (Number(consultationFee) || 0) + (Number(medicineCost) || 0) + (Number(otherCharges) || 0)

    const report = new medicalReportModel({
      appointmentId,
      patientId: appointment.userId,
      doctorId: req.doctorId,
      patientName: appointment.userData.name,
      patientAge: appointment.userData.dob || 'N/A',
      patientGender: appointment.userData.gender || 'N/A',
      patientPhone: appointment.userData.phone || 'N/A',
      doctorName: appointment.docData.name,
      doctorSpeciality: appointment.docData.speciality,
      doctorDegree: appointment.docData.degree,
      admitDate: admitDate || appointment.slotDate.replace(/_/g, '/'),
      dischargeDate, visitType: visitType || 'Outpatient',
      chiefComplaint, diagnosis, symptoms, treatment, notes,
      medicines: medicines || [],
      consultationFee: Number(consultationFee) || appointment.amount,
      medicineCost: Number(medicineCost) || 0,
      otherCharges: Number(otherCharges) || 0,
      totalAmount: total || appointment.amount,
      paymentStatus: appointment.payment ? 'Paid' : 'Pending',
      followUpDate, followUpNotes,
    })

    await report.save()
    res.json({ success: true, message: 'Medical report created!', reportId: report._id })
  } catch (error) {
    console.error('Create Report Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

export const getReportByAppointment = async (req, res) => {
  try {
    const report = await medicalReportModel.findOne({ appointmentId: req.params.appointmentId })
    if (!report) return res.status(404).json({ success: false, message: 'No report found' })
    res.json({ success: true, report })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const getPatientReports = async (req, res) => {
  try {
    const reports = await medicalReportModel.find({ patientId: req.userId }).sort({ createdAt: -1 })
    res.json({ success: true, reports })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const generateReportPDF = async (req, res) => {
  try {
    const report = await medicalReportModel.findById(req.params.reportId)
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' })

    const html = buildReportHTML(report)

    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
    })
    await browser.close()

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=prescripto-report-${req.params.reportId}.pdf`,
      'Content-Length': pdfBuffer.length,
    })
    res.send(pdfBuffer)
  } catch (error) {
    console.error('PDF Error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

const buildReportHTML = (r) => {
  const reportId = r._id.toString().slice(-10).toUpperCase()
  const now = new Date()
  const generatedOn = now.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

  const medicineRows = r.medicines?.length
    ? r.medicines.map((m, i) => `
        <tr style="background:${i % 2 === 0 ? '#fff' : '#f8faff'};">
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;">${i + 1}. ${m.name}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${m.dosage || '-'}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${m.frequency || '-'}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${m.duration || '-'}</td>
        </tr>`).join('')
    : `<tr><td colspan="4" style="padding:14px;text-align:center;color:#9ca3af;font-style:italic;">No medicines prescribed</td></tr>`

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: Arial, sans-serif; font-size:12px; color:#1a1a2e; background:#fff; }

  /* ── TOP HEADER ── */
  .top-header {
    background: linear-gradient(135deg, #1a237e 0%, #1565c0 60%, #0d47a1 100%);
    padding: 0;
  }
  .header-main {
    display: flex; align-items: center; justify-content: space-between;
    padding: 18px 24px 14px;
  }
  .logo-area { display: flex; align-items: center; gap: 14px; }
  .logo-icon {
    width: 54px; height: 54px; background: white; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 26px; font-weight: 900; color: #1565c0;
    border: 3px solid rgba(255,255,255,0.3);
  }
  .logo-text { color: white; }
  .logo-text h1 { font-size: 22px; font-weight: 900; letter-spacing: 0.5px; }
  .logo-text h1 span { color: #90CAF9; }
  .logo-text p { font-size: 11px; opacity: 0.85; margin-top: 2px; }
  .header-contact { text-align: right; color: white; font-size: 11px; line-height: 1.8; }
  .header-contact .phone { font-size: 13px; font-weight: 700; }
  .header-address {
    background: rgba(255,255,255,0.12);
    padding: 7px 24px; font-size: 10.5px; color: rgba(255,255,255,0.9);
    border-top: 1px solid rgba(255,255,255,0.15);
    display: flex; justify-content: space-between; align-items: center;
  }
  .website-tag {
    background: rgba(255,255,255,0.2); padding: 2px 10px;
    border-radius: 10px; font-size: 10px; color: white;
  }

  /* ── PATIENT INFO BAR ── */
  .patient-bar {
    display: flex; gap: 0; border-bottom: 2px solid #1565c0;
    background: #fff;
  }
  .patient-left {
    flex: 1; padding: 16px 20px; border-right: 1px solid #e0e7ff;
  }
  .patient-name { font-size: 18px; font-weight: 800; color: #1a237e; margin-bottom: 6px; }
  .patient-info-row { display: flex; gap: 20px; flex-wrap: wrap; }
  .patient-info-item { font-size: 11.5px; color: #374151; }
  .patient-info-item span { font-weight: 600; color: #1a1a2e; }

  .patient-mid {
    flex: 1.2; padding: 16px 20px; border-right: 1px solid #e0e7ff;
  }
  .sample-label { font-size: 10px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
  .sample-value { font-size: 12px; font-weight: 600; color: #1f2937; margin-bottom: 6px; }
  .ref-by { font-size: 12px; color: #374151; margin-top: 4px; }
  .ref-by span { color: #1565c0; font-weight: 700; }

  .patient-right {
    width: 200px; padding: 14px 16px; background: #f8faff;
  }
  .date-row { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 10.5px; }
  .date-label { color: #6b7280; }
  .date-value { font-weight: 600; color: #1f2937; }
  .report-id-box {
    margin-top: 8px; background: #1565c0; color: white;
    padding: 5px 10px; border-radius: 6px; text-align: center; font-size: 10px; font-weight: 700;
    letter-spacing: 0.5px;
  }

  /* ── REPORT TITLE ── */
  .report-title-bar {
    background: #f0f4ff; border-top: 3px solid #1565c0; border-bottom: 3px solid #1565c0;
    text-align: center; padding: 10px;
  }
  .report-title-bar h2 { font-size: 15px; font-weight: 800; color: #1a237e; letter-spacing: 1px; text-transform: uppercase; }
  .report-title-bar p { font-size: 11px; color: #6b7280; margin-top: 2px; }

  /* ── BODY ── */
  .body { padding: 18px 24px; }

  .section-title {
    font-size: 11px; font-weight: 800; color: #1565c0;
    text-transform: uppercase; letter-spacing: 0.8px;
    border-left: 4px solid #1565c0; padding-left: 8px;
    margin: 16px 0 10px;
  }

  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; }
  .info-row { display: flex; gap: 6px; font-size: 11.5px; padding: 4px 0; border-bottom: 1px dashed #e5e7eb; }
  .info-key { color: #6b7280; min-width: 130px; }
  .info-val { font-weight: 600; color: #1f2937; }

  .diagnosis-box {
    background: linear-gradient(135deg, #eff6ff, #dbeafe);
    border: 2px solid #93c5fd; border-radius: 8px;
    padding: 12px 16px; margin: 10px 0;
  }
  .diagnosis-box .d-label { font-size: 10px; color: #1565c0; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  .diagnosis-box .d-value { font-size: 15px; font-weight: 800; color: #1a237e; margin-top: 3px; }

  .detail-row { margin-bottom: 8px; }
  .detail-row .d-label { font-size: 10px; color: #6b7280; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
  .detail-row .d-value { font-size: 12px; color: #374151; background: #f9fafb; padding: 8px 12px; border-radius: 6px; line-height: 1.6; }

  /* Medicine table */
  .med-table { width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #e0e7ff; border-radius: 8px; overflow: hidden; }
  .med-table thead tr { background: linear-gradient(135deg, #1a237e, #1565c0); }
  .med-table th { padding: 10px 12px; color: white; font-size: 11px; font-weight: 700; text-align: left; text-transform: uppercase; letter-spacing: 0.5px; }
  .med-table th:not(:first-child) { text-align: center; }

  /* Billing */
  .billing-wrap { display: flex; gap: 16px; align-items: flex-start; }
  .billing-table { flex: 1; border: 1px solid #e0e7ff; border-radius: 8px; overflow: hidden; font-size: 12px; }
  .billing-row { display: flex; justify-content: space-between; padding: 8px 14px; border-bottom: 1px solid #f3f4f6; }
  .billing-row:last-child { border-bottom: none; }
  .billing-row.total { background: linear-gradient(135deg, #1a237e, #1565c0); color: white; font-weight: 800; font-size: 14px; }
  .billing-row.total .amt { color: #90CAF9; font-size: 16px; }

  .payment-badge {
    padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700;
    display: inline-block; margin-top: 6px;
  }
  .paid { background: #d1fae5; color: #065f46; }
  .pending { background: #fef3c7; color: #92400e; }

  /* Follow up */
  .followup-box {
    background: #fff7ed; border: 2px solid #fed7aa; border-radius: 8px;
    padding: 12px 16px; margin-top: 12px;
    display: flex; gap: 20px; align-items: flex-start;
  }
  .followup-box .fu-label { font-size: 10px; color: #c2410c; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 3px; }
  .followup-box .fu-value { font-size: 14px; font-weight: 800; color: #c2410c; }

  /* Footer signatures */
  .footer-thanks { text-align: center; font-size: 12px; color: #4b5563; margin: 18px 0 10px; font-style: italic; }
  .end-text { text-align: center; font-size: 11px; color: #6b7280; font-weight: 700; letter-spacing: 2px; margin-bottom: 14px; }
  .signatures { display: flex; justify-content: space-between; padding: 0 20px; margin-bottom: 10px; }
  .sig-box { text-align: center; width: 30%; }
  .sig-line { width: 100%; border-top: 1.5px solid #374151; margin-bottom: 5px; }
  .sig-name { font-size: 12px; font-weight: 800; color: #1a1a2e; }
  .sig-title { font-size: 10px; color: #6b7280; }

  /* Bottom bar */
  .bottom-bar {
    background: linear-gradient(135deg, #1a237e, #1565c0);
    padding: 9px 24px; display: flex; justify-content: space-between; align-items: center;
  }
  .bottom-bar .left { color: rgba(255,255,255,0.85); font-size: 10px; }
  .bottom-bar .right { color: white; font-size: 11px; font-weight: 700; }
  .bottom-bar .gen { color: rgba(255,255,255,0.7); font-size: 10px; }

  .divider { border: none; border-top: 1px solid #e5e7eb; margin: 12px 0; }
  .watermark {
    position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-35deg);
    font-size: 80px; font-weight: 900; color: rgba(21,101,192,0.05);
    pointer-events: none; white-space: nowrap; z-index: 0;
  }
</style>
</head>
<body>

<div class="watermark">PRESCRIPTO</div>

<!-- TOP HEADER -->
<div class="top-header">
  <div class="header-main">
    <div class="logo-area">
      <div class="logo-icon">Rx</div>
      <div class="logo-text">
        <h1>PRESCRIPTO <span>MEDICAL</span></h1>
        <p>Accurate &nbsp;|&nbsp; Caring &nbsp;|&nbsp; Instant</p>
      </div>
    </div>
    <div class="header-contact">
      <div class="phone">📞 +1-800-PRESCRIPTO &nbsp;|&nbsp; +91-98765-43210</div>
      <div>✉️ support@prescripto.com</div>
      <div>🌐 www.prescripto.com</div>
    </div>
  </div>
  <div class="header-address">
    <span>🏥 Prescripto Medical Center, Healthcare Road, Medical Complex, Mumbai - 400001</span>
    <span class="website-tag">www.prescripto.com</span>
  </div>
</div>

<!-- PATIENT INFO BAR -->
<div class="patient-bar">
  <div class="patient-left">
    <div class="patient-name">${r.patientName}</div>
    <div class="patient-info-row">
      <div class="patient-info-item">Age/DOB : <span>${r.patientAge}</span></div>
      <div class="patient-info-item">Sex : <span>${r.patientGender}</span></div>
      <div class="patient-info-item">Phone : <span>${r.patientPhone}</span></div>
    </div>
    <div class="patient-info-row" style="margin-top:5px;">
      <div class="patient-info-item">Visit Type : <span>${r.visitType}</span></div>
      <div class="patient-info-item">Patient ID : <span>${r.patientId.toString().slice(-8).toUpperCase()}</span></div>
    </div>
  </div>

  <div class="patient-mid">
    <div class="sample-label">Admitted / Visit Date</div>
    <div class="sample-value">${r.admitDate}</div>
    ${r.dischargeDate ? `<div class="sample-label">Discharge Date</div><div class="sample-value">${r.dischargeDate}</div>` : ''}
    <div class="ref-by">Treated By: <span>Dr. ${r.doctorName}</span></div>
    <div class="ref-by" style="font-size:11px;color:#6b7280;">${r.doctorDegree} &nbsp;·&nbsp; ${r.doctorSpeciality}</div>
  </div>

  <div class="patient-right">
    <div class="date-row">
      <span class="date-label">Visit Date:</span>
      <span class="date-value">${r.admitDate}</span>
    </div>
    <div class="date-row">
      <span class="date-label">Report Date:</span>
      <span class="date-value">${new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
    </div>
    <div class="date-row">
      <span class="date-label">Payment:</span>
      <span class="date-value">${r.paymentStatus}</span>
    </div>
    <div class="report-id-box">REPORT ID: ${reportId}</div>
  </div>
</div>

<!-- REPORT TITLE -->
<div class="report-title-bar">
  <h2>Medical Consultation Report</h2>
  <p>${r.doctorSpeciality} &nbsp;·&nbsp; ${r.visitType} Visit</p>
</div>

<!-- BODY -->
<div class="body">

  <!-- DIAGNOSIS -->
  <div class="section-title">Diagnosis</div>
  <div class="diagnosis-box">
    <div class="d-label">Primary Diagnosis / Disease</div>
    <div class="d-value">${r.diagnosis}</div>
  </div>

  <!-- CLINICAL DETAILS -->
  <div class="section-title">Clinical Details</div>
  <div class="info-grid">
    <div class="info-row"><span class="info-key">Chief Complaint</span><span class="info-val">${r.chiefComplaint || 'Not specified'}</span></div>
    <div class="info-row"><span class="info-key">Symptoms</span><span class="info-val">${r.symptoms || 'Not specified'}</span></div>
  </div>

  ${r.treatment ? `
  <div class="detail-row" style="margin-top:8px;">
    <div class="d-label">Treatment Given</div>
    <div class="d-value">${r.treatment}</div>
  </div>` : ''}

  ${r.notes ? `
  <div class="detail-row">
    <div class="d-label">Doctor Notes / Observations</div>
    <div class="d-value">${r.notes}</div>
  </div>` : ''}

  <!-- MEDICINES -->
  <div class="section-title">Prescribed Medicines</div>
  <table class="med-table">
    <thead>
      <tr>
        <th>Medicine Name</th>
        <th>Dosage</th>
        <th>Frequency</th>
        <th>Duration</th>
      </tr>
    </thead>
    <tbody>${medicineRows}</tbody>
  </table>

  <!-- BILLING -->
  <div class="section-title">Billing Summary</div>
  <div class="billing-wrap">
    <div class="billing-table">
      <div class="billing-row"><span>Consultation Fee</span><span>Rs. ${r.consultationFee}</span></div>
      <div class="billing-row"><span>Medicine Cost</span><span>Rs. ${r.medicineCost}</span></div>
      <div class="billing-row"><span>Other Charges</span><span>Rs. ${r.otherCharges}</span></div>
      <div class="billing-row total"><span>Total Amount</span><span class="amt">Rs. ${r.totalAmount}</span></div>
      <div class="billing-row"><span>Payment Status</span><span><span class="payment-badge ${r.paymentStatus === 'Paid' ? 'paid' : 'pending'}">${r.paymentStatus === 'Paid' ? '✓ Paid' : '⏳ Pending'}</span></span></div>
    </div>
  </div>

  <!-- FOLLOW UP -->
  ${r.followUpDate ? `
  <div class="section-title">Follow Up</div>
  <div class="followup-box">
    <div>
      <div class="fu-label">Next Appointment Date</div>
      <div class="fu-value">📅 ${r.followUpDate}</div>
    </div>
    ${r.followUpNotes ? `<div><div class="fu-label">Instructions</div><div style="font-size:12px;color:#374151;">${r.followUpNotes}</div></div>` : ''}
  </div>` : ''}

  <hr class="divider" style="margin-top:20px;"/>

  <!-- SIGNATURES -->
  <div class="footer-thanks">Thanks for choosing Prescripto Medical Center</div>
  <div class="end-text">**** End of Report ****</div>

  <div class="signatures">
    <div class="sig-box">
      <div class="sig-line"></div>
      <div class="sig-name">Medical Staff</div>
      <div class="sig-title">(Lab Technician)</div>
    </div>
    <div class="sig-box">
      <div class="sig-line"></div>
      <div class="sig-name">${r.doctorName}</div>
      <div class="sig-title">(${r.doctorDegree})</div>
    </div>
    <div class="sig-box">
      <div class="sig-line"></div>
      <div class="sig-name">Dr. Admin</div>
      <div class="sig-title">(Medical Director)</div>
    </div>
  </div>
</div>

<!-- BOTTOM BAR -->
<div class="bottom-bar">
  <div class="left">To verify report authenticity, contact Prescripto Medical Center</div>
  <div>
    <div class="right">📞 +1-800-PRESCRIPTO</div>
    <div class="gen">Generated on: ${generatedOn} &nbsp;|&nbsp; Page 1 of 1</div>
  </div>
</div>

</body>
</html>`
}
