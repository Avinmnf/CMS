import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');

export default async function seoProfileHandler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET': {
        const { type } = req.query;
        const query =
          type === 'personal'
            ? `
              query {
                personalProfiles {
                  id
                  fullName
                  email
                  phone
                  address
                  city
                  countryCode
                  postalCode
                  country
                  logoUrl
                  logoWidth
                }
              }
            `
            : `
              query {
                organizationals {
                  id
                  type
                  fullName
                  organizationName
                  websiteName
                  websiteAlternateName
                  websiteDescription
                  email
                  phone
                  address
                  city
                  countryCode
                  postalCode
                  country
                  businessType
                  url
                  logoUrl
                  logoWidth
                }
              }
            `;

        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
        });

        const data = await response.json();
        if (data.errors) {
          console.error('GraphQL GET Errors:', data.errors);
          return res.status(500).json({ message: 'خطای سرور GraphQL', errors: data.errors });
        }

        const result = type === 'personal' ? data.data.personalProfiles?.[0] : data.data.organizationals?.[0];
        return res.status(200).json(result ?? null);
      }

      case 'POST':
      case 'PATCH': {
        const { id, type, ...fields } = req.body;
        const isEdit = method === 'PATCH';

        // بررسی فیلدهای الزامی PersonalProfile
        if (type === 'personal') {
          if (!fields.fullName || !fields.email) {
            return res.status(400).json({ message: 'فیلد fullName و email برای PersonalProfile الزامی هستند' });
          }
        }

        const mutation =
          type === 'personal'
            ? isEdit
              ? `
                mutation UpdatePersonalProfile($id: ID!, $data: PersonalProfileUpdateInput!) {
                  updatePersonalProfile(where: { id: $id }, data: $data) {
                    id
                    fullName
                    email
                    phone
                    address
                    city
                    countryCode
                    postalCode
                    country
                    logoUrl
                    logoWidth
                  }
                }
              `
              : `
                mutation CreatePersonalProfile($data: PersonalProfileCreateInput!) {
                  createPersonalProfile(data: $data) {
                    id
                    fullName
                    email
                    phone
                    address
                    city
                    countryCode
                    postalCode
                    country
                    logoUrl
                    logoWidth
                  }
                }
              `
            : isEdit
            ? `
                mutation UpdateOrganizational($id: ID!, $data: OrganizationalUpdateInput!) {
                  updateOrganizational(where: { id: $id }, data: $data) {
                    id
                    type
                    fullName
                    organizationName
                    websiteName
                    websiteAlternateName
                    websiteDescription
                    email
                    phone
                    address
                    city
                    countryCode
                    postalCode
                    country
                    businessType
                    url
                    logoUrl
                    logoWidth
                  }
                }
              `
            : `
                mutation CreateOrganizational($data: OrganizationalCreateInput!) {
                  createOrganizational(data: $data) {
                    id
                    type
                    fullName
                    organizationName
                    websiteName
                    websiteAlternateName
                    websiteDescription
                    email
                    phone
                    address
                    city
                    countryCode
                    postalCode
                    country
                    businessType
                    url
                    logoUrl
                    logoWidth
                  }
                }
              `;

        const variables = isEdit ? { id, data: fields } : { data: fields };

        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: mutation, variables }),
        });

        const data = await response.json();
        if (data.errors) {
          console.error('GraphQL POST/PATCH Errors:', data.errors);
          return res.status(500).json({ message: 'خطای سرور GraphQL', errors: data.errors });
        }

        const resultKey =
          type === 'personal'
            ? isEdit
              ? 'updatePersonalProfile'
              : 'createPersonalProfile'
            : isEdit
            ? 'updateOrganizational'
            : 'createOrganizational';

        return res.status(isEdit ? 200 : 201).json(data.data[resultKey]);
      }

      case 'DELETE': {
        const { id, type } = req.query;
        if (!id) return res.status(400).json({ message: 'ID الزامی است برای حذف' });

        const mutation =
          type === 'personal'
            ? `
              mutation DeletePersonalProfile($id: ID!) {
                deletePersonalProfile(where: { id: $id }) { id }
              }
            `
            : `
              mutation DeleteOrganizational($id: ID!) {
                deleteOrganizational(where: { id: $id }) { id }
              }
            `;

        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: mutation, variables: { id } }),
        });

        const data = await response.json();
        if (data.errors) {
          console.error('GraphQL DELETE Errors:', data.errors);
          return res.status(500).json({ message: 'خطای سرور GraphQL', errors: data.errors });
        }

        return res.status(200).json({ message: 'حذف با موفقیت انجام شد' });
      }

      default:
        return res.status(405).json({ message: 'متد مجاز نیست' });
    }
  } catch (error: any) {
    console.error('Server Error:', error);
    return res.status(500).json({ message: 'خطای سرور', error: error.message || error });
  }
}
