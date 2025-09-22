import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method === "PUT") {
      const { ticketId, status } = req.body;

      if (!ticketId || !status) {
        return res
          .status(400)
          .json({ error: "ticketId and status are required" });
      }

      // GraphQL mutation to update ticket status
      const mutation = `
        mutation UpdateTicketStatus($id: ID!, $status: String!) {
          updateTicket(
            where: { id: $id }
            data: { status: $status }
          ) {
            id
            status
          }
        }
      `;

      const variables = { id: ticketId, status };

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });

      const data = await response.json();

      if (data.errors) {
        console.error("GraphQL errors:", data.errors);
        return res.status(400).json({ error: data.errors });
      }

      return res.status(200).json({ ticket: data.data.updateTicket });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Update ticket status API error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
