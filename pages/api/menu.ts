import { NextRequest, NextResponse } from 'next/server';

// داده‌های شبیه‌سازی‌شده در حافظه
let menus = [
  { id: '1', title: 'منوی اصلی' },
  { id: '2', title: 'فوتر سایت' },
  { id: '3', title: 'منوی موبایل' },
];

// GET: دریافت لیست فهرست‌ها
export async function GET() {
  return NextResponse.json(menus);
}

// POST: افزودن فهرست جدید
export async function POST(req: NextRequest) {
  const body = await req.json();
  const title = body.title?.trim();

  if (!title) {
    return NextResponse.json({ error: 'عنوان الزامی است.' }, { status: 400 });
  }

  const newMenu = {
    id: Date.now().toString(), // یا استفاده از uuid
    title,
  };

  menus.push(newMenu);

  return NextResponse.json(newMenu, { status: 201 });
}
