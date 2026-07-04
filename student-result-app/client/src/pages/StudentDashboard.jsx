import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Pagination } from "../components/teacher/StudentsTab";

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [marksList, setMarksList] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [examFilter, setExamFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get("/student/profile");
      setProfile(res.data.student);
    } catch (err) {
      toast.error("Failed to load profile");
    }
  }, []);

  const fetchMarks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/student/marks", {
        params: { page, limit: 10, exam: examFilter },
      });
      setMarksList(res.data.marks);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error("Failed to load marks");
    } finally {
      setLoading(false);
    }
  }, [page, examFilter]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    fetchMarks();
  }, [fetchMarks]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const uniqueExams = [...new Set(marksList.map((m) => m.examName))];

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-brand-700">Student Dashboard</h1>
            <p className="text-sm text-gray-500">
              Welcome, {profile?.name || user?.name} ({profile?.userId || user?.userId})
              {profile?.class ? ` — Class ${profile.class}` : ""}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-gray-600 hover:text-red-600 border border-gray-300 rounded-lg px-4 py-2 transition"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex flex-wrap items-center justify-between mb-4 gap-3">
            <h3 className="font-semibold text-gray-700">
              My Marks <span className="text-gray-400 font-normal">({pagination.total})</span>
            </h3>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-500">Filter by exam:</label>
              <select
                value={examFilter}
                onChange={(e) => {
                  setExamFilter(e.target.value);
                  setPage(1);
                }}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Exams</option>
                {uniqueExams.map((exam) => (
                  <option key={exam} value={exam}>
                    {exam}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-2 pr-4">Subject</th>
                  <th className="py-2 pr-4">Marks</th>
                  <th className="py-2 pr-4">Percentage</th>
                  <th className="py-2 pr-4">Exam</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-gray-400">
                      Loading...
                    </td>
                  </tr>
                ) : marksList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-gray-400">
                      No marks available yet
                    </td>
                  </tr>
                ) : (
                  marksList.map((m) => (
                    <tr key={m._id} className="border-b border-gray-100">
                      <td className="py-2 pr-4 font-medium text-gray-700">{m.subject}</td>
                      <td className="py-2 pr-4">
                        {m.marks} / {m.totalMarks}
                      </td>
                      <td className="py-2 pr-4">
                        {((m.marks / m.totalMarks) * 100).toFixed(1)}%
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
      </main>
    </div>
  );
}
