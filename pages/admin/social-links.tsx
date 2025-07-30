// pages/admin/social-links.tsx
import { useEffect, useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import { gql, request } from 'graphql-request';
import {
  FaInstagram,
  FaXTwitter,
  FaTelegram,
  FaWhatsapp,
  FaLinkedin,
} from 'react-icons/fa6';

const endpoint = 'http://localhost:3000/api/graphql';

const FETCH_SOCIAL_LINK = gql`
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
`;

const CREATE_SOCIAL_LINK = gql`
  mutation CreateSocialLink($data: SocialLinkCreateInput!) {
    createSocialLink(data: $data) {
      id
    }
  }
`;

const UPDATE_SOCIAL_LINK = gql`
  mutation UpdateSocialLink($id: ID!, $data: SocialLinkUpdateInput!) {
    updateSocialLink(where: { id: $id }, data: $data) {
      id
    }
  }
`;

type SocialLinkType = {
  id: string;
  instagram: string[];
  x: string[];
  telegram: string[];
  whatsapp: string[];
  linkedin: string[];
};

export default function SocialLinksPage() {
  const [formData, setFormData] = useState<Omit<SocialLinkType, 'id'> & { id?: string }>({
    instagram: [''],
    x: [''],
    telegram: [''],
    whatsapp: [''],
    linkedin: [''],
  });

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        type SocialLinksResponse = {
          socialLinks: SocialLinkType[];
        };

        const res = await request<SocialLinksResponse>(endpoint, FETCH_SOCIAL_LINK);

        if (res.socialLinks.length > 0) {
          const link = res.socialLinks[0];
          setFormData({
            id: link.id,
            instagram: Array.isArray(link.instagram) ? link.instagram : link.instagram ? [link.instagram] : [''],
            x: Array.isArray(link.x) ? link.x : link.x ? [link.x] : [''],
            telegram: Array.isArray(link.telegram) ? link.telegram : link.telegram ? [link.telegram] : [''],
            whatsapp: Array.isArray(link.whatsapp) ? link.whatsapp : link.whatsapp ? [link.whatsapp] : [''],
            linkedin: Array.isArray(link.linkedin) ? link.linkedin : link.linkedin ? [link.linkedin] : [''],
          });
        }
      } catch (error) {
        console.error('Error fetching social links:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // تابع تغییر مقدار یک لینک در آرایه مربوط به key مشخص
  const handleArrayChange = (key: keyof Omit<SocialLinkType, 'id'>, index: number, value: string) => {
    const newArray = [...(formData[key] || [])];
    newArray[index] = value;
    setFormData({ ...formData, [key]: newArray });
  };

  // افزودن یک فیلد جدید به آرایه key مشخص
  const addArrayField = (key: keyof Omit<SocialLinkType, 'id'>) => {
    const newArray = [...(formData[key] || []), ''];
    setFormData({ ...formData, [key]: newArray });
  };

  // حذف فیلد در آرایه مربوط به key مشخص و ایندکس مشخص
  const removeArrayField = (key: keyof Omit<SocialLinkType, 'id'>, index: number) => {
    const newArray = (formData[key] || []).filter((_, i) => i !== index);
    setFormData({ ...formData, [key]: newArray.length > 0 ? newArray : [''] });
  };

  // تغییر فیلدهای تک مقداری (غیر آرایه‌ای)
  // چون الان همه آرایه‌ان، این متد برای فیلدهای آرایه استفاده نمیشه. میشه حذف کرد ولی چون خواستی چیزی حذف نشه گذاشتم
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // فقط لینک‌های غیر خالی رو ارسال کن
    const data = {
      instagram: formData.instagram.filter(Boolean),
      x: formData.x.filter(Boolean),
      telegram: formData.telegram.filter(Boolean),
      whatsapp: formData.whatsapp.filter(Boolean),
      linkedin: formData.linkedin.filter(Boolean),
    };

    try {
      if (formData.id) {
        await request(endpoint, UPDATE_SOCIAL_LINK, { id: formData.id, data });
      } else {
        const res = await request<{ createSocialLink: { id: string } }>(
          endpoint,
          CREATE_SOCIAL_LINK,
          { data }
        );
        setFormData((prev) => ({ ...prev, id: res.createSocialLink.id }));
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      console.error('Error saving data:', err);
    }
  };

  if (loading) return <div className="p-4">در حال بارگذاری...</div>;

  const socialFields: {
    key: keyof Omit<SocialLinkType, 'id'>;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { key: 'instagram', label: 'Instagram', icon: <FaInstagram className="text-pink-500" /> },
    { key: 'x', label: 'X (Twitter)', icon: <FaXTwitter className="text-black" /> },
    { key: 'telegram', label: 'Telegram', icon: <FaTelegram className="text-blue-500" /> },
    { key: 'whatsapp', label: 'WhatsApp', icon: <FaWhatsapp className="text-green-500" /> },
    { key: 'linkedin', label: 'LinkedIn', icon: <FaLinkedin className="text-blue-700" /> },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-semibold mb-4">اطلاعات حساب اجتماعی</h1>
      <form onSubmit={handleSubmit} className="space-y-6 max-w-xl mx-auto">
        {socialFields.map(({ key, label, icon }) => (
          <div key={key}>
            <label className=" font-medium mb-2 flex items-center gap-2">
              {icon}
              <span>{label}</span>
            </label>
            {(formData[key] || []).map((value, idx) => (
              <div key={idx} className="flex gap-2 mb-2 items-center">
                <input
                  type="text"
                  className="flex-grow border border-gray-300 rounded px-3 py-2"
                  placeholder={`لینک ${label} ${idx + 1}`}
                  value={value}
                  onChange={(e) => handleArrayChange(key, idx, e.target.value)}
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
            ))}
            <button
              type="button"
              onClick={() => addArrayField(key)}
              className="text-blue-600 hover:underline text-sm"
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

        {success && <p className="text-green-600 mt-2">با موفقیت ذخیره شد.</p>}
      </form>
    </AdminLayout>
  );
}