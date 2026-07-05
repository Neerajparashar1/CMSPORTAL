import { memo, useCallback, useMemo, useState } from "react";
import LoadingSkeleton from "./LoadingSkeleton";

function MarksTable({
  marks,
  pagination,
  loading,
  error,
  onPageChange,
  onRetry,
  showStudentColumn = false,
  filters,
  onFilterChange,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  const handleSort = useCallback(
    (key) => {
      if (sortKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setSortDir("asc");
      }
    },
    [sortKey]
  );

  const sortedMarks = useMemo(() => {
    if (!sortKey) return marks;
    const copy = [...marks];
    copy.sort((a, b) => {
      let av = sortKey === "student" ? a.student.name : a[sortKey];
      let bv = sortKey === "student" ? b.student.name : b[sortKey];
      if (typeof av === "string") av = av.toLowerCase();
      if (typeof bv === "string") bv = bv.toLowerCase();
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [marks, sortKey, sortDir]);

  const handlePrev = useCallback(() => {
    if (pagination.page > 1) onPageChange(pagination.page - 1);
  }, [pagination.page, onPageChange]);

  const handleNext = useCallback(() => {
    if (pagination.page < pagination.totalPages) onPageChange(pagination.page + 1);
  }, [pagination.page, pagination.totalPages, onPageChange]);

  const sortIndicator = (key) => (sortKey === key ? (sortDir === "asc" ? " ^" : " v") : "");

  return (
    <div>
      {filters && (
        <div className="flex flex-wrap gap-3 mb-4">
          <input
            type="text"
            placeholder="Filter by exam..."
            value={filters.exam || ""}
            onChange={(e) => onFilterChange({ ...filters, exam: e.target.value })}
            className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {showStudentColumn && (
            <>
              <input
                type="text"
                placeholder="Filter by subject..."
                value={filters.subject || ""}
                onChange={(e) => onFilterChange({ ...filters, subject: e.target.value })}
                className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <input
                type="text"
                placeholder="Filter by class..."
                value={filters.class || ""}
                onChange={(e) => onFilterChange({ ...filters, class: e.target.value })}
                className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </>
          )}
        </div>
      )}

      {error && (
        <div className="border border-red-200 bg-red-50 rounded-lg p-4 text-center mb-4">
          <p className="text-red-700 text-sm mb-2">{error}</p>
          <button onClick={onRetry} className="text-sm font-medium text-red-700 underline">
            Retry
          </button>
        </div>
      )}

      {loading && <LoadingSkeleton rows={6} columns={showStudentColumn ? 6 : 5} />}

      {!loading && !error && (
        <>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {showStudentColumn && (
                    <th
                      className="px-4 py-2 text-left font-semibold text-gray-600 cursor-pointer select-none"
                      onClick={() => handleSort("student")}
                    >
                      Student{sortIndicator("student")}
                    </th>
                  )}
                  <th
                    className="px-4 py-2 text-left font-semibold text-gray-600 cursor-pointer select-none"
                    onClick={() => handleSort("subject")}
                  >
                    Subject{sortIndicator("subject")}
                  </th>
                  <th
                    className="px-4 py-2 text-left font-semibold text-gray-600 cursor-pointer select-none"
                    onClick={() => handleSort("marks")}
                  >
                    Marks{sortIndicator("marks")}
                  </th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">Total</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">Grade</th>
                  <th
                    className="px-4 py-2 text-left font-semibold text-gray-600 cursor-pointer select-none"
                    onClick={() => handleSort("examName")}
                  >
                    Exam{sortIndicator("examName")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 [&>tr]:hover:bg-brand-50/50 [&>tr]:transition-colors">
                {sortedMarks.length === 0 && (
                  <tr>
                    <td colSpan={showStudentColumn ? 6 : 5} className="px-4 py-6 text-center text-gray-400">
                      No marks found.
                    </td>
                  </tr>
                )}
                {sortedMarks.map((mark) => (
                  <tr key={mark._id}>
                    {showStudentColumn && (
                      <td className="px-4 py-2">
                        {mark.student.name} ({mark.student.userId})
                      </td>
                    )}
                    <td className="px-4 py-2">{mark.subject}</td>
                    <td className="px-4 py-2">{mark.marks}</td>
                    <td className="px-4 py-2">{mark.totalMarks}</td>
                    <td className="px-4 py-2">{mark.grade || "-"}</td>
                    <td className="px-4 py-2">{mark.examName}</td>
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

export default memo(MarksTable);
