"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import ImageSelector from "@/components/uppy/imageselector";

export default function ProfileForm() {
  const [type, setType] = useState<"personal" | "organizational">("personal");

  // فیلدهای شخصی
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

  const [logoUrl, setLogoUrl] = useState("");
  const [logoWidth, setLogoWidth] = useState(200);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  type SelectedImage = { id: string; url: string };
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);

  const [message, setMessage] = useState("");
  const [profileId, setProfileId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchFolders() {
      const res = await fetch("/api/folders");
      if (res.ok) {
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      }
    }
    fetchFolders();
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      let query = "";
      if (type === "personal") {
        query = `
          query {
            personalProfiles {
              id
              fullName
              email
              phone
              address
              city
              countryCode
              postalCode
              country
              logoUrl
              logoWidth
            }
          }
        `;
      } else {
        query = `
          query {
            organizationals {
              id
              fullName
              organizationName
              websiteName
              websiteAlternateName
              websiteDescription
              email
              phone
              url
              address
              city
              countryCode
              postalCode
              country
              businessType
              logoUrl
              logoWidth
            }
          }
        `;
      }

      try {
        const res = await fetch("http://localhost:3000/api/graphql", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
        });

        const result = await res.json();
        let dataItem = type === "personal" ? result.data.personalProfiles?.[0] : result.data.organizationals?.[0];

        if (dataItem) {
          setProfileId(dataItem.id);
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
        }
      } catch (error) {
        console.error("Fetch profile error:", error);
      }
    };
    fetchProfile();
  }, [type]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let mutation = "";
    let variables: Record<string, any> = {};

    if (type === "personal") {
      if (profileId) {
        mutation = `mutation($id: ID!, $fullName: String!, $email: String!, $phone: String, $address: String, $city: String, $countryCode: String, $postalCode: String, $country: String, $logoUrl: String, $logoWidth: Int) {
          updatePersonalProfile(where: { id: $id }, data: { fullName: $fullName, email: $email, phone: $phone, address: $address, city: $city, countryCode: $countryCode, postalCode: $postalCode, country: $country, logoUrl: $logoUrl, logoWidth: $logoWidth }) { id }
        }`;
        variables = { id: profileId, fullName, email, phone, address, city, countryCode, postalCode, country, logoUrl, logoWidth };
      } else {
        mutation = `mutation($fullName: String!, $email: String!, $phone: String, $address: String, $city: String, $countryCode: String, $postalCode: String, $country: String, $logoUrl: String, $logoWidth: Int) {
          createPersonalProfile(data: { fullName: $fullName, email: $email, phone: $phone, address: $address, city: $city, countryCode: $countryCode, postalCode: $postalCode, country: $country, logoUrl: $logoUrl, logoWidth: $logoWidth }) { id }
        }`;
        variables = { fullName, email, phone, address, city, countryCode, postalCode, country, logoUrl, logoWidth };
      }
    } else {
      if (profileId) {
        mutation = `mutation($id: ID!, $fullName: String!, $organizationName: String, $websiteName: String, $websiteAlternateName: String, $websiteDescription: String, $email: String!, $phone: String, $address: String, $city: String, $countryCode: String, $postalCode: String, $country: String, $businessType: String, $url: String!, $logoUrl: String, $logoWidth: Int) {
          updateOrganizational(where: { id: $id }, data: { fullName: $fullName, organizationName: $organizationName, websiteName: $websiteName, websiteAlternateName: $websiteAlternateName, websiteDescription: $websiteDescription, email: $email, phone: $phone, address: $address, city: $city, countryCode: $countryCode, postalCode: $postalCode, country: $country, businessType: $businessType, url: $url, logoUrl: $logoUrl, logoWidth: $logoWidth }) { id }
        }`;
        variables = { id: profileId, fullName, organizationName, websiteName, websiteAlternateName, websiteDescription, email, phone, address, city, countryCode, postalCode, country, businessType, url, logoUrl, logoWidth };
      } else {
        mutation = `mutation($fullName: String!, $organizationName: String, $websiteName: String, $websiteAlternateName: String, $websiteDescription: String, $email: String!, $phone: String, $address: String, $city: String, $countryCode: String, $postalCode: String, $country: String, $businessType: String, $url: String!, $logoUrl: String, $logoWidth: Int) {
          createOrganizational(data: { fullName: $fullName, organizationName: $organizationName, websiteName: $websiteName, websiteAlternateName: $websiteAlternateName, websiteDescription: $websiteDescription, email: $email, phone: $phone, address: $address, city: $city, countryCode: $countryCode, postalCode: $postalCode, country: $country, businessType: $businessType, url: $url, logoUrl: $logoUrl, logoWidth: $logoWidth }) { id }
        }`;
        variables = { fullName, organizationName, websiteName, websiteAlternateName, websiteDescription, email, phone, address, city, countryCode, postalCode, country, businessType, url, logoUrl, logoWidth };
      }
    }

    try {
      const res = await fetch("http://localhost:3000/api/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });
      const result = await res.json();
      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        setMessage("❌ خطا در ذخیره اطلاعات");
      } else {
        setMessage("✅ با موفقیت ذخیره شد!");
        if (!profileId) {
          const newId = type === "personal" ? result.data.createPersonalProfile?.id : result.data.createOrganizational?.id || null;
          setProfileId(newId);
        }
      }
    } catch (error) {
      console.error("Network or server error:", error);
      setMessage("❌ خطای شبکه یا سرور");
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-2 mb-4">
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => {
              setType("personal");
              setProfileId(null);
              // اینجا لوگو رو پاک نکنیم که حفظ بشه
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
            }}
            className={`px-4 py-2 rounded ${
              type === "personal" ? "bg-blue-500 text-white" : "bg-gray-200"
            }`}
          >
            شخصی
          </button>
          <button
            type="button"
            onClick={() => {
              setType("organizational");
              setProfileId(null);
              // اینجا هم لوگو رو پاک نکنیم که حفظ بشه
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
            }}
            className={`px-4 py-2 rounded ${
              type === "organizational"
                ? "bg-blue-500 text-white"
                : "bg-gray-200"
            }`}
          >
            سازمانی
          </button>
        </div>
        <p className="text-sm text-gray-600">
          اینکه آیا نماینده سایت یک شخص است یا یک سازمان را انتخاب کنید.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6">
        <div className="border rounded p-4">
          <h2 className="font-bold mb-4">اطلاعات پایه</h2>
          <input
            placeholder="نام کامل"
            className="border p-2 w-full mb-2"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          {type === "organizational" && (
            <input
              placeholder="نام شرکت"
              className="border p-2 w-full"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
            />
          )}
        </div>

        {type === "organizational" && (
          <div className="border rounded p-4">
            <h2 className="font-bold mb-4">اطلاعات وب‌ سایت</h2>
            <input
              placeholder="نام وب‌ سایت"
              className="border p-2 w-full mb-2"
              value={websiteName}
              onChange={(e) => setWebsiteName(e.target.value)}
            />
            <input
              placeholder="نام جایگزین وب‌ سایت"
              className="border p-2 w-full mb-2"
              value={websiteAlternateName}
              onChange={(e) => setWebsiteAlternateName(e.target.value)}
            />
            <input
              placeholder="توضیحات وب‌ سایت"
              className="border p-2 w-full"
              value={websiteDescription}
              onChange={(e) => setWebsiteDescription(e.target.value)}
            />
            <input
              placeholder="آدرس وب‌ سایت (URL)"
              className="border p-2 w-full"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>
        )}

        <div className="border rounded p-4">
          <h2 className="font-bold mb-4">اطلاعات تماس</h2>
          <input
            placeholder="ایمیل"
            type="email"
            className="border p-2 w-full mb-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            placeholder="شماره تماس"
            className="border p-2 w-full"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        {(type === "organizational" || type === "personal") && (
          <div className="border rounded p-4">
            <h2 className="font-bold mb-4">
              لوگوی {type === "organizational" ? "سازمان" : "پروفایل"}
            </h2>

            {logoUrl && (
              <div className="relative mb-4">
                <img
                  src={logoUrl}
                  alt="لوگو"
                  style={{ width: `${logoWidth}px`, maxWidth: "100%" }}
                  className="rounded border"
                />
                <button
                  type="button"
                  onClick={() => setLogoUrl("")}
                  className="absolute top-2 right-2 bg-red-600 text-white text-sm px-2 py-1 rounded-full"
                >
                  ×
                </button>

                <div className="mt-4">
                  <label className="block text-sm text-gray-700 mb-1">
                    عرض لوگو: {logoWidth}px
                  </label>
                  <input
                    type="range"
                    min={50}
                    max={600}
                    value={logoWidth}
                    onChange={(e) => setLogoWidth(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              انتخاب لوگو از گالری
            </button>

            {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
                <div className="bg-white rounded-2xl p-4 shadow w-8/12 h-8/12 relative overflow-hidden">
                  <button
                    className="absolute top-2 right-2 text-red-600 text-lg"
                    onClick={() => setIsModalOpen(false)}
                  >
                    ✕
                  </button>

                  <ImageSelector
                    folders={folders}
                    selectedFolder={selectedFolder}
                    setSelectedFolder={setSelectedFolder}
                    selectedImages={selectedImages}
                    setSelectedImages={setSelectedImages}
                    setIsModalOpen={setIsModalOpen}
                    multiple={false}
                    onConfirm={(selected) => {
                      if (selected.length > 0) {
                        setLogoUrl(selected[0].url);
                      }
                      setIsModalOpen(false);
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="border rounded p-4">
          <h2 className="font-bold mb-4">آدرس</h2>
          <input
            placeholder="آدرس"
            className="border p-2 w-full mb-2"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <input
            placeholder="شهر"
            className="border p-2 w-full mb-2"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <input
            placeholder="کد کشور"
            className="border p-2 w-full mb-2"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
          />
          <input
            placeholder="کد پستی"
            className="border p-2 w-full mb-2"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
          />
          <input
            placeholder="کشور"
            className="border p-2 w-full"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
        </div>

        {type === "organizational" && (
          <div className="border rounded p-4">
            <h2 className="font-bold mb-4">نوع تجارت</h2>
            <select
              className="border p-2 w-full"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
            >
              <option value="شرکت خصوصی">شرکت خصوصی</option>
              <option value="شرکت دولتی">شرکت دولتی</option>
              <option value="شخص حقیقی">شخص حقیقی</option>
              <option value="سازمان غیرانتفاعی">سازمان غیرانتفاعی</option>
            </select>
          </div>
        )}

        <div>
          <button
            type="submit"
            className="px-6 py-2 block mx-auto bg-blue-600 text-white rounded hover:bg-blue-800"
          >
            ذخیره
          </button>
          {message && <p className="mt-2 text-center">{message}</p>}
        </div>
      </form>
    </AdminLayout>
  );
}
