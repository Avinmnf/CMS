import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    // ------------------- GET ALL ORDERS -------------------
    if (req.method === "GET") {
      const gqlQuery = `
        query {
          orders {
            id
            customerName
            customerPhone
            address
            status
            subtotal
            discountTotal
            totalPrice
            createdAt
            coupon { id code discountPercentage }
            items {
              id
              quantity
              adminStatus
              delayed
              completionTime
              deadline
              vipDeadline
              completionReport
              startTime
              originalPrice
              finalPrice
              appliedDiscount { id percentage }
              appliedCoupon { id code discountPercentage }
              variant {
                id
                product { id title }
                attributeValues {
                  id
                  value
                  attribute { name }
                }
              }
            }
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-apollo-operation-name": "GetOrders",
        },
        body: JSON.stringify({ query: gqlQuery }),
      });

      const data = await response.json();

      if (data.errors) return res.status(400).json({ error: data.errors });

      return res.status(200).json(data.data.orders);
    }

    // ------------------- CREATE OR UPDATE ORDER -------------------
    if (["POST", "PUT"].includes(req.method || "")) {
      const {
        id,
        customerName,
        customerPhone,
        address,
        status,
        items,
        couponId,
        discountTotal,
        subtotal,
        totalPrice,
      } = req.body;

      if (!customerName || !customerPhone || !address || !items?.length) {
        return res.status(400).json({ error: "Missing required order fields" });
      }

      // Format items to match Keystone OrderItemCreateInput
      const formattedItems = items.map((item: any) => ({
        quantity: item.quantity,
        originalPrice: item.originalPrice,
        finalPrice: item.finalPrice,
        subtotal: item.subtotal,
        totalPrice: item.totalPrice,
        appliedCoupon: item.appliedCouponId
          ? { connect: { id: item.appliedCouponId } }
          : undefined,
        variant: { connect: { id: item.variantId } },
      }));

      const orderMutation = id
        ? `
          mutation UpdateOrder($id: ID!, $data: OrderUpdateInput!) {
            updateOrder(where: { id: $id }, data: $data) { id status }
          }
        `
        : `
          mutation CreateOrder($data: OrderCreateInput!) {
            createOrder(data: $data) { id status }
          }
        `;

      const variables = id
        ? {
            id,
            data: {
              customerName,
              customerPhone,
              address,
              status,
              subtotal,
              discountTotal,
              totalPrice,
              coupon: couponId ? { connect: { id: couponId } } : undefined,
              items: { create: formattedItems },
            },
          }
        : {
            data: {
              customerName,
              customerPhone,
              address,
              status,
              subtotal,
              discountTotal,
              totalPrice,
              coupon: couponId ? { connect: { id: couponId } } : undefined,
              items: { create: formattedItems },
            },
          };

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-apollo-operation-name": id ? "UpdateOrder" : "CreateOrder",
        },
        body: JSON.stringify({ query: orderMutation, variables }),
      });

      const result = await response.json();

      if (result.errors) return res.status(400).json({ error: result.errors });

      return res.status(200).json({
        success: true,
        order: id ? result.data.updateOrder : result.data.createOrder,
      });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Orders API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
