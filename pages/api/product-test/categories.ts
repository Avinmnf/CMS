// pages/api/product-test/categories.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    // Fetch all categories with attributes and values
    const query = `
      query {
        productCategories {
          id
          title
          slug
          description
          seoDescription
          imageUrl
          content
          attributes {
            id
            name
            values {
              id
              value
            }
          }
        }
      }
    `;

    try {
      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const json = await response.json();

      if (json.errors) {
        return res.status(500).json({ success: false, error: json.errors[0].message });
      }

      // Return wrapped in { categories: [...] } for frontend consistency
      return res.status(200).json({ categories: json.data.productCategories });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
  }

  if (req.method === 'POST') {
    const { title, slug, description, seoDescription, imageUrl, attributes, content } = req.body;

    if (!title || !slug) {
      return res.status(400).json({ success: false, error: 'Title and slug are required' });
    }

    // 1. Create the category
    const categoryMutation = `
      mutation CreateCategory($data: ProductCategoryCreateInput!) {
        createProductCategory(data: $data) {
          id
          title
        }
      }
    `;

    try {
      const categoryRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: categoryMutation,
          variables: {
            data: {
              title,
              slug,
              description,
              seoDescription,
              imageUrl,
              content,
            },
          },
        }),
      });

      const { data, errors } = await categoryRes.json();

      if (errors) return res.status(400).json({ success: false, error: errors[0].message });

      const categoryId = data.createProductCategory.id;

      // 2. Create attributes + values
      if (attributes?.length) {
        for (const attr of attributes) {
          const attrMutation = `
            mutation CreateAttribute($name: String!, $categoryId: ID!) {
              createAttribute(data: {
                name: $name,
                categories: { connect: { id: $categoryId } }
              }) {
                id
                name
              }
            }
          `;

          const attrRes = await fetch(graphqlUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: attrMutation,
              variables: {
                name: attr.name,
                categoryId,
              },
            }),
          });

          const attrData = await attrRes.json();
          if (attrData.errors) throw new Error(attrData.errors[0].message);

          const attrId = attrData.data.createAttribute.id;

          // 3. Create values for the attribute
          for (const value of attr.values) {
            const valueMutation = `
              mutation CreateAttributeValue($value: String!, $attributeId: ID!, $categoryId: ID!) {
                createAttributeValue(data: {
                  value: $value,
                  attribute: { connect: { id: $attributeId } },
                  categories: { connect: { id: $categoryId } }
                }) {
                  id
                }
              }
            `;

            const valueRes = await fetch(graphqlUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                query: valueMutation,
                variables: {
                  value,
                  attributeId: attrId,
                  categoryId,
                },
              }),
            });

            const valueData = await valueRes.json();
            if (valueData.errors) throw new Error(valueData.errors[0].message);
          }
        }
      }

      return res.status(201).json({ success: true, message: 'Category created successfully' });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err instanceof Error ? err.message : 'Unknown server error',
      });
    }
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
}
