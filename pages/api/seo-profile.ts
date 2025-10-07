import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');

export default async function seoProfileHandler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET': {
        const { type } = req.query;
        const query =
          `
              query {
                organizationals(take: 1) {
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

        // حتما JSON با key مشخص برگردونیم
        const result = data.data.organizationals;


        return res.status(200).json(result);
      }

      case 'POST':
      case 'PUT': {
        const { id, ...fields } = req.body;

        // حذف همه رکوردهای قبلی
        const fetchAllQuery = `
        query {
          organizationals {
            id
          }
        }
      `;
      const allRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: fetchAllQuery }),
      });
      const allData = await allRes.json();
      const allIds = allData.data.organizationals.map((o: any) => o.id);
      
      // 2. حذف تک تک رکوردها
      for (const oid of allIds) {
        const deleteMutation = `
          mutation DeleteOrganizational($id: ID!) {
            deleteOrganizational(where: { id: $id }) {
              id
            }
          }
        `;
        await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: deleteMutation, variables: { id: oid } }),
        });
      }

        // سپس ایجاد یا آپدیت رکورد جدید
        const mutation = `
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

        const variables = { data: fields };
        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: mutation, variables }),
        });

        const data = await response.json();
        if (data.errors) {
          console.error('GraphQL POST/PUT Errors:', data.errors);
          return res.status(500).json({ message: 'خطای سرور GraphQL', errors: data.errors });
        }

        return res.status(201).json({ data: data.data.createOrganizational });
      }


      default:
        return res.status(405).json({ message: 'متد مجاز نیست' });
    }
  } catch (error: any) {
    console.error('Server Error:', error);
    return res.status(500).json({ message: 'خطای سرور', error: error.message || error });
  }
}
