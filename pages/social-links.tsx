import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { request } from "graphql-request";
import {
  FaInstagram,
  FaXTwitter,
  FaTelegram,
  FaWhatsapp,
  FaLinkedin,
} from "react-icons/fa6";

const endpoint =
  process.env.NEXT_PUBLIC_GRAPHQL_URL ||
  "http://localhost:3000/api/graphql";

type SocialLinkType = {
  id: string;
  instagram: string[];
  x: string[];
  telegram: string[];
  whatsapp: string[];
  linkedin: string[];
};

export default function SocialLinksPage() {
  const [formData, setFormData] = useState<
    Omit<SocialLinkType, "id"> & { id?: string }
  >({
    instagram: [""],
    x: [""],
    telegram: [""],
    whatsapp: [""],
    linkedin: [""],
  });

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  // گرفتن داده‌ها از API
  useEffect(() => {
    async function fetchData() {
      try {
        const res = await request<{
          socialLinks: SocialLinkType[];
        }>(
          endpoint,
          `
          query {
            socialLinks {
              id
              instagram
              x
              telegram
              whatsapp
              linkedin
            }
          }
        `
        );

        if (res.socialLinks.length > 0) {
          const link = res.socialLinks[0];
          setFormData({
            id: link.id,
            instagram: Array.isArray(link.instagram)
              ? link.instagram
              : link.instagram
              ? [link.instagram]
              : [""],
            x: Array.isArray(link.x)
              ? link.x
              : link.x
              ? [link.x]
              : [""],
            telegram: Array.isArray(link.telegram)
              ? link.telegram
              : link.telegram
              ? [link.telegram]
              : [""],
            whatsapp: Array.isArray(link.whatsapp)
              ? link.whatsapp
              : link.whatsapp
              ? [link.whatsapp]
              : [""],
            linkedin: Array.isArray(link.linkedin)
              ? link.linkedin
              : link.linkedin
              ? [link.linkedin]
              : [""],
          });
        }
      } catch (error) {
        console.error("Error fetching social links:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleArrayChange = (
    key: keyof Omit<SocialLinkType, "id">,
    index: number,
    value: string
  ) => {
    const newArray = [...(formData[key] || [])];
    newArray[index] = value;
    setFormData({ ...formData, [key]: newArray });
  };

  const addArrayField = (key: keyof Omit<SocialLinkType, "id">) => {
    const newArray = [...(formData[key] || []), ""];
    setFormData({ ...formData, [key]: newArray });
  };

  const removeArrayField = (
    key: keyof Omit<SocialLinkType, "id">,
    index: number
  ) => {
    const newArray = (formData[key] || []).filter((_, i) => i !== index);
    setFormData({
      ...formData,
      [key]: newArray.length > 0 ? newArray : [""],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data = {
      instagram: formData.instagram.filter(Boolean),
      x: formData.x.filter(Boolean),
      telegram: formData.telegram.filter(Boolean),
      whatsapp: formData.whatsapp.filter(Boolean),
      linkedin: formData.linkedin.filter(Boolean),
    };

    try {
      if (formData.id) {
        await request(
          endpoint,
          `
          mutation UpdateSocialLink($id: ID!, $data: SocialLinkUpdateInput!) {
            updateSocialLink(where: { id: $id }, data: $data) {
              id
            }
          }
        `,
          { id: formData.id, data }
        );
      } else {
        const res = await request<{
          createSocialLink: { id: string };
        }>(
          endpoint,
          `
          mutation CreateSocialLink($data: SocialLinkCreateInput!) {
            createSocialLink(data: $data) {
              id
            }
          }
        `,
          { data }
        );
        setFormData((prev) => ({ ...prev, id: res.createSocialLink.id }));
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      console.error("Error saving data:", err);
    }
  };

  if (loading) return <div className="p-4">در حال بارگذاری...</div>;

  const socialFields: {
    key: keyof Omit<SocialLinkType, "id">;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: "instagram",
      label: "Instagram",
      icon: <FaInstagram className="text-pink-500" />,
    },
    { key: "x", label: "X (Twitter)", icon: <FaXTwitter className="text-black" /> },
    { key: "telegram", label: "Telegram", icon: <FaTelegram className="text-blue-500" /> },
    { key: "whatsapp", label: "WhatsApp", icon: <FaWhatsapp className="text-green-500" /> },
    { key: "linkedin", label: "LinkedIn", icon: <FaLinkedin className="text-blue-700" /> },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-semibold mb-4">اطلاعات حساب اجتماعی</h1>
      <form
        onSubmit={handleSubmit}
        className="space-y-6 max-w-xl w-full px-4"
      >
        {socialFields.map(({ key, label, icon }) => (
          <div key={key}>
            <label className="font-medium mb-2 flex items-center gap-2">
              {icon}
              <span>{label}</span>
            </label>
            {(formData[key]?.length ? formData[key] : [""]).map(
              (value, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 mb-2 items-center border border-gray-300 rounded p-2"
                >
                  <input
                    type="text"
                    className="flex-grow rounded px-3 py-2 border-none"
                    placeholder={`لینک ${label.toLowerCase()} را وارد کنید.`}
                    value={value}
                    onChange={(e) =>
                      handleArrayChange(key, idx, e.target.value)
                    }
                  />
                  <button
                    type="button"
                    onClick={() => removeArrayField(key, idx)}
                    className="text-red-500 font-bold px-2"
                    title="حذف"
                  >
                    ×
                  </button>
                </div>
              )
            )}
            <button
              type="button"
              onClick={() => addArrayField(key)}
              className="text-black hover:underline text-sm"
            >
              + افزودن لینک {label}
            </button>
          </div>
        ))}

        <button
          type="submit"
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
        >
          ذخیره
        </button>

        {success && (
          <p className="text-green-600 mt-2">با موفقیت ذخیره شد.</p>
        )}
      </form>
    </AdminLayout>
  );
}
