"use client";

import React from "react";
import UserInfoCard from "@/components/user-profile/UserInfoCard";
import AdminLayout from "@/layout/AdminLayout";


export default function ProfilePage() {
  return (
    <AdminLayout>
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">My Profile</h1>
      <UserInfoCard />
    </div>
    </AdminLayout>
  );
}
