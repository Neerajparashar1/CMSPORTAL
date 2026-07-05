import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import { MarksTrend } from "../components/Charts";
import ErrorBoundary from "../components/ErrorBoundary";
import LoadingSkeleton from "../components/LoadingSkeleton";
import MarksTable from "../components/MarksTable";
import ReportCard from "../components/ReportCard";
import { exportMarksToExcel } from "../utils/exportExcel";

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [marks, setMarks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ exam: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    try {
      const response = await api.get("/student/profile");
      setProfile(response.data);
    } catch (err) {
      setProfileError(err?.response?.data?.message || "Failed to load profile.");
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const fetchMarks = useCallback(async (page, filterValues) => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/student/marks", {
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
    fetchProfile();
  }, [fetchProfile]);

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

  const handleExport = useCallback(() => exportMarksToExcel(marks), [marks]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold text-gray-900 mb-1">Student Dashboard</h1>
      <p className="text-slate-500 mb-8">Your results at a glance.</p>

      {profileLoading && (
        <div className="card mb-8">
          <LoadingSkeleton rows={2} columns={3} />
        </div>
      )}
      {profileError && <p className="text-red-600 text-sm mb-4">{profileError}</p>}
      {profile && (
        <div className="card mb-8 flex flex-wrap gap-6 items-center justify-between animate-fade-in-up">
          <div>
            <p className="font-bold text-lg text-gray-900">{profile.name}</p>
            <p className="text-sm text-gray-500">
              {profile.userId} &middot; Class {profile.class || "-"}
            </p>
          </div>
          <ReportCard student={profile} marks={marks} />
        </div>
      )}

      <ErrorBoundary>
        <div className="card mb-6 animate-fade-in-up">
          <h3 className="font-semibold text-gray-800 mb-4">Marks Trend</h3>
          <MarksTrend marks={marks} />
        </div>

        <div className="card animate-fade-in-up">
          <div className="flex justify-end mb-3">
            <button onClick={handleExport} className="text-sm text-brand-700 hover:text-brand-800 font-medium underline underline-offset-2">
              Export to Excel
            </button>
          </div>

          <MarksTable
            marks={marks}
            pagination={pagination}
            loading={loading}
            error={error}
            onPageChange={onPageChange}
            onRetry={onRetry}
            showStudentColumn={false}
            filters={filters}
            onFilterChange={onFilterChange}
          />
        </div>
      </ErrorBoundary>
    </div>
  );
}
