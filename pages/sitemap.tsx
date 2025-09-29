'use client';
import { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";

type DataKey =
  | "pages"
  | "posts"
  | "category"
  | "products"
  | "productCategory"
  | "users"
  | "organizational"
  | "personalProfile"
  | "image"
  | "tag"
  | "linksCount";

type ModalItem = {
  id: string;
  title?: string;
  name?: string;
  imageUrl?: string | null;
  excludeFromSitemap: boolean;
};

export default function SitemapForm() {
  const [checkboxData, setCheckboxData] = useState<
    Record<Exclude<DataKey, "linksCount">, boolean>
  >({
    pages: false,
    posts: false,
    category: false,
    products: false,
    productCategory: false,
    users: false,
    organizational: false,
    personalProfile: false,
    image: false,
    tag: false,
  });

  const [linksCount, setLinksCount] = useState<number>(200);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalItems, setModalItems] = useState<ModalItem[]>([]);
  const [currentKey, setCurrentKey] = useState<Exclude<DataKey, "linksCount"> | null>(null);

  // --- Map Key ---
  const mapKeyToList = (key: Exclude<DataKey, "linksCount">) => {
    switch (key) {
      case "pages": return "pages";
      case "posts": return "posts";
      case "category": return "categories";
      case "products": return "products";
      case "productCategory": return "productCategories";
      case "users": return "users";
      case "organizational": return "organizationals";
      case "personalProfile": return "personalProfiles";
      case "image": return "images";
      case "tag": return "tags";
      default: return "";
    }
  };

  // --- Load saved state from localStorage ---
  useEffect(() => {
    const savedCheckbox = localStorage.getItem("sitemap-checkbox");
    if (savedCheckbox) {
      setCheckboxData(JSON.parse(savedCheckbox));
    }

    const savedLinks = localStorage.getItem("sitemap-linksCount");
    if (savedLinks) setLinksCount(parseInt(savedLinks));

    const fetchLinksCount = async () => {
      try {
        const res = await fetch("/api/sitemap?listKey=linksCount");
        const data = await res.json();
        if (
          data.success &&
          data.siteLinksCount &&
          typeof data.siteLinksCount.linksCount === "number"
        ) {
          setLinksCount(data.siteLinksCount.linksCount);
        }
      } catch (err) {
        console.error("Error fetching linksCount:", err);
      }
    };
    fetchLinksCount();
  }, []);

  // --- Save to localStorage when state changes ---
  useEffect(() => {
    localStorage.setItem("sitemap-checkbox", JSON.stringify(checkboxData));
  }, [checkboxData]);

  useEffect(() => {
    localStorage.setItem("sitemap-linksCount", linksCount.toString());
  }, [linksCount]);

  const openModal = async (key: Exclude<DataKey, "linksCount">, title: string) => {
    setModalTitle(title);
    setCurrentKey(key);
    setModalOpen(true);

    const listKey = mapKeyToList(key);
    if (!listKey) return;

    const saved = localStorage.getItem(`sitemap-modal-items-${key}`);
    const savedItems: ModalItem[] = saved ? JSON.parse(saved) : [];

    const res = await fetch(`/api/sitemap?listKey=${listKey}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.data)) {
      let items = data.data;
      if (key === "users") {
        items = items.filter((u: any) => u.role?.name === "author");
      }

      setModalItems(
        items.map((item: any) => {
          const existing = savedItems.find((s) => s.id === item.id);
          return {
            id: item.id,
            title: item.title,
            imageUrl: item.imageUrl || item.logoUrl || null,
            name: item.name,
            excludeFromSitemap: existing ? existing.excludeFromSitemap : false,
          };
        })
      );
    } else {
      setModalItems([]);
    }
  };

  // وقتی modalItems تغییر کنه، فقط برای همون key ذخیره میشه
  useEffect(() => {
    if (currentKey) {
      localStorage.setItem(
        `sitemap-modal-items-${currentKey}`,
        JSON.stringify(modalItems)
      );
    }
  }, [modalItems, currentKey]);

  const toggleItemCheckbox = (id: string) => {
    setModalItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, excludeFromSitemap: !item.excludeFromSitemap }
          : item
      )
    );
  };

  const saveModalChanges = () => {
    if (currentKey) {
      // فقط checkbox section فعلی آپدیت بشه
      const anyIncluded = modalItems.some(item => !item.excludeFromSitemap);
      setCheckboxData((prev) => ({ ...prev, [currentKey]: anyIncluded }));
    }
    setModalOpen(false);
  };

  const handleCheckbox = (key: Exclude<DataKey, "linksCount">) => {
    setCheckboxData((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleInput = (value: number) => {
    setLinksCount(isNaN(value) ? 0 : value);
  };

  // --- Sections ---
  const sections: {
    title: string;
    items: { label: string; key: Exclude<DataKey, "linksCount"> }[];
  }[] = [
    { title: "تنظیمات سایت مپ برگه‌ها", items: [{ label: "صفحات سایت", key: "pages" }] },
    {
      title: "تنظیمات سایت مپ مقالات",
      items: [
        { label: "مقالات سایت", key: "posts" },
        { label: "دسته‌بندی مقالات", key: "category" },
        { label: "تگ مقالات", key: "tag" },
      ],
    },
    {
      title: "تنظیمات سایت مپ محصولات",
      items: [
        { label: "محصولات", key: "products" },
        { label: "دسته‌بندی محصولات", key: "productCategory" },
      ],
    },
    { title: "تنظیمات سایت مپ کاربران", items: [{ label: "نویسندگان", key: "users" }] },
    {
      title: "تنظیمات سایت مپ کسب و کار",
      items: [
        { label: "سازمانی", key: "organizational" },
        { label: "شخصی", key: "personalProfile" },
      ],
    },
    { title: "تصاویر سایت مپ", items: [{ label: "نمایش تصاویر سایت مپ", key: "image" }] },
  ];

  const handleSave = async () => {
    const updates: any[] = [];

    for (const section of sections) {
      for (const item of section.items) {
        const listKey = mapKeyToList(item.key);
        if (!listKey) continue;

        const resGet = await fetch(`/api/sitemap?listKey=${listKey}`);
        const dataGet = await resGet.json();
        if (!dataGet.success || !dataGet.data || dataGet.data.length === 0) continue;

        const itemsToUpdate = dataGet.data.map((d: any) => {
          const modalItem = modalItems.find((m) => m.id === d.id);
          return {
            id: d.id,
            includeInSitemap: modalItem ? !modalItem.excludeFromSitemap : true,
            imageUrl: d.imageUrl || d.logoUrl || null,
          };
        });

        itemsToUpdate.forEach((d: any) => {
          updates.push({
            listKey,
            itemId: d.id,
            includeInSitemap: d.includeInSitemap,
            // ✅ فقط همون آیتمی که تیک زده شده false میشه
            isIndexed: d.includeInSitemap,
            imageUrl: d.imageUrl,
          });
        });
      }
    }

    updates.push({ listKey: "linksCount", value: linksCount });

    if (updates.length === 0) {
      alert("هیچ آیتمی برای بروزرسانی وجود ندارد.");
      return;
    }

    const res = await fetch("/api/sitemap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });

    const result = await res.json();
    console.log("Sitemap saved:", result);
    alert("تنظیمات سایت مپ ذخیره شد");
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6 flex flex-col items-start">
        <h1 className="text-2xl font-bold mb-4 text-gray-800">تنظیمات سایت مپ</h1>

        {sections.map((section) => (
          <div
            key={section.title}
            className="p-4 border rounded-lg shadow-sm bg-white w-full max-w-md mr-4"
          >
            <h2 className="text-lg font-semibold text-gray-700 mr-4">
              {section.title}
            </h2>
            <div className="flex flex-row gap-1 mt-2 flex-wrap">
              {section.items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center p-2 border rounded min-w-[160px] gap-2"
                >
                  <input
                    type="checkbox"
                    checked={checkboxData[item.key]}
                    onChange={() => handleCheckbox(item.key)}
                    className="w-5 h-5 accent-blue-500"
                  />
                  <span className="text-gray-800">{item.label}</span>

                  {item.key !== "image" && (
                    <button
                      type="button"
                      onClick={() => openModal(item.key, item.label)}
                      className="text-blue-500 hover:text-blue-700"
                    >
                      ✏️
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="p-4 border rounded-lg shadow-sm bg-white w-full max-w-md">
          <h2 className="text-lg font-semibold text-gray-700">
            تعداد پیوندها در نقشه سایت
          </h2>
          <input
            type="number"
            value={linksCount}
            onChange={(e) => handleInput(parseInt(e.target.value))}
            className="border rounded px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400 mt-2"
          />
        </div>

        <button
          onClick={handleSave}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
        >
          ذخیره تغییرات
        </button>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-[600px] max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">{modalTitle}</h3>
            {modalItems.length > 0 ? (
              <ul className="space-y-2">
                {modalItems.map((item) => (
                  <li
                    key={item.id}
                    className="p-2 border rounded flex items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      checked={!!item.excludeFromSitemap}
                      onChange={() => toggleItemCheckbox(item.id)}
                      className="w-4 h-4 accent-blue-500"
                    />
                    <span>{item.title || item.name || item.id}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500">هیچ آیتمی پیدا نشد.</p>
            )}
            <div className="mt-4 flex justify-between">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
              >
                بستن
              </button>
              <button
                onClick={saveModalChanges}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
              >
                ذخیره تغییرات
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
