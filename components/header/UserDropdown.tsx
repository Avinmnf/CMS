'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Image from 'next/image';

export default function UserDropdown() {
  const { user } = useAuth();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const trigger = useRef<any>(null);
  const dropdown = useRef<any>(null);

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
      router.push('/login');
    } catch (err) {
      console.error('❌ Logout failed:', err);
    }
  };

  return (
    <div className="relative inline-flex">
      <button
        ref={trigger}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="inline-flex justify-center items-center group"
      >
        <Image
          className="w-8 h-8 rounded-full"
          src="/images/user-avatar.png"
          alt="User"
          width={300}
          height={320}
        />
        <div className="flex items-center truncate">
          <span className="truncate ml-2 text-sm font-medium group-hover:text-slate-800">
            {user?.name || 'مدیر'}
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
          className="origin-top-left z-10 absolute top-full right-0 w-48 bg-white border border-slate-200 py-1.5 rounded shadow-lg overflow-hidden mt-1"
        >
          <div className="pt-0.5 pb-2 px-3 mb-1 border-b border-slate-200">
            <div className="font-medium text-slate-800">{user?.name || 'مدیر'}</div>
            <div className="text-xs text-slate-500 italic">{user?.email}</div>
          </div>
          <ul>
            <li>
              <button
                onClick={handleLogout}
                className="font-medium text-sm text-red-500 hover:text-red-600 flex items-center py-1 px-3 w-full"
              >
                خروج
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
