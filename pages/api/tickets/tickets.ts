import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method === "GET") {
      // Fetch all tickets with replies
      const query = `
        query {
          tickets(orderBy: { createdAt: desc }) {
            id
            title
            description
            status
            priority
            createdAt
            user { id name email role{ id name } }
            assignedRole { id name }
replies { 
  id
  content
  createdAt
  user { id name email role{ id name } } 
}

          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      if (data.errors) {
        console.error("GraphQL errors:", data.errors);
        return res.status(400).json({ error: data.errors });
      }

      return res.status(200).json({ tickets: data.data.tickets });
    }

    if (req.method === "POST") {
      // Create a reply to a ticket
      const { ticketId, content, userId } = req.body;
      if (!ticketId || !content || !userId) {
        return res
          .status(400)
          .json({ error: "ticketId, content, and userId are required" });
      }

      const mutation = `
        mutation CreateReply($data: ReplyCreateInput!) {
          createReply(data: $data) {
            id
            content
            createdAt
            user { id name email role{ id name } }
            ticket { id title }
          }
        }
      `;

      const variables = {
        data: {
          content,
          user: { connect: { id: userId } },
          ticket: { connect: { id: ticketId } },
        },
      };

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

      return res.status(201).json({ reply: data.data.createReply });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("CMS Tickets API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
