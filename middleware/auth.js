import jwt from 'jsonwebtoken'

// User auth middleware
export const authUser = async (req, res, next) => {
  try {
    const { token } = req.headers
    if (!token) return res.status(401).json({ success: false, message: 'Not Authorized. Login again.' })
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.userId = decoded.id
    next()
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' })
  }
}

// Admin auth middleware
export const authAdmin = async (req, res, next) => {
  try {
    const { atoken } = req.headers
    if (!atoken) return res.status(401).json({ success: false, message: 'Not Authorized. Login again.' })
    const decoded = jwt.verify(atoken, process.env.JWT_SECRET)
    if (decoded.email !== process.env.ADMIN_EMAIL) {
      return res.status(401).json({ success: false, message: 'Not Authorized' })
    }
    next()
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' })
  }
}

// Doctor auth middleware
export const authDoctor = async (req, res, next) => {
  try {
    const { dtoken } = req.headers
    if (!dtoken) return res.status(401).json({ success: false, message: 'Not Authorized. Login again.' })
    const decoded = jwt.verify(dtoken, process.env.JWT_SECRET)
    req.doctorId = decoded.id
    next()
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' })
  }
}
