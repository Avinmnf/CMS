import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

// Types
type AttributeValue = { id: string; value: string };
type Attribute = { id: string; name: string; values: AttributeValue[] };
type Category = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  seoDescription?: string;
  seoTitle?: string;
  imageUrl?: string;
  content?: string;
  galleryUrls?: string[];
  attributes: Attribute[];
};

type ReqBody = {
  title: string;
  slug: string;
  seoTitle?: string;
  description?: string;
  seoDescription?: string;
  imageUrl?: string;
  content?: string;
  galleryUrls?: string[];
  attributes: { name: string; values: string[] }[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  try {
    // GET - Fetch specific category
    if (req.method === 'GET') {
      if (!id || typeof id !== 'string') {
        return res.status(400).json({ error: 'Category ID is required' });
      }

      const query = `
        query GetCategory($id: ID!) {
          productCategory(where: { id: $id }) {
            id
            title
            slug
            description
            seoDescription
            seoTitle
            imageUrl
            content
            galleryUrls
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
      
      const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { id } }),
      });
      
      const json = await response.json();
      
      if (json.errors) {
        return res.status(404).json({ error: 'Category not found', details: json.errors });
      }
      
      if (!json.data?.productCategory) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      return res.status(200).json({ category: json.data.productCategory });
    }

    // PUT - Update category
    if (req.method === 'PUT') {
      if (!id || typeof id !== 'string') {
        return res.status(400).json({ error: 'Category ID is required' });
      }

      const {
        title,
        slug,
        seoTitle,
        description,
        seoDescription,
        imageUrl,
        content,
        galleryUrls = [],
        attributes = [],
      } = req.body as ReqBody;

      if (!title || !slug) {
        return res.status(400).json({ error: 'Title and slug are required' });
      }

      // Update category basic info
      const updateCategoryMutation = `
        mutation UpdateCategory($id: ID!, $data: ProductCategoryUpdateInput!) {
          updateProductCategory(where: { id: $id }, data: $data) { 
            id 
            title 
          }
        }
      `;
      
      const updateRes = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: updateCategoryMutation,
          variables: { 
            id, 
            data: { 
              title, 
              slug, 
              seoTitle, 
              description, 
              seoDescription, 
              imageUrl, 
              content,
              galleryUrls: galleryUrls || []
            } 
          },
        }),
      });

      const updateJson = await updateRes.json();
      
      if (updateJson.errors) {
        return res.status(400).json({ error: 'Failed to update category', details: updateJson.errors });
      }

      // ======== HANDLE ATTRIBUTES ========
      const fetchAttrsQuery = `
        query GetCategoryAttributes($id: ID!) {
          productCategory(where: { id: $id }) {
            attributes { id name values { id value } }
          }
        }
      `;
      
      const attrsRes = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: fetchAttrsQuery, variables: { id } }),
      });
      
      const attrsJson = await attrsRes.json();
      const existingAttrs: Attribute[] = attrsJson.data.productCategory.attributes;

      const findAttrByName = (name: string) => existingAttrs.find(a => a.name.toLowerCase() === name.toLowerCase());

      // DELETE REMOVED ATTRIBUTES
      for (const existingAttr of existingAttrs) {
        if (!attributes.some(a => a.name.toLowerCase() === existingAttr.name.toLowerCase())) {
          const deleteAttrMutation = `mutation DeleteAttribute($id: ID!) { deleteAttribute(where: { id: $id }) { id } }`;
          await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: deleteAttrMutation, variables: { id: existingAttr.id } }) });
        }
      }

      // UPDATE / CREATE ATTRIBUTES & VALUES
      for (const attr of attributes) {
        const existingAttr = findAttrByName(attr.name);
        if (existingAttr) {
          // Delete removed values
          for (const existingValue of existingAttr.values) {
            if (!attr.values.includes(existingValue.value)) {
              const deleteValueMutation = `mutation DeleteAttributeValue($id: ID!) { deleteAttributeValue(where: { id: $id }) { id } }`;
              await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: deleteValueMutation, variables: { id: existingValue.id } }) });
            }
          }
          // Add new values
          for (const val of attr.values) {
            if (!existingAttr.values.some(v => v.value.toLowerCase() === val.toLowerCase())) {
              const createValueMutation = `
                mutation CreateAttributeValue($value: String!, $attributeId: ID!, $categoryId: ID!) {
                  createAttributeValue(data: { value: $value, attribute: { connect: { id: $attributeId } }, categories: { connect: { id: $categoryId } } }) { id }
                }
              `;
              await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: createValueMutation, variables: { value: val, attributeId: existingAttr.id, categoryId: id } }) });
            }
          }
        } else {
          // Create new attribute + values
          const createAttrMutation = `mutation CreateAttribute($name: String!, $categoryId: ID!) { createAttribute(data: { name: $name, categories: { connect: { id: $categoryId } } }) { id name } }`;
          const createAttrRes = await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: createAttrMutation, variables: { name: attr.name, categoryId: id } }) });
          const createAttrJson = await createAttrRes.json();
          const newAttrId: string = createAttrJson.data.createAttribute.id;

          for (const val of attr.values) {
            const createValueMutation = `
              mutation CreateAttributeValue($value: String!, $attributeId: ID!, $categoryId: ID!) {
                createAttributeValue(data: { value: $value, attribute: { connect: { id: $attributeId } }, categories: { connect: { id: $categoryId } } }) { id }
              }
            `;
            await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: createValueMutation, variables: { value: val, attributeId: newAttrId, categoryId: id } }) });
          }
        }
      }

      return res.status(200).json({ success: true, message: 'Category updated successfully' });
    }

    // DELETE - Remove category
    if (req.method === 'DELETE') {
      if (!id || typeof id !== 'string') {
        return res.status(400).json({ error: 'Category ID is required' });
      }

      const deleteMutation = `
        mutation DeleteCategory($id: ID!) {
          deleteProductCategory(where: { id: $id }) { id }
        }
      `;
      
      const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: deleteMutation, variables: { id } }),
      });
      
      const json = await response.json();
      
      if (json.errors) {
        return res.status(400).json({ error: 'Failed to delete category', details: json.errors });
      }
      
      return res.status(200).json({ success: true, message: 'Category deleted successfully' });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });

  } catch (err) {
    console.error('API Error:', err);
    return res.status(500).json({ 
      error: 'Internal server error', 
      message: err instanceof Error ? err.message : 'Unknown error' 
    });
  }
}