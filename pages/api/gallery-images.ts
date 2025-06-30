import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  try {
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads')

    if (!fs.existsSync(uploadsDir)) {
      return res.status(200).json({ images: [] })
    }

    const folder = req.query.folder as string | undefined

    let images: { id: string; url: string }[] = []

    if (folder) {
      // List images in specific folder
      const folderPath = path.join(uploadsDir, folder)
      if (!fs.existsSync(folderPath)) {
        return res.status(404).json({ error: 'Folder not found' })
      }
      const files = fs.readdirSync(folderPath)
      images = files
      .filter(file => /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(file))
      .map(file => ({ id: file, url: `/uploads/${folder}/${file}` }));
    
    } else {
      // List all images in all folders inside uploads
      const entries = fs.readdirSync(uploadsDir, { withFileTypes: true });
    
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const folderPath = path.join(uploadsDir, entry.name);
          const files = fs.readdirSync(folderPath);
          const folderImages = files
            .filter(file => /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(file))
            .map(file => ({ id: file, url: `/uploads/${entry.name}/${file}` }));
    
          images.push(...folderImages);
        }
      }
    }
    

    return res.status(200).json({ images })
  } catch (error) {
    console.error('Gallery API error:', error)
    return res.status(500).json({ error: 'Failed to read gallery' })
  }
}
