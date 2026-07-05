import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import BulkUpload from "../components/BulkUpload";
import { ClassAverage } from "../components/Charts";
import ErrorBoundary from "../components/ErrorBoundary";
import MarksTable from "../components/MarksTable";
import StudentTable from "../components/StudentTable";
import { exportMarksToExcel, exportStudentsToExcel } from "../utils/exportExcel";

const TABS = [
  { key: "students", label: "Students" },
  { key: "marks", label: "Marks" },
  { key: "analytics", label: "Analytics" },
];

function useStudents() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStudents = useCallback(async (page, searchValue) => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/teacher/students", {
        params: { page, limit: 20, search: searchValue },
      });
      setStudents(response.data.data);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents(pagination.page, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page, search]);

  const onSearchChange = useCallback((value) => {
    setSearch(value);
    setPagination((p) => ({ ...p, page: 1 }));
  }, []);

  const onPageChange = useCallback((page) => {
    setPagination((p) => ({ ...p, page }));
  }, []);

  const onRetry = useCallback(() => fetchStudents(pagination.page, search), [fetchStudents, pagination.page, search]);

  return { students, pagination, loading, error, onSearchChange, onPageChange, onRetry, refresh: onRetry };
}

function useMarks() {
  const [marks, setMarks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ exam: "", subject: "", class: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMarks = useCallback(async (page, filterValues) => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/teacher/marks", {
        params: { page, limit: 20, ...filterValues },
      });
      setMarks(response.data.data);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load marks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMarks(pagination.page, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page, filters]);

  const onFilterChange = useCallback((newFilters) => {
    setFilters(newFilters);
    setPagination((p) => ({ ...p, page: 1 }));
  }, []);

  const onPageChange = useCallback((page) => {
    setPagination((p) => ({ ...p, page }));
  }, []);

  const onRetry = useCallback(() => fetchMarks(pagination.page, filters), [fetchMarks, pagination.page, filters]);

  return { marks, pagination, loading, error, filters, onFilterChange, onPageChange, onRetry, refresh: onRetry };
}

function AddStudentForm({ onCreated }) {
  const [form, setForm] = useState({ userId: "", password: "", name: "", class: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError("");
      setSuccess("");
      setSubmitting(true);
      try {
        const response = await api.post("/teacher/students", form);
        setSuccess(response.data.message);
        setForm({ userId: "", password: "", name: "", class: "" });
        onCreated();
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to add student.");
      } finally {
        setSubmitting(false);
      }
    },
    [form, onCreated]
  );

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
      <input
        name="userId"
        placeholder="User ID"
        value={form.userId}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="password"
        placeholder="Password"
        value={form.password}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="name"
        placeholder="Name"
        value={form.name}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="class"
        placeholder="Class"
        value={form.class}
        onChange={handleChange}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <div className="sm:col-span-4 flex items-center gap-3 flex-wrap">
        <button type="submit" disabled={submitting} className="btn-primary px-6 py-2 rounded-full text-sm uppercase tracking-wide">
          Add Student
        </button>
        {error && <span className="text-red-600 text-sm">{error}</span>}
        {success && <span className="text-green-700 text-sm">{success}</span>}
      </div>
    </form>
  );
}

function AddMarksForm({ onCreated }) {
  const [form, setForm] = useState({ studentUserId: "", subject: "", marks: "", totalMarks: "100", examName: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError("");
      setSuccess("");
      setSubmitting(true);
      try {
        const response = await api.post("/teacher/marks", {
          ...form,
          marks: Number(form.marks),
          totalMarks: Number(form.totalMarks),
        });
        setSuccess(response.data.message);
        setForm({ studentUserId: "", subject: "", marks: "", totalMarks: "100", examName: "" });
        onCreated();
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to add marks.");
      } finally {
        setSubmitting(false);
      }
    },
    [form, onCreated]
  );

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-3 mb-6">
      <input
        name="studentUserId"
        placeholder="Student User ID"
        value={form.studentUserId}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="subject"
        placeholder="Subject"
        value={form.subject}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="marks"
        type="number"
        placeholder="Marks"
        value={form.marks}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="totalMarks"
        type="number"
        placeholder="Total Marks"
        value={form.totalMarks}
        onChange={handleChange}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <input
        name="examName"
        placeholder="Exam Name"
        value={form.examName}
        onChange={handleChange}
        required
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
      />
      <div className="sm:col-span-5 flex items-center gap-3 flex-wrap">
        <button type="submit" disabled={submitting} className="btn-primary px-6 py-2 rounded-full text-sm uppercase tracking-wide">
          Add Marks
        </button>
        {error && <span className="text-red-600 text-sm">{error}</span>}
        {success && <span className="text-green-700 text-sm">{success}</span>}
      </div>
    </form>
  );
}

