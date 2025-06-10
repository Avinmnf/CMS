import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads')

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { file, folder, isFolder } = req.query

  if (typeof folder !== 'string') {
    return res.status(400).json({ error: 'Folder query parameter is required' })
  }

  const targetPath = isFolder === 'true'
    ? path.join(UPLOAD_DIR, folder) // Delete the entire folder
    : path.join(UPLOAD_DIR, folder, file as string) // Delete a file

  try {
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ error: isFolder === 'true' ? 'Folder not found' : 'File not found' })
    }

    if (isFolder === 'true') {
      fs.rmSync(targetPath, { recursive: true, force: true })
      return res.status(200).json({ message: 'Folder deleted' })
    } else {
      if (typeof file !== 'string') {
        return res.status(400).json({ error: 'File query parameter is required for file deletion' })
      }
      fs.unlinkSync(targetPath)
      return res.status(200).json({ message: 'File deleted' })
    }
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Failed to delete' })
  }
}
