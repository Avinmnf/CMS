import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';

const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');

type Product = {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: 'draft' | 'published';
  imageUrl: string;
  galleryUrls: string[];
  categoryId?: string;
  attributes: { name: string; values: string[] }[];
  variants: { attributes: { name: string; value: string }[]; price: number; stock: number }[];
  defaultPrice: number;
  createdAt: string;
  updatedAt: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ products: any[] } | { error: string }>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const productsFilePath = path.join(uploadDir, 'products.json');
    let products: Product[] = [];

    if (fs.existsSync(productsFilePath)) {
      const data = await fs.promises.readFile(productsFilePath, 'utf-8');
      products = JSON.parse(data);
    }

    const productsWithDetails = products.map(product => {
      let minPrice = product.defaultPrice;
      let maxPrice = product.defaultPrice;
      let totalStock = 0;

      if (product.variants?.length > 0) {
        const prices = product.variants.map(v => v.price);
        minPrice = Math.min(...prices);
        maxPrice = Math.max(...prices);
        totalStock = product.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
      }

      return {
        ...product,
        minPrice,
        maxPrice,
        priceRange: minPrice === maxPrice
          ? minPrice.toLocaleString()
          : `${minPrice.toLocaleString()} - ${maxPrice.toLocaleString()}`,
        totalStock,
        imageUrl: product.imageUrl || '/images/default-product.png'
      };
    });

    productsWithDetails.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return res.status(200).json({ products: productsWithDetails });

  } catch (error) {
    console.error('Failed to fetch products:', error);
    return res.status(500).json({ error: 'Failed to fetch products' });
  }
}
