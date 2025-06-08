'use client';

import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AdminLayout from '../../../layout/AdminLayout';
import { gql, GraphQLClient } from 'graphql-request';

const client = new GraphQLClient(process.env.NEXT_PUBLIC_KEYSTONE_GRAPHQL_API!);

type MenuItemType = {
  id: string;
  title: string;
  url: string;
  parent?: { id: string } | null;
  sortOrder: number;
};

type GetMenuQuery = {
  menu: {
    id: string;
    title: string;
    menuItems: MenuItemType[];
  };
};

export default function EditMenuPage() {
  const params = useParams();
  const menuId = params.id as string;

  const [menuTitle, setMenuTitle] = useState('');
  const [menuItems, setMenuItems] = useState<MenuItemType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMenu();
  }, [menuId]);

  const fetchMenu = async () => {
    setLoading(true);

    const query = gql`
      query GetMenu($id: ID!) {
        menu(where: { id: $id }) {
          id
          title
          menuItems(orderBy: { sortOrder: asc }) {
            id
            title
            url
            parent {
              id
            }
            sortOrder
          }
        }
      }
    `;

    const data = await client.request<GetMenuQuery>(query, { id: menuId });

    setMenuTitle(data.menu.title);

    const items: MenuItemType[] = data.menu.menuItems.map((item) => ({
      id: item.id,
      title: item.title,
      url: item.url,
      parent: item.parent,
      sortOrder: item.sortOrder ?? 0,
    }));

    setMenuItems(items);
    setLoading(false);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const newItems = Array.from(menuItems);
    const [removed] = newItems.splice(result.source.index, 1);
    newItems.splice(result.destination.index, 0, removed);

    const updatedItems = newItems.map((item, index) => ({
      ...item,
      sortOrder: index,
    }));

    setMenuItems(updatedItems);
  };

  const saveMenu = async () => {
    for (const item of menuItems) {
      const mutation = gql`
        mutation UpdateMenuItem($id: ID!, $sortOrder: Int) {
          updateMenuItem(
            where: { id: $id }
            data: {
              sortOrder: $sortOrder
            }
          ) {
            id
          }
        }
      `;
      await client.request(mutation, {
        id: item.id,
        sortOrder: item.sortOrder,
      });
    }

    alert('Menu saved!');
    fetchMenu();
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6">ویرایش فهرست: {menuTitle}</h1>

        <div className="mb-4">
          <button
            onClick={saveMenu}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            ذخیره تغییرات
          </button>
        </div>

        {loading ? (
          <p>در حال بارگذاری...</p>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="menu">
              {(provided) => (
                <ul
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="border rounded p-4 bg-white space-y-2"
                >
                  {menuItems.map((item, index) => (
                    <Draggable key={item.id} draggableId={item.id} index={index}>
                      {(provided) => (
                        <li
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          ref={provided.innerRef}
                          className="border p-2 rounded shadow-sm bg-gray-50 flex justify-between"
                        >
                          <div>
                            <strong>{item.title}</strong> <small>({item.url})</small>
                          </div>
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ul>
              )}
            </Droppable>
          </DragDropContext>
        )}
      </div>
    </AdminLayout>
  );
}
