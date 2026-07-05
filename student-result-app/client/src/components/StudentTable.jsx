import { memo, useCallback, useEffect, useRef, useState } from "react";
import LoadingSkeleton from "./LoadingSkeleton";

function StudentTable({ students, pagination, loading, error, onPageChange, onSearchChange, onRetry }) {
  const [searchInput, setSearchInput] = useState("");
  const debounceRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(debounceRef.current);
  }, []);

  const handleSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      setSearchInput(value);
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onSearchChange(value);
      }, 300);
    },
    [onSearchChange]
  );

  const handlePrev = useCallback(() => {
    if (pagination.page > 1) onPageChange(pagination.page - 1);
  }, [pagination.page, onPageChange]);

  const handleNext = useCallback(() => {
    if (pagination.page < pagination.totalPages) onPageChange(pagination.page + 1);
  }, [pagination.page, pagination.totalPages, onPageChange]);

  return (
    <div>
      <div className="mb-4">
        <input
          type="text"
          value={searchInput}
          onChange={handleSearchChange}
          placeholder="Search by name or user ID..."
          className="w-full sm:w-72 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 rounded-lg p-4 text-center mb-4">
          <p className="text-red-700 text-sm mb-2">{error}</p>
          <button onClick={onRetry} className="text-sm font-medium text-red-700 underline">
            Retry
          </button>
        </div>
      )}

      {loading && <LoadingSkeleton rows={6} columns={4} />}

      {!loading && !error && (
        <>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">User ID</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">Name</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">Class</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 [&>tr]:hover:bg-brand-50/50 [&>tr]:transition-colors">
                {students.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-gray-400">
                      No students found.
                    </td>
                  </tr>
                )}
                {students.map((student) => (
                  <tr key={student._id}>
                    <td className="px-4 py-2">{student.userId}</td>
                    <td className="px-4 py-2">{student.name}</td>
                    <td className="px-4 py-2">{student.class || "-"}</td>
                    <td className="px-4 py-2">
                      {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-4 text-sm">
            <span className="text-gray-500">
              Page {pagination.page} of {pagination.totalPages || 1} ({pagination.total} total)
            </span>
            <div className="flex gap-2">
              <button
                onClick={handlePrev}
                disabled={pagination.page <= 1}
                className="px-4 py-1.5 border border-gray-300 rounded-full text-sm font-medium hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              >
                Previous
              </button>
              <button
                onClick={handleNext}
                disabled={pagination.page >= pagination.totalPages}
                className="px-4 py-1.5 border border-gray-300 rounded-full text-sm font-medium hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default memo(StudentTable);
