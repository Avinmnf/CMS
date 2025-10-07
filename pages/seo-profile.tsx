'use client';

import { useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import PersonalProfileForm from "../components/organization/personal";
import OrganizationalProfileForm from "../components/organization/organize";

export default function ProfileForm() {
  const [type, setType] = useState<"personal" | "organizational">("personal");

  return (
    <AdminLayout>
      <div className="flex flex-col gap-2 mb-4">
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setType("personal")}
            className={`px-4 py-2 rounded ${type === "personal" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
          >
            شخصی
          </button>
          <button
            type="button"
            onClick={() => setType("organizational")}
            className={`px-4 py-2 rounded ${type === "organizational" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
          >
            سازمانی
          </button>
        </div>
        <p className="text-sm text-gray-600">
          اینکه آیا نماینده سایت یک شخص است یا یک سازمان را انتخاب کنید.
        </p>
      </div>

      {type === "personal" ? <PersonalProfileForm /> : <OrganizationalProfileForm />}
    </AdminLayout>
  );
}
