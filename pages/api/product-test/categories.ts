//api/product-test/category/[id].ts

import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

const graphqlUrl: string = GRAPHQL_URL;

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
  attributes: Attribute[];
};

type ReqBody = {
  id?: string;
  title: string;
  slug: string;
  seoTitle?: string;
  description?: string;
  seoDescription?: string;
  imageUrl?: string;
  content?: string;
  attributes: { name: string; values: string[] }[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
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
              values { id value }
            }
          }
        }
      `;
      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const json = await response.json();
      if (json.errors) return res.status(500).json({ success: false, error: json.errors[0].message });
      return res.status(200).json({ categories: json.data.productCategories as Category[] });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const {
        id,
        title,
        slug,
        seoTitle,
        description,
        seoDescription,
        imageUrl,
        content,
        attributes = [],
      } = req.body as ReqBody;

      if (!title || !slug) return res.status(400).json({ success: false, error: 'Title and slug are required' });

      if (req.method === 'PUT' && !id) return res.status(400).json({ success: false, error: 'Category ID is required for update' });

      if (req.method === 'PUT') {
        // ======== UPDATE CATEGORY ========
        const updateCategoryMutation = `
          mutation UpdateCategory($id: ID!, $data: ProductCategoryUpdateInput!) {
            updateProductCategory(where: { id: $id }, data: $data) { id title }
          }
        `;
        await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: updateCategoryMutation,
            variables: { id, data: { title, slug, seoTitle, description, seoDescription, imageUrl, content } },
          }),
        });

        // ======== HANDLE ATTRIBUTES ========
        const fetchAttrsQuery = `
          query GetCategoryAttributes($id: ID!) {
            productCategory(where: { id: $id }) {
              attributes { id name values { id value } }
            }
          }
        `;
        const attrsRes = await fetch(graphqlUrl, {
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
            await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: deleteAttrMutation, variables: { id: existingAttr.id } }) });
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
                await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: deleteValueMutation, variables: { id: existingValue.id } }) });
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
                await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: createValueMutation, variables: { value: val, attributeId: existingAttr.id, categoryId: id } }) });
              }
            }
          } else {
            // Create new attribute + values
            const createAttrMutation = `mutation CreateAttribute($name: String!, $categoryId: ID!) { createAttribute(data: { name: $name, categories: { connect: { id: $categoryId } } }) { id name } }`;
            const createAttrRes = await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: createAttrMutation, variables: { name: attr.name, categoryId: id } }) });
            const createAttrJson = await createAttrRes.json();
            const newAttrId: string = createAttrJson.data.createAttribute.id;

            for (const val of attr.values) {
              const createValueMutation = `
                mutation CreateAttributeValue($value: String!, $attributeId: ID!, $categoryId: ID!) {
                  createAttributeValue(data: { value: $value, attribute: { connect: { id: $attributeId } }, categories: { connect: { id: $categoryId } } }) { id }
                }
              `;
              await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: createValueMutation, variables: { value: val, attributeId: newAttrId, categoryId: id } }) });
            }
          }
        }

        return res.status(200).json({ success: true, message: 'Category updated successfully' });
      } else {
        // ======== CREATE CATEGORY (POST) ========
        const categoryMutation = `mutation CreateCategory($data: ProductCategoryCreateInput!) { createProductCategory(data: $data) { id title } }`;
        const categoryRes = await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: categoryMutation, variables: { data: { title, slug, seoTitle, description, seoDescription, imageUrl, content } } }) });
        const { data, errors } = await categoryRes.json();
        if (errors) return res.status(400).json({ success: false, error: errors[0].message });

        const categoryId: string = data.createProductCategory.id;

        // CREATE ATTRIBUTES & VALUES
        for (const attr of attributes) {
          const attrMutation = `mutation CreateAttribute($name: String!, $categoryId: ID!) { createAttribute(data: { name: $name, categories: { connect: { id: $categoryId } } }) { id name } }`;
          const attrRes = await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: attrMutation, variables: { name: attr.name, categoryId } }) });
          const attrData = await attrRes.json();
          const attrId: string = attrData.data.createAttribute.id;

          for (const value of attr.values) {
            const valueMutation = `mutation CreateAttributeValue($value: String!, $attributeId: ID!, $categoryId: ID!) { createAttributeValue(data: { value: $value, attribute: { connect: { id: $attributeId } }, categories: { connect: { id: $categoryId } } }) { id } }`;
            await fetch(graphqlUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: valueMutation, variables: { value, attributeId: attrId, categoryId } }) });
          }
        }

        return res.status(201).json({ success: true, message: 'Category created successfully' });
      }
    }

    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err instanceof Error ? err.message : 'Unknown server error' });
  }
}
