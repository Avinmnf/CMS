import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads')

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { file, folder } = req.query
  if (typeof file !== 'string' || typeof folder !== 'string') {
    return res.status(400).json({ error: 'File and folder query parameters are required' })
  }

  const filePath = path.join(UPLOAD_DIR, folder, file)

  try {
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' })
    }
    fs.unlinkSync(filePath)
    return res.status(200).json({ message: 'File deleted' })
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete file' })
  }
}
