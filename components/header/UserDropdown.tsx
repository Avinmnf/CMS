"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { useRouter } from "next/navigation";
import { User } from "lucide-react";

type User = {
  id: string;
  name: string;
  email: string;
  imageUrl?: string;
};

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const saved = localStorage.getItem("loggedInUser");
    if (saved) {
      const parsed: User = JSON.parse(saved);

      // اگر imageUrl نداشت، پیش‌فرض بده
      if (!parsed.imageUrl) {
        parsed.imageUrl = "/images/default-user.png";
      }

      setUser(parsed);

      // اگر می‌خواهی از سرور بروز بگیری:
      fetch(`/api/users/${parsed.id}`)
        .then((res) => res.json())
        .then((data: User) => {
          if (data.imageUrl) {
            setUser(data);
            localStorage.setItem("loggedInUser", JSON.stringify(data));
          }
        })
        .catch(() => {
          // در صورت خطا، همان localStorage باقی بماند
        });
    }
  }, []);

  const handleLogout = async () => {
    await fetch("/api/logout");
    localStorage.removeItem("loggedInUser");
    router.push("/login");
  };

  const toggleDropdown = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  const closeDropdown = () => {
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dark:text-gray-400"
      >
        <span className="mr-3 ml-2 overflow-hidden rounded-full h-11 w-11">
          <img
            src={user?.imageUrl || "/images/default-user.png"}
            alt={user?.name || "User"}
            className="h-11 w-11 rounded-full object-cover"
          />
        </span>

        <div className="flex flex-col items-start ml-2">
          <span className="font-medium text-sm text-gray-800 dark:text-gray-300">
            {user?.name || "کاربر"}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {user?.email || "example@email.com"}
          </span>
        </div>
        <svg
          className={`stroke-gray-500 dark:stroke-gray-400 ml-1 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-1/2 translate-x-1/2 mt-2 w-64 rounded-2xl border border-gray-200 bg-white p-3 shadow-lg dark:border-gray-800 dark:bg-gray-800"
      >
        <div className="mb-2">
          <span className="block font-medium text-gray-700 text-sm dark:text-gray-300">
            {user?.name || "کاربر"}
          </span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">
            {user?.email || "example@email.com"}
          </span>
         <span className="block text-xs text-gray-500 dark:text-gray-400">
            {user?.imageUrl ? (
              <img src={user?.imageUrl} className="w-10 h-10 rounded-full object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gray-200"></div>
            )}
          </span>

        </div>

        <DropdownItem
          onClick={() => {
            router.push("/profile");
            closeDropdown();
          }}
        >
          ویرایش پروفایل
        </DropdownItem>

        <DropdownItem
          onClick={handleLogout}
          className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          خروج
        </DropdownItem>
      </Dropdown>
    </div>
  );
}