function InternalSheetUpload({ onCreated }) {
  const [summary, setSummary] = useState(null);

  const handleUpload = useCallback(
    async (file, onProgress) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await api.post("/teacher/marks/bulk-internal", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) onProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      setSummary(response.data);
      onCreated();
      return response.data;
    },
    [onCreated]
  );

  return (
    <div>
      <BulkUpload onUpload={handleUpload} />
      <p className="text-xs text-gray-400 mt-2">
        Upload the official internal marks sheet exactly as exported (Enroll No, Name, Internal/Practical/Total
        marks, Grade). Students without an account yet are created automatically - userId and password are both
        set to their enrollment number.
      </p>
      {summary && (
        <div className="mt-3 text-sm bg-brand-50 border border-brand-200 rounded px-3 py-2 text-brand-700">
          <p>
            <strong>{summary.subject}</strong> ({summary.examName}): {summary.studentsProcessed} students processed,{" "}
            {summary.newStudentsCreated} new student accounts created.
          </p>
          {summary.errors?.length > 0 && (
            <p className="text-amber-700 mt-1">{summary.errors.length} row(s) skipped - see details in server response.</p>
          )}
        </div>
      )}
    </div>
  );
}

function BulkMarksUpload({ onCreated }) {
  const [subject, setSubject] = useState("");
  const [examName, setExamName] = useState("");
  const [totalMarks, setTotalMarks] = useState("100");

  const handleUpload = useCallback(
    async (file, onProgress) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subject", subject);
      formData.append("examName", examName);
      formData.append("totalMarks", totalMarks);

      const response = await api.post("/teacher/marks/bulk", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) onProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      onCreated();
      return response.data;
    },
    [subject, examName, totalMarks, onCreated]
  );

  return (
    <BulkUpload onUpload={handleUpload}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
        <input
          placeholder="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
        />
        <input
          placeholder="Exam Name"
          value={examName}
          onChange={(e) => setExamName(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
        />
        <input
          type="number"
          placeholder="Total Marks"
          value={totalMarks}
          onChange={(e) => setTotalMarks(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
        />
      </div>
      <p className="text-xs text-gray-400 mt-2">Excel columns required: studentUserId, marks</p>
    </BulkUpload>
  );
}

export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState("students");
  const studentsState = useStudents();
  const marksState = useMarks();

  const handleExportStudents = useCallback(() => exportStudentsToExcel(studentsState.students), [studentsState.students]);
  const handleExportMarks = useCallback(() => exportMarksToExcel(marksState.marks), [marksState.marks]);

  const bulkUploadStudents = useCallback(
    async (file, onProgress) => {
      const formData = new FormData();
      formData.append("file", file);
      const response = await api.post("/teacher/students/bulk", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) onProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      studentsState.refresh();
      return response.data;
    },
    [studentsState]
  );

  const tabContent = useMemo(() => {
    if (activeTab === "students") {
      return (
        <div className="space-y-6 animate-fade-in-up">
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4">Add Student</h3>
            <AddStudentForm onCreated={studentsState.refresh} />
          </div>
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-2">Bulk Upload Students</h3>
            <BulkUpload onUpload={bulkUploadStudents} />
            <p className="text-xs text-gray-400 mt-2">Excel columns required: userId, password, name, class</p>
          </div>
          <div className="card">
            <div className="flex justify-end mb-3">
              <button onClick={handleExportStudents} className="text-sm text-brand-700 hover:text-brand-800 font-medium underline underline-offset-2">
                Export to Excel
              </button>
            </div>
            <StudentTable
              students={studentsState.students}
              pagination={studentsState.pagination}
              loading={studentsState.loading}
              error={studentsState.error}
              onPageChange={studentsState.onPageChange}
              onSearchChange={studentsState.onSearchChange}
              onRetry={studentsState.onRetry}
            />
          </div>
        </div>
      );
    }

    if (activeTab === "marks") {
      return (
        <div className="space-y-6 animate-fade-in-up">
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4">Add Marks</h3>
            <AddMarksForm onCreated={marksState.refresh} />
          </div>
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-2">Upload Official Internal Marks Sheet</h3>
            <InternalSheetUpload onCreated={marksState.refresh} />
          </div>
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-2">Bulk Upload Marks (simple format)</h3>
            <BulkMarksUpload onCreated={marksState.refresh} />
          </div>
          <div className="card">
            <div className="flex justify-end mb-3">
              <button onClick={handleExportMarks} className="text-sm text-brand-700 hover:text-brand-800 font-medium underline underline-offset-2">
                Export to Excel
              </button>
            </div>
            <MarksTable
              marks={marksState.marks}
              pagination={marksState.pagination}
              loading={marksState.loading}
              error={marksState.error}
              onPageChange={marksState.onPageChange}
              onRetry={marksState.onRetry}
              showStudentColumn
              filters={marksState.filters}
              onFilterChange={marksState.onFilterChange}
            />
          </div>
        </div>
      );
    }

    return (
      <div className="card animate-fade-in-up">
        <h3 className="font-semibold text-gray-800 mb-4">Class Average per Exam (current page of marks)</h3>
        <ClassAverage marks={marksState.marks} />
      </div>
    );
  }, [activeTab, studentsState, marksState, bulkUploadStudents, handleExportStudents, handleExportMarks]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold text-gray-900 mb-1">Teacher Dashboard</h1>
      <p className="text-slate-500 mb-8">Manage students, marks and results.</p>

      <div className="inline-flex gap-1 mb-8 bg-gray-100 rounded-full p-1">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2 text-sm font-semibold rounded-full transition-all ${
              activeTab === tab.key
                ? "bg-brand-600 text-white shadow-sm"
                : "text-gray-600 hover:text-brand-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ErrorBoundary>{tabContent}</ErrorBoundary>
    </div>
  );
}
