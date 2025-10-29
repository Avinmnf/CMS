"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Image from "next/image";

export default function UserDropdown() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dropdown = useRef<HTMLDivElement>(null);

  // ✅ Close dropdown when clicking outside
  useEffect(() => {
    const clickHandler = (e: MouseEvent) => {
      if (!dropdownOpen) return;
      if (
        dropdown.current &&
        !dropdown.current.contains(e.target as Node) &&
        !trigger.current?.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", clickHandler);
    return () => document.removeEventListener("click", clickHandler);
  }, [dropdownOpen]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  // ✅ If user is null (not loaded or logged out)
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-full bg-gray-200" />
        <span>در حال بارگذاری...</span>
      </div>
    );
  }

  return (
    <div className="relative inline-flex">
      <button
        ref={trigger}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="inline-flex justify-center items-center group"
      >
        <div className="flex items-center justify-center gap-2">
          {user.imageUrl ? (
            <img
              src={user.imageUrl}
              alt={user.name}
              width={40}
              height={40}
              className="rounded-full object-cover"
            />
          ) : (
            <svg
              className="w-8 h-8"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
              <g
                id="SVGRepo_tracerCarrier"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></g>
              <g id="SVGRepo_iconCarrier">
                {" "}
                <path
                  opacity="0.5"
                  d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z"
                  fill="#1C274C"
                ></path>{" "}
                <path
                  d="M16.807 19.0112C15.4398 19.9504 13.7841 20.5 12 20.5C10.2159 20.5 8.56023 19.9503 7.193 19.0111C6.58915 18.5963 6.33109 17.8062 6.68219 17.1632C7.41001 15.8302 8.90973 15 12 15C15.0903 15 16.59 15.8303 17.3178 17.1632C17.6689 17.8062 17.4108 18.5964 16.807 19.0112Z"
                  fill="#1C274C"
                ></path>{" "}
                <path
                  d="M12 12C13.6569 12 15 10.6569 15 9C15 7.34315 13.6569 6 12 6C10.3432 6 9.00004 7.34315 9.00004 9C9.00004 10.6569 10.3432 12 12 12Z"
                  fill="#1C274C"
                ></path>{" "}
              </g>
            </svg>
          )}
          <span className="truncate ml-2 text-sm font-medium group-hover:text-slate-800">
            {user.name || "مدیر"}
          </span>
          <svg
            className="w-3 h-3 shrink-0 ml-1 fill-current text-slate-400"
            viewBox="0 0 12 12"
          >
            <path d="M5.9 7.9L2.7 4.7 4.1 3.3 5.9 5.1 7.7 3.3 9.1 4.7z" />
          </svg>
        </div>
      </button>

      {dropdownOpen && (
        <div
          ref={dropdown}
          className="absolute -left-10 top-full z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-black/5 transition-all animate-fadeIn"
        >
          {/* User info */}
          <div className="px-4 py-3 border-b border-slate-100 flex flex-col items-start">
            <div className="font-semibold text-slate-800 text-sm">
              {user.name || "مدیر"}
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate w-full">
              {user.email}
            </div>
          </div>

          {/* Actions */}
          <ul className="py-2">
            <li>
              <button
                onClick={handleLogout}
                className="flex items-center w-full px-4 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-500 transition-colors duration-200"
              >
                <svg
                  className="w-4 h-4 ml-2 text-red-400 group-hover:text-red-500 transition-colors"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M15 12L2 12M2 12L5.5 9M2 12L5.5 15"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9.00195 7C9.01406 4.82497 9.11051 3.64706 9.87889 2.87868C10.7576 2 12.1718 2 15.0002 2L16.0002 2C18.8286 2 20.2429 2 21.1215 2.87868C22.0002 3.75736 22.0002 5.17157 22.0002 8L22.0002 16C22.0002 18.8284 22.0002 20.2426 21.1215 21.1213C20.3531 21.8897 19.1752 21.9862 17 21.9983M9.00195 17C9.01406 19.175 9.11051 20.3529 9.87889 21.1213C10.5202 21.7626 11.4467 21.9359 13 21.9827"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                خروج از حساب کاربری
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
