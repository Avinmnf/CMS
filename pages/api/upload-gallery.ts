import type { NextApiRequest, NextApiResponse } from 'next'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

// Middleware helper
function runMiddleware(req: NextApiRequest, res: NextApiResponse, fn: Function) {
  return new Promise((resolve, reject) => {
    fn(req, res, (result: any) => {
      if (result instanceof Error) return reject(result)
      resolve(result)
    })
  })
}

// Utility to sanitize file names (basic)
function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9_\-\.]/g, '_')
}

// Multer storage config with dynamic destination based on folder field
const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    // get folder from request body (we'll parse this below)
    const body = (req as any).body || {}
    let folder = body.folder

    if (!folder || typeof folder !== 'string' || folder.trim() === '') {
      folder = 'gallery' // default folder
    }

    // Sanitize folder name to avoid traversal
    const safeFolder = path.basename(folder)
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', safeFolder)

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }

    // Attach uploadDir to req for later use in filename function
    ;(req as any).uploadDir = uploadDir
    ;(req as any).uploadFolder = safeFolder

    cb(null, uploadDir)
  },

  filename: (req, file, cb) => {
    const uploadDir = (req as any).uploadDir as string

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9)
    const ext = path.extname(file.originalname)

    // Use multer's default filename as fallback
    let finalName = `file-${uniqueSuffix}${ext}`

    const body = (req as any).body || {}

    // Rename file if client sent a 'name' field
    if (body.name && typeof body.name === 'string' && body.name.trim() !== '') {
      const originalExt = path.extname(file.originalname) || ext
      let providedExt = path.extname(body.name.trim())
      let baseName = path.basename(body.name.trim(), providedExt)

      if (!providedExt) {
        providedExt = originalExt || '.jpg'
      }

      const sanitizedBase = sanitizeFileName(baseName)
      let newFileName = `${sanitizedBase}${providedExt}`
      let newPath = path.join(uploadDir, newFileName)
      let counter = 1

      while (fs.existsSync(newPath)) {
        newFileName = `${sanitizedBase}-${counter}${providedExt}`
        newPath = path.join(uploadDir, newFileName)
        counter++
      }

      finalName = newFileName
    }

    cb(null, finalName)
  },
})

const upload = multer({ storage })

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  try {
    await runMiddleware(req, res, upload.single('file'))

    const file = (req as any).file
    const folder = (req as any).uploadFolder || 'gallery'

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    const fileUrl = `/uploads/${folder}/${file.filename}`
    return res.status(200).json({ url: fileUrl, fileName: file.filename })
  } catch (error) {
    console.error('Upload error:', error)
    return res.status(500).json({ error: 'File upload failed' })
  }
}
