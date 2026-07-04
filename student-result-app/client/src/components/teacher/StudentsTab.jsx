import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";

const emptyForm = { userId: "", password: "", name: "", class: "" };

export default function StudentsTab() {
  const [form, setForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/teacher/students", {
        params: { page, limit: 10, search },
      });
      setStudents(res.data.students);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!form.userId.trim() || !form.password || !form.name.trim()) {
      toast.error("User ID, password and name are required");
      return;
    }

    setAdding(true);
    try {
      await api.post("/teacher/students", form);
      toast.success(`Student ${form.userId.toUpperCase()} added`);
      setForm(emptyForm);
      setPage(1);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add student");
    } finally {
      setAdding(false);
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please choose an Excel file first");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await api.post("/teacher/students/bulk", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(res.data.message);
      if (res.data.skipped?.length) {
        console.table(res.data.skipped);
      }
      setFile(null);
      e.target.reset();
      setPage(1);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Bulk upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid md:grid-cols-2 gap-6">
        {/* Add single student */}
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4">Add Student</h3>
          <form onSubmit={handleAddStudent} className="space-y-3">
            <input
              type="text"
              placeholder="User ID (e.g. S001)"
              value={form.userId}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="text"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="text"
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="text"
              placeholder="Class (e.g. 10-A)"
              value={form.class}
              onChange={(e) => setForm({ ...form, class: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={adding}
              className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-medium py-2 rounded-lg transition"
            >
              {adding ? "Adding..." : "Add Student"}
            </button>
          </form>
        </div>

        {/* Bulk upload */}
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4">Bulk Upload (Excel)</h3>
          <p className="text-xs text-gray-500 mb-3">
            Columns required: <code>userId</code>, <code>password</code>, <code>name</code>,{" "}
            <code>class</code>
          </p>
          <form onSubmit={handleBulkUpload} className="space-y-3">
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-brand-50 file:text-brand-700"
            />
            <button
              type="submit"
              disabled={uploading}
              className="w-full bg-gray-700 hover:bg-gray-800 disabled:opacity-60 text-white text-sm font-medium py-2 rounded-lg transition"
            >
              {uploading ? "Uploading..." : "Upload Excel"}
            </button>
          </form>
        </div>
      </div>

      {/* Student list */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex items-center justify-between mb-4 gap-4">
          <h3 className="font-semibold text-gray-700">
            Students <span className="text-gray-400 font-normal">({pagination.total})</span>
          </h3>
          <input
            type="text"
            placeholder="Search by name or User ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-4">User ID</th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Class</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-gray-400">
                    No students found
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s._id} className="border-b border-gray-100">
                    <td className="py-2 pr-4 font-medium text-gray-700">{s.userId}</td>
                    <td className="py-2 pr-4">{s.name}</td>
                    <td className="py-2 pr-4">{s.class || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} pagination={pagination} setPage={setPage} />
      </div>
    </div>
  );
}

export function Pagination({ page, pagination, setPage }) {
  const { totalPages } = pagination;
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      <button
        onClick={() => setPage((p) => Math.max(1, p - 1))}
        disabled={page <= 1}
        className="px-3 py-1 text-sm rounded-lg border border-gray-300 disabled:opacity-40"
      >
        Prev
      </button>
      <span className="text-sm text-gray-500">
        Page {page} of {totalPages}
      </span>
      <button
        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        disabled={page >= totalPages}
        className="px-3 py-1 text-sm rounded-lg border border-gray-300 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}
