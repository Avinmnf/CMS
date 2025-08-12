import AiContentGenerator from "@/components/AiContentGenerator";
import AdminLayout from "@/layout/AdminLayout";


export default function aiContentGenerator() {

  // Dynamic class for main content margin based on sidebar state


  return (
    <AdminLayout>
    <div>
        <h1>صفحه تست AI</h1>
        <AiContentGenerator />
    </div>
    </AdminLayout>
  );
}
