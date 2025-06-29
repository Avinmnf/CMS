// File: /api/product/create.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';

// Configure upload directory
const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse the incoming data
    const {
      title,
      slug,
      description,
      status = 'draft',
      imageData,
      galleryData = [],
      categoryId,
      attributes = [],
      variants = [],
      defaultPrice = 0
    } = req.body;

    // Basic validation
    if (!title || !slug) {
      return res.status(400).json({ error: 'Title and slug are required' });
    }

    // Handle image saving if imageData is provided
    let imageUrl = '';
    if (imageData) {
      const { fileName, fileData } = imageData;
      const filePath = path.join(uploadDir, fileName);
      await fs.promises.writeFile(filePath, fileData, 'base64');
      imageUrl = `/uploads/products/${fileName}`;
    }

    // Handle gallery images
    const galleryUrls = [];
    for (const galleryItem of galleryData) {
      const { fileName, fileData } = galleryItem;
      const filePath = path.join(uploadDir, fileName);
      await fs.promises.writeFile(filePath, fileData, 'base64');
      galleryUrls.push(`/uploads/products/${fileName}`);
    }

    // In a real app, you would save to your database here
    // This is just a mock response
    const productData = {
      title,
      slug,
      description,
      status,
      imageUrl,
      galleryUrls,
      categoryId,
      attributes,
      variants,
      defaultPrice,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return res.status(201).json({
      success: true,
      product: productData
    });

  } catch (error) {
    console.error('Product creation error:', error);
    return res.status(500).json({ 
      error: 'Failed to create product' 
    });
  }
}