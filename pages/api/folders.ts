import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

const uploadsDir = path.resolve('./public/uploads')

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const folders = fs.readdirSync(uploadsDir, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name)

      const selectedFolder = req.query.folder as string
      let images: { url: string; fileName: string }[] = []

      if (selectedFolder && folders.includes(selectedFolder)) {
        const folderPath = path.join(uploadsDir, selectedFolder)
        const files = fs.readdirSync(folderPath)
        images = files
          .filter(file => /\.(jpe?g|png|gif|webp)$/i.test(file))
          .map(file => ({
            url: `/uploads/${selectedFolder}/${file}`,
            fileName: file
          }))
      }

      res.status(200).json({ folders, images })
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: 'Failed to read folders or images' })
    }
  }

  else if (req.method === 'POST') {
    const { folderName } = req.body
    if (!folderName || folderName.trim() === '') {
      return res.status(400).json({ error: 'Folder name required' })
    }
    const newFolderPath = path.join(uploadsDir, folderName)
    try {
      if (!fs.existsSync(newFolderPath)) {
        fs.mkdirSync(newFolderPath)
        return res.status(201).json({ message: 'Folder created' })
      } else {
        return res.status(409).json({ error: 'Folder already exists' })
      }
    } catch (error) {
      return res.status(500).json({ error: 'Failed to create folder' })
    }
  }

  else {
    res.status(405).json({ error: 'Method not allowed' })
  }
}
