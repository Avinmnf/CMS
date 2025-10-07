'use client';

import { useEffect, useState } from "react";

export default function OrganizationalProfileForm() {
    const [profileId, setProfileId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [city, setCity] = useState("");
    const [countryCode, setCountryCode] = useState("");
    const [postalCode, setPostalCode] = useState("");
    const [country, setCountry] = useState("");

    const [organizationName, setOrganizationName] = useState("");
    const [websiteName, setWebsiteName] = useState("");
    const [websiteAlternateName, setWebsiteAlternateName] = useState("");
    const [websiteDescription, setWebsiteDescription] = useState("");
    const [businessType, setBusinessType] = useState("شرکت خصوصی");
    const [url, setUrl] = useState("");

    useEffect(() => {
        const fetchProfile = async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/seo-profile?type=organizational`);
                const result = await res.json();
                const dataItem = result[0];
                if (dataItem.type === "organizational") {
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
                        setOrganizationName(dataItem.organizationName || "");
                        setWebsiteName(dataItem.websiteName || "");
                        setWebsiteAlternateName(dataItem.websiteAlternateName || "");
                        setWebsiteDescription(dataItem.websiteDescription || "");
                        setBusinessType(dataItem.businessType || "شرکت خصوصی");
                        setUrl(dataItem.url || "");
                    }
                }
            } catch (err) {
                console.error(err);
            }
            setLoading(false);
        };
        fetchProfile();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage("");

        const payload = {
            type: "organizational",
            id: profileId,
            fullName,
            email,
            phone,
            address,
            city,
            countryCode,
            postalCode,
            country,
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
                    setProfileId(result.data?.createOrganizational?.id || null);
                }
            } else {
                setMessage(result.message || "❌ خطا در ذخیره اطلاعات");
            }
        } catch (err) {
            setMessage("❌ خطای شبکه یا سرور");
        }
    };

    return (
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
                <input
                    placeholder="نام شرکت"
                    className="border p-2 w-full mb-2"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                />
            </div>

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
                    className="border p-2 w-full mb-2"
                    value={websiteDescription}
                    onChange={(e) => setWebsiteDescription(e.target.value)}
                />
                <input
                    placeholder="آدرس وب‌ سایت (URL)"
                    className="border p-2 w-full mb-2"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    required
                />
            </div>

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
                    className="border p-2 w-full mb-2"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                />
            </div>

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
                    className="border p-2 w-full mb-2"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                />
            </div>

            <div className="border rounded p-4">
                <h2 className="font-bold mb-4">نوع تجارت</h2>
                <select
                    className="border p-2 w-1/2"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                >
                    <option value="شرکت خصوصی">شرکت خصوصی</option>
                    <option value="سازمان دولتی">سازمان دولتی</option>
                    <option value="شخص حقیقی">شخص حقیقی</option>
                    <option value="سازمان غیرانتفاعی">سازمان غیرانتفاعی</option>
                    <option value="استارتاپ">استارتاپ</option>
                    <option value="تولیدی">تولیدی</option>
                    <option value="خدماتی">خدماتی</option>
                    <option value="فروشگاه آنلاین">فروشگاه آنلاین</option>
                    <option value="سایر">سایر</option>
                </select>
            </div>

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
    );
}
