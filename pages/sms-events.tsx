"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { useRouter } from "next/navigation";

interface Role {
  id: string;
  name: string;
}

interface SmsEvent {
  id: string;
  label: string;
  value: string;
  description?: string;
  patternCode: string;
  variables?: string[];
  isActive: boolean;
  roles: Role[];
}

export default function SmsEventsPage() {
  const router = useRouter();

  const [events, setEvents] = useState<SmsEvent[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [patternCode, setPatternCode] = useState("");
  const [variables, setVariables] = useState<string[]>([]);
  const [variableInput, setVariableInput] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Load roles and existing events
  useEffect(() => {
    const loadData = async () => {
      try {
        const [rolesRes, eventsRes] = await Promise.all([
          fetch("/api/roles/create"),
          fetch("/api/sms/getsms"),
        ]);

        const rolesData = await rolesRes.json();
        const eventsData = await eventsRes.json();

        setRoles(rolesData);
        setEvents(eventsData);
      } catch (err) {
        console.error("❌ Error loading data", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Handle variable list add/remove
  const addVariable = () => {
    if (variableInput.trim() && !variables.includes(variableInput.trim())) {
      setVariables((prev) => [...prev, variableInput.trim()]);
      setVariableInput("");
    }
  };
  const removeVariable = (v: string) =>
    setVariables((prev) => prev.filter((x) => x !== v));

  // Handle role checkbox toggle
  const toggleRole = (roleId: string) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId]
    );
  };
  const handleDelete = async (id: string) => {
    if (!confirm("آیا از حذف این SMS Event مطمئن هستید؟")) return;

    try {
      const res = await fetch("/api/sms/getsms", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) throw new Error("حذف SMS Event ناموفق بود");

      // Remove from state
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
      alert("✅ SMS Event با موفقیت حذف شد");
    } catch (err) {
      console.error(err);
      alert("❌ حذف SMS Event ناموفق بود");
    }
  };

  // Handle Edit click
  const handleEdit = (event: SmsEvent) => {
    setEditingId(event.id);
    setLabel(event.label);
    setValue(event.value);
    setDescription(event.description || "");
    setPatternCode(event.patternCode);
    setVariables(event.variables || []);
    setSelectedRoleIds(event.roles.map((r) => r.id));
    setIsActive(event.isActive);
  };

  // Submit new SMS event
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label || !value || !patternCode) {
      alert("لطفاً تمام فیلدهای ضروری را پر کنید.");
      return;
    }

    setSubmitting(true);
    try {
      const method = editingId ? "PUT" : "POST";
      const bodyData = {
        label,
        value,
        description,
        patternCode,
        variables,
        roleIds: selectedRoleIds,
        isActive,
        ...(editingId ? { id: editingId } : {}),
      };

      const res = await fetch("/api/sms/getsms", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData),
      });

      if (!res.ok) throw new Error("Failed to save SMS event");
      const savedEvent = await res.json();

      if (editingId) {
        // update existing event in state
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingId ? savedEvent : ev))
        );
        setEditingId(null);
      } else {
        setEvents((prev) => [...prev, savedEvent]);
      }

      // Reset form
      setLabel("");
      setValue("");
      setDescription("");
      setPatternCode("");
      setVariables([]);
      setSelectedRoleIds([]);
      setIsActive(true);

      alert("✅ SMS Event با موفقیت ذخیره شد");
    } catch (err) {
      console.error(err);
      alert("❌ ذخیره SMS Event ناموفق بود");
    } finally {
      setSubmitting(false);
    }
  };
  if (loading)
    return (
      <AdminLayout>
        <div className="p-4">در حال بارگذاری...</div>
      </AdminLayout>
    );

  return (
    <AdminLayout>
      <div className="">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">
          مدیریت sms
        </h2>

        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded shadow space-y-4"
        >
          <div>
            <label className="block font-medium mb-1">عنوان</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full border px-3 py-2 rounded"
              placeholder="مثال: New Order Created"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1">
              Value (lowercase, underscore)
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full border px-3 py-2 rounded"
              placeholder="مثال: order_created"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1">کد پترن</label>
            <input
              type="text"
              value={patternCode}
              onChange={(e) => setPatternCode(e.target.value)}
              className="w-full border px-3 py-2 rounded"
              placeholder="کد پترن (از پنل فراز اس‌ام‌اس)"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1">
              توضیحات (اختیاری)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border px-3 py-2 rounded"
              placeholder="توضیح کوتاه درباره کاربرد این پیامک"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">
              متغیر ها (بسته به پترن)
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={variableInput}
                onChange={(e) => setVariableInput(e.target.value)}
                className="flex-1 border px-3 py-2 rounded"
                placeholder="مثلاً: order_id"
              />
              <button
                type="button"
                onClick={addVariable}
                className="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                افزودن
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {variables.map((v) => (
                <span
                  key={v}
                  className="bg-blue-100 text-blue-700 px-2 py-1 rounded flex items-center gap-1"
                >
                  {v}
                  <button
                    type="button"
                    onClick={() => removeVariable(v)}
                    className="text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">فعال / غیرفعال</label>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
          </div>

          <div className="bg-gray-200 rounded-2xl p-6">
            <label className="block font-medium mb-4">نقش ها (جهت دریافت پیامک)</label>
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <label
                  key={role.id}
                  className="flex items-center gap-1 border rounded px-2 py-1"
                >
                  <input
                    type="checkbox"
                    checked={selectedRoleIds.includes(role.id)}
                    onChange={() => toggleRole(role.id)}
                  />
                  {role.name}  
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {submitting ? "در حال ذخیره..." : "ذخیره"}
          </button>
        </form>

        {/* --- Table --- */}
        <div className="mt-8">
          <h3 className="text-xl font-semibold mb-4">لیست SMS Event ها</h3>
          <table className="w-full border-collapse border">
            <thead>
              <tr className="bg-gray-100">
                <th className="border px-3 py-2 text-left">Label</th>
                <th className="border px-3 py-2 text-left">Value</th>
                <th className="border px-3 py-2 text-left">Pattern</th>
                <th className="border px-3 py-2 text-left">Variables</th>
                <th className="border px-3 py-2 text-left">Active</th>
                <th className="border px-3 py-2 text-left">Roles</th>
                <th className="border px-3 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="border px-3 py-2">{ev.label}</td>
                  <td className="border px-3 py-2">{ev.value}</td>
                  <td className="border px-3 py-2">{ev.patternCode}</td>
                  <td className="border px-3 py-2">
                    {ev.variables?.join(", ") || "-"}
                  </td>
                  <td className="border px-3 py-2">
                    {ev.isActive ? "✅" : "❌"}
                  </td>
                  <td className="border px-3 py-2">
                    {ev.roles.map((r) => r.name).join(", ")}
                  </td>
                  <td className="border px-3 py-2 flex gap-2">
                    <button
                      onClick={() => handleEdit(ev)}
                      className="px-2 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                    >
                      ویرایش
                    </button>
                    <button
                      onClick={() => handleDelete(ev.id)}
                      className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center p-4">
                    هیچ SMS Event فعالی وجود ندارد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
