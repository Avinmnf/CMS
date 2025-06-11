// pages/api/folder-delete.ts

import { NextApiRequest, NextApiResponse } from 'next'
import path from 'path'
import fs from 'fs/promises'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const folderName = req.query.folderName as string

    if (!folderName) {
      return res.status(400).json({ error: 'Folder name is required' })
    }

    const safeFolderName = path.basename(folderName)
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
    const folderPath = path.join(uploadsDir, safeFolderName)

    try {
      await fs.access(folderPath)
    } catch (err) {
      return res.status(404).json({ error: `Folder '${safeFolderName}' does not exist` })
    }

    await fs.rm(folderPath, { recursive: true, force: true })

    return res.status(200).json({ message: `Folder '${safeFolderName}' deleted successfully` })
  } catch (error) {
    console.error('Error deleting folder:', error)
    return res.status(500).json({
      error: 'Failed to delete folder',
      details: error instanceof Error ? error.message : String(error),
    })
  }
}
