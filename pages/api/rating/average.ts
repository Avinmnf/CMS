import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method === "GET") {
      const { productId } = req.query;

      if (!productId) {
        return res.status(400).json({ error: "Product ID is required" });
      }

      // Query to get average rating and total ratings count
      const query = `
        query GetProductRating($productId: ID!) {
          reactions(
            where: {
              product: { id: $productId }
              type: { equals: "rating" }
              rating: { not: null }
            }
          ) {
            id
            rating
          }
          aggregateReaction: reactionsConnection(
            where: {
              product: { id: $productId }
              type: { equals: "rating" }
              rating: { not: null }
            }
          ) {
            aggregate {
              count
              avg {
                rating
              }
            }
          }
        }
      `;

      const variables = {
        productId: productId
      };

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });

      const data = await response.json();
      
      if (data.errors) {
        console.error("GraphQL errors:", data.errors);
        return res.status(400).json({ error: data.errors });
      }

      const reactions = data.data.reactions || [];
      const aggregate = data.data.aggregateReaction?.aggregate;

      const averageRating = aggregate?.avg?.rating ? parseFloat(aggregate.avg.rating.toFixed(1)) : 0;
      const totalRatings = aggregate?.count || 0;

      return res.status(200).json({
        average: averageRating,
        totalRatings: totalRatings,
        reactions: reactions
      });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Ratings API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}