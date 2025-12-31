'use client';

import { useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
<<<<<<< HEAD
import PersonalProfileForm from "../components/organization/personal";
import OrganizationalProfileForm from "../components/organization/organize";

export default function ProfileForm() {
  const [type, setType] = useState<"personal" | "organizational">("personal");
=======
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";
type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};
export default function ProfileForm() {
  const [type, setType] = useState<"personal" | "organizational">("personal");
  const [loading, setLoading] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  // فیلدهای مشترک
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("");

  // فیلدهای سازمانی
  const [organizationName, setOrganizationName] = useState("");
  const [websiteName, setWebsiteName] = useState("");
  const [websiteAlternateName, setWebsiteAlternateName] = useState("");
  const [websiteDescription, setWebsiteDescription] = useState("");
  const [businessType, setBusinessType] = useState("شرکت خصوصی");
  const [url, setUrl] = useState("");

  // لوگو
  const [logoUrl, setLogoUrl] = useState("");
  const [logoWidth, setLogoWidth] = useState(200);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  // گرفتن لیست پوشه‌ها
  useEffect(() => {
    fetch("/api/folders")
      .then(res => res.json())
      .then(data => {
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      })
      .catch(console.error);
  }, []);

  // گرفتن اطلاعات پروفایل
useEffect(() => {
  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/seo-profile?type=${type}`);
      const result = await res.json();
      const dataItem =
        type === "personal" ? result.personalProfiles?.[0] : result.organizationals?.[0];

      if (dataItem) {
        setProfileId(dataItem.id || null);
        setFullName(dataItem.fullName || "");
        setEmail(dataItem.email || "");
        setPhone(dataItem.phone || "");
        setAddress(dataItem.address || "");
        setCity(dataItem.city || "");
        setCountryCode(dataItem.countryCode || "");
        setPostalCode(dataItem.postalCode || "");
        setCountry(dataItem.country || "");
        setLogoUrl(dataItem.logoUrl || "");
        setLogoWidth(dataItem.logoWidth || 200);

        if (type === "organizational") {
          setOrganizationName(dataItem.organizationName || "");
          setWebsiteName(dataItem.websiteName || "");
          setWebsiteAlternateName(dataItem.websiteAlternateName || "");
          setWebsiteDescription(dataItem.websiteDescription || "");
          setBusinessType(dataItem.businessType || "شرکت خصوصی");
          setUrl(dataItem.url || "");
        }
      } else {
        // فقط stateهای مرتبط با نوع خودشون خالی بشه
        if (type === "personal") {
          setProfileId(null);
          setFullName("");
          setEmail("");
          setPhone("");
          setAddress("");
          setCity("");
          setCountryCode("");
          setPostalCode("");
          setCountry("");
          setLogoUrl("");
          setLogoWidth(200);
        } else {
          setProfileId(null);
          setOrganizationName("");
          setWebsiteName("");
          setWebsiteAlternateName("");
          setWebsiteDescription("");
          setBusinessType("شرکت خصوصی");
          setUrl("");
          setLogoUrl("");
          setLogoWidth(200);
        }
      }
    } catch (error) {
      console.error("Fetch profile error:", error);
    }
    setLoading(false);
  };
  fetchProfile();
}, [type]);


  const resetForm = () => {
    setProfileId(null);
    setFullName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setCountryCode("");
    setPostalCode("");
    setCountry("");
    setOrganizationName("");
    setWebsiteName("");
    setWebsiteAlternateName("");
    setWebsiteDescription("");
    setBusinessType("شرکت خصوصی");
    setUrl("");
    setLogoUrl("");
    setLogoWidth(200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    const basePayload = {
      type,
      id: profileId,
      fullName,
      email,
      phone,
      address,
      city,
      countryCode,
      postalCode,
      country,
      logoUrl,
      logoWidth,
    };

    const payload =
      type === "personal"
        ? basePayload
        : {
            ...basePayload,
            organizationName,
            websiteName,
            websiteAlternateName,
            websiteDescription,
            businessType,
            url,
          };

    try {
      const method = profileId ? "PUT" : "POST";
      const res = await fetch("/api/seo-profile", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (res.ok) {
        setMessage("✅ با موفقیت ذخیره شد!");
    if (!profileId) {
  const newId =
    type === "personal"
      ? result.data?.createPersonalProfile?.id
      : result.data?.createOrganizational?.id;
  setProfileId(newId || null);
}

      } else {
        setMessage(result.message || "❌ خطا در ذخیره اطلاعات");
      }
    } catch (err) {
      setMessage("❌ خطای شبکه یا سرور");
    }
  };
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341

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
