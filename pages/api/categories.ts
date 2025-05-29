import type { NextApiRequest, NextApiResponse } from 'next';

function escapeGQL(str: string) {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const {
    title,
    slug,
    seoTitle,
    seoDescription,
    imageUrl,
    imageAlt,
    canonical,
    content,
    isSlider,
    isFeature,
    isImportant,
    isDeleted,
    categoryId,
  } = req.body;

  const mutation = `
    mutation {
      createCategory(data: {
        title: "${escapeGQL(title)}",
        slug: "${escapeGQL(slug)}",
        seoTitle: "${escapeGQL(seoTitle)}",
        seoDescription: "${escapeGQL(seoDescription)}",
        imageUrl: "${escapeGQL(imageUrl)}",
        imageAlt: "${escapeGQL(imageAlt)}",
        canonical: "${escapeGQL(canonical)}",
        content: ${JSON.stringify(content)},
        isSlider: ${isSlider},
        isFeature: ${isFeature},
        isImportant: ${isImportant},
        isDeleted: ${isDeleted},
        category: { connect: { id: "${escapeGQL(categoryId)}" } }
      }) {
        id
        title
      }
    }
  `;

  try {
    const response = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: mutation }),
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(500).json({ message: 'GraphQL Error', errors: data.errors });
    }

    return res.status(200).json({ message: 'Post created', post: data.data.createPost });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server Error' });
  }
}
