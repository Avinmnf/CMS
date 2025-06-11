import type { NextApiRequest, NextApiResponse } from 'next'
import path from 'path'
import fs from 'fs'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method not allowed' })
  }

  try {
    const { renameFrom, renameTo } = req.body

    if (
      !renameFrom || typeof renameFrom !== 'string' || renameFrom.trim() === '' ||
      !renameTo || typeof renameTo !== 'string' || renameTo.trim() === ''
    ) {
      return res.status(400).json({ error: 'renameFrom and renameTo are required and must be non-empty strings' })
    }

    // sanitize folder names to avoid path traversal
    const safeRenameFrom = path.basename(renameFrom.trim())
    const safeRenameTo = path.basename(renameTo.trim())

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
    const fromPath = path.join(uploadsDir, safeRenameFrom)
    const toPath = path.join(uploadsDir, safeRenameTo)

    if (!fs.existsSync(fromPath)) {
      return res.status(404).json({ error: `source folder '${safeRenameFrom}' does not exist` })
    }

    if (fs.existsSync(toPath)) {
      return res.status(409).json({ error: `target folder '${safeRenameTo}' already exists` })
    }

    fs.renameSync(fromPath, toPath)

    return res.status(200).json({ message: 'folder renamed successfully', from: safeRenameFrom, to: safeRenameTo })
  } catch (error) {
    console.error('folder rename error:', error)
    return res.status(500).json({ error: 'internal server error', detail: (error as any)?.message || '' })
  }
}
