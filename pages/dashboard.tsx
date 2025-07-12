import { GetServerSideProps } from 'next';
import { getTokenFromCookies } from '@/lib/auth';
import AdminLayout from "../layout/AdminLayout";
import LineChartOne from '@/components/charts/line/LineChartOne';
import ChartTab from '@/components/common/ChartTab';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import RecentOrders from '@/components/ecommerce/RecentOrders';
import PageViewsTable from './PageViewsTable';
import { EcommerceMetrics } from '@/components/ecommerce/EcommerceMetrics';
type Props = {
  user: { id: string; name: string };
};

export default function DashboardPage({ user }: Props) {
  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-100 p-8">
        <PageBreadcrumb pageTitle="داشبورد" />

        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6">
          <h1 className="text-3xl font-bold mb-2 text-gray-800">
            سلام، {user.name} 👋
          </h1>
          <p className="text-gray-600">به پنل مدیریت خوش اومدی!</p>
        </div>

        {/* چارت + تب */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-700">گزارش فروش</h2>
            <ChartTab />
          </div>
          <LineChartOne />
          <div className='mt-10'>
            <EcommerceMetrics />
          </div>
        </div>

        {/* 🆕 لیست سفارشات اخیر */}
        <div className="mt-10">
          <RecentOrders />
        </div>
        <div className="mt-10">
          <PageViewsTable />
        </div>

      </div>
    </AdminLayout>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const token = getTokenFromCookies(context);

  if (!token) {
    return {
      redirect: { destination: '/login', permanent: false },
    };
  }

  const response = await fetch('http://localhost:3000/api/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `keystonejs-session=${token}`,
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
