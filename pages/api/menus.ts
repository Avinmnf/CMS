// /pages/api/menus.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error("Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { method, body } = req;
    if (!["GET", "POST", "PUT", "DELETE"].includes(method!)) {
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
        const data = await runGraphQL(`
          query {
            menus(orderBy: { priority: asc }) {
              id
              title
              link
              priority
              parent { id title }
            }
          }
        `);
        return res.status(200).json(data);
      }

      case "POST": {
        const { title, link, priority, parentId } = body;
        if (!title || priority < 1) {
          return res.status(400).json({ message: "عنوان و اولویت الزامی است" });
        }

        const existingMenus = await runGraphQL(`
          query {
            menus(orderBy: { priority: asc }) {
              id
              priority
              parent { id }
            }
          }
        `);

        const affectedMenus = existingMenus.menus.filter(
          (m: any) => (m.parent?.id || null) === (parentId || null) && m.priority >= priority
        );

        await Promise.all(
          affectedMenus.map((menu: any) =>
            runGraphQL(`
              mutation UpdateMenuPriority($id: ID!, $data: MenuUpdateInput!) {
                updateMenu(where: { id: $id }, data: $data) {
                  id
                  priority
                }
              }
            `, { id: menu.id, data: { priority: menu.priority + 1 } })
          )
        );

        const data = await runGraphQL(`
          mutation AddMenu($data: MenuCreateInput!) {
            createMenu(data: $data) {
              id
              title
              link
              priority
              parent { id title }
            }
          }
        `, {
          data: {
            title,
            link: link || null,
            priority,
            parent: parentId ? { connect: { id: parentId } } : null
          }
        });

        return res.status(200).json(data);
      }

      case "PUT": {
        const { id, title, link, priority, parentId } = body;
        if (!id || !title || priority < 1) {
          return res.status(400).json({ message: "ID، عنوان و اولویت الزامی است" });
        }

        const currentData = await runGraphQL(`
          query GetMenu($id: ID!) {
            menu(where: { id: $id }) {
              id
              priority
              parent { id }
            }
          }
        `, { id });

        const oldPriority = currentData.menu.priority;
        const oldParentId = currentData.menu.parent?.id || null;

        if (oldPriority !== priority || oldParentId !== (parentId || null)) {
          const menusToUpdate = await runGraphQL(`
            query {
              menus {
                id
                priority
                parent { id }
              }
            }
          `);

          const toDecrease = menusToUpdate.menus.filter(
            (m: any) => (m.parent?.id || null) === oldParentId && m.priority > oldPriority && m.id !== id
          );
          const toIncrease = menusToUpdate.menus.filter(
            (m: any) => (m.parent?.id || null) === (parentId || null) && m.priority >= priority && m.id !== id
          );

          await Promise.all([
            ...toDecrease.map((m: any) =>
              runGraphQL(`
                mutation UpdateMenuPriority($id: ID!, $data: MenuUpdateInput!) {
                  updateMenu(where: { id: $id }, data: $data) { id priority }
                }
              `, { id: m.id, data: { priority: m.priority - 1 } })
            ),
            ...toIncrease.map((m: any) =>
              runGraphQL(`
                mutation UpdateMenuPriority($id: ID!, $data: MenuUpdateInput!) {
                  updateMenu(where: { id: $id }, data: $data) { id priority }
                }
              `, { id: m.id, data: { priority: m.priority + 1 } })
            ),
          ]);
        }

        const data = await runGraphQL(`
          mutation UpdateMenu($id: ID!, $data: MenuUpdateInput!) {
            updateMenu(where: { id: $id }, data: $data) {
              id
              title
              link
              priority
              parent { id title }
            }
          }
        `, {
          id,
          data: {
            title,
            link: link || null,
            priority,
            parent: parentId ? { connect: { id: parentId } } : { disconnect: true },
          }
        });

        return res.status(200).json({ updateMenu: data.updateMenu });
      }

      case "DELETE": {
        const { id } = body;
        if (!id) return res.status(400).json({ message: "ID الزامی است" });

        const currentData = await runGraphQL(`
          query GetMenu($id: ID!) {
            menu(where: { id: $id }) {
              id
              priority
              parent { id }
            }
          }
        `, { id });

        const deletedPriority = currentData.menu.priority;
        const parentId = currentData.menu.parent?.id || null;

        await runGraphQL(`
          mutation DeleteMenu($id: ID!) {
            deleteMenu(where: { id: $id }) { id }
          }
        `, { id });

        const menusToUpdate = await runGraphQL(`
          query {
            menus {
              id
              priority
              parent { id }
            }
          }
        `);

        const affectedMenus = menusToUpdate.menus.filter(
          (m: any) => (m.parent?.id || null) === parentId && m.priority > deletedPriority
        );

        await Promise.all(
          affectedMenus.map((m: any) =>
            runGraphQL(`
              mutation UpdateMenuPriority($id: ID!, $data: MenuUpdateInput!) {
                updateMenu(where: { id: $id }, data: $data) { id priority }
              }
            `, { id: m.id, data: { priority: m.priority - 1 } })
          )
        );

        return res.status(200).json({ message: "منو با موفقیت حذف شد" });
      }
    }
  } catch (error: any) {
    console.error("Server error:", error);
    return res.status(500).json({ message: "Server Error", error: error.message || error });
  }
}
