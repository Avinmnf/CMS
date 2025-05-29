import { GetServerSideProps } from 'next';
import { getTokenFromCookies } from '@/lib/auth';
import AdminLayout from "../layout/AdminLayout";

type Props = {
    user: { id: string; name: string };
};
const handleLogout = async () => {
    await fetch('/api/logout');
    window.location.href = '/login';
};
export default function DashboardPage({ user }: Props) {
    return (
        <AdminLayout>
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6">
                <h1 className="text-3xl font-bold mb-2 text-gray-800">
                    سلام، {user.name} 👋
                </h1>
                <p className="text-gray-600">به پنل مدیریت خوش اومدی!</p>
             
            </div>
        </div>
        </AdminLayout>
    );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
    const token = getTokenFromCookies(context);
    console.log(token);
    if (!token) {
        return {
            redirect: { destination: '/login', permanent: false },
        };
    }
    console.log('Token from cookie:', token);
    const response = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Cookie: `keystonejs-session=${token}`,  // ✅ درست شد
        },
        body: JSON.stringify({
            query: `
        query {
          authenticatedItem {
            ... on User {
              id
              name
              email
            }
          }
        }
      `,
        }),
    });

    const json = await response.json();
    const user = json.data?.authenticatedItem;

    if (!user) {
        return {
            redirect: { destination: '/login', permanent: false },
        };
    }
    return {
        props: { user },
    };
};