import 'dotenv/config'
import { v2 as cloudinary } from 'cloudinary'

console.log('=== ENV CHECK ===')
console.log('CLOUDINARY_CLOUD_NAME:', process.env.CLOUDINARY_CLOUD_NAME || '❌ NOT SET')
console.log('CLOUDINARY_API_KEY:', process.env.CLOUDINARY_API_KEY || '❌ NOT SET')
console.log('CLOUDINARY_API_SECRET:', process.env.CLOUDINARY_API_SECRET ? '✅ SET' : '❌ NOT SET')
console.log('MONGODB_URI:', process.env.MONGODB_URI ? '✅ SET' : '❌ NOT SET')
console.log('JWT_SECRET:', process.env.JWT_SECRET || '❌ NOT SET')
console.log('ADMIN_EMAIL:', process.env.ADMIN_EMAIL || '❌ NOT SET')
console.log('')

console.log('=== CLOUDINARY TEST ===')
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

try {
  const result = await cloudinary.api.ping()
  console.log('Cloudinary: ✅ Connected!', result)
} catch (err) {
  console.log('Cloudinary: ❌ ERROR -', err.message)
}
