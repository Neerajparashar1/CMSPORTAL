import { useEffect, useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { Pagination } from "./StudentsTab";

const emptyForm = { studentUserId: "", subject: "", marks: "", totalMarks: "", examName: "" };

function StudentAutocomplete({ value, onSelect }) {
  const [query, setQuery] = useState(value);
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    onSelect(val);

    clearTimeout(debounceRef.current);
    if (!val.trim()) {
      setOptions([]);
      setOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.get("/teacher/students", { params: { search: val, limit: 8 } });
        setOptions(res.data.students);
        setOpen(true);
      } catch {
        // silent - dropdown just stays empty
      }
    }, 300);
  };

  return (
    <div className="relative">
      <input
        type="text"
        placeholder="Search student by User ID or name..."
        value={query}
        onChange={handleChange}
        onFocus={() => options.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      {open && options.length > 0 && (
        <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
          {options.map((s) => (
            <li
              key={s._id}
              onMouseDown={() => {
                setQuery(s.userId);
                onSelect(s.userId);
                setOpen(false);
              }}
              className="px-3 py-2 text-sm hover:bg-brand-50 cursor-pointer"
            >
              <span className="font-medium text-gray-700">{s.userId}</span>{" "}
              <span className="text-gray-500">— {s.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MarksTab() {
  const [form, setForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [marksList, setMarksList] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({ exam: "", subject: "", class: "" });

  const fetchMarks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/teacher/marks", {
        params: { page, limit: 10, ...filters },
      });
      setMarksList(res.data.marks);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error("Failed to load marks");
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchMarks();
  }, [fetchMarks]);

  const handleAddMarks = async (e) => {
    e.preventDefault();
    const { studentUserId, subject, marks, totalMarks, examName } = form;
    if (!studentUserId.trim() || !subject.trim() || marks === "" || !totalMarks || !examName.trim()) {
      toast.error("All fields are required");
      return;
    }

    setAdding(true);
    try {
      await api.post("/teacher/marks", form);
      toast.success("Marks added successfully");
      setForm(emptyForm);
      setPage(1);
      fetchMarks();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add marks");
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
      const res = await api.post("/teacher/marks/bulk", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(res.data.message);
      if (res.data.skipped?.length) {
        console.table(res.data.skipped);
      }
      setFile(null);
      e.target.reset();
      setPage(1);
      fetchMarks();
    } catch (err) {
      toast.error(err.response?.data?.message || "Bulk upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid md:grid-cols-2 gap-6">
        {/* Add single marks entry */}
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4">Add Marks</h3>
          <form onSubmit={handleAddMarks} className="space-y-3">
            <StudentAutocomplete
              value={form.studentUserId}
              onSelect={(val) => setForm({ ...form, studentUserId: val })}
            />
            <input
              type="text"
              placeholder="Subject (e.g. Mathematics)"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Marks Obtained"
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <input
                type="number"
                placeholder="Total Marks"
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <input
              type="text"
              placeholder="Exam Name (e.g. Mid-Term 2026)"
              value={form.examName}
              onChange={(e) => setForm({ ...form, examName: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={adding}
              className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-medium py-2 rounded-lg transition"
            >
              {adding ? "Adding..." : "Add Marks"}
            </button>
          </form>
        </div>

        {/* Bulk upload */}
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4">Bulk Upload (Excel)</h3>
          <p className="text-xs text-gray-500 mb-3">
            Columns required: <code>studentUserId</code>, <code>subject</code>, <code>marks</code>,{" "}
            <code>totalMarks</code>, <code>examName</code>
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

      {/* Marks list */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex flex-wrap items-center justify-between mb-4 gap-3">
          <h3 className="font-semibold text-gray-700">
            Marks <span className="text-gray-400 font-normal">({pagination.total})</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Filter by exam"
              value={filters.exam}
              onChange={(e) => {
                setFilters({ ...filters, exam: e.target.value });
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-36 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="text"
              placeholder="Filter by subject"
              value={filters.subject}
              onChange={(e) => {
                setFilters({ ...filters, subject: e.target.value });
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-36 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="text"
              placeholder="Filter by class"
              value={filters.class}
              onChange={(e) => {
                setFilters({ ...filters, class: e.target.value });
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-32 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Class</th>
                <th className="py-2 pr-4">Subject</th>
                <th className="py-2 pr-4">Marks</th>
                <th className="py-2 pr-4">Exam</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : marksList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-gray-400">
                    No marks found
                  </td>
                </tr>
              ) : (
                marksList.map((m) => (
                  <tr key={m._id} className="border-b border-gray-100">
                    <td className="py-2 pr-4 font-medium text-gray-700">
                      {m.student?.userId} — {m.student?.name}
                    </td>
                    <td className="py-2 pr-4">{m.student?.class || "-"}</td>
                    <td className="py-2 pr-4">{m.subject}</td>
                    <td className="py-2 pr-4">
                      {m.marks} / {m.totalMarks}
                    </td>
                    <td className="py-2 pr-4">{m.examName}</td>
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
