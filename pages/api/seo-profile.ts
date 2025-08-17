import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error("Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { method, body } = req;
    if (!["GET", "POST", "PUT"].includes(method!)) {
      return res.status(405).json({ message: "Method Not Allowed" });
    }

    const runGraphQL = async (query: string, variables: any = {}) => {
      const response = await fetch(GRAPHQL_URL as string, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      const data = await response.json();
      if (data.errors) throw new Error(data.errors.map((e: any) => e.message).join(", "));
      return data.data;
    };

    switch (method) {
      case "GET": {
        const { type } = req.query;
        if (type === "personal") {
          const data = await runGraphQL(`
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
          `);
          return res.status(200).json(data);
        } else {
          const data = await runGraphQL(`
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
          `);
          return res.status(200).json(data);
        }
      }

      case "POST": {
        const { type, ...fields } = body;

        if (type === "personal") {
          const data = await runGraphQL(
            `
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
          `,
            { data: fields }
          );
          return res.status(200).json(data);
        } else {
          const data = await runGraphQL(
            `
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
          `,
            { data: fields }
          );
          return res.status(200).json(data);
        }
      }

      case "PUT": {
        const { id, type, ...fields } = body;
        if (!id) return res.status(400).json({ message: "ID الزامی است" });

        if (type === "personal") {
          const data = await runGraphQL(
            `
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
          `,
            { id, data: fields }
          );
          return res.status(200).json(data);
        } else {
          const data = await runGraphQL(
            `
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
          `,
            { id, data: fields }
          );
          return res.status(200).json(data);
        }
      }
    }
  } catch (error: any) {
    console.error("Server error:", error);
    return res
      .status(500)
      .json({ message: "Server Error", error: error.message || error });
  }
}
