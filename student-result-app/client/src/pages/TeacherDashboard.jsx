import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StudentsTab from "../components/teacher/StudentsTab";
import MarksTab from "../components/teacher/MarksTab";

export default function TeacherDashboard() {
  const [tab, setTab] = useState("students");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-brand-700">Teacher Dashboard</h1>
            <p className="text-sm text-gray-500">Welcome, {user?.name} ({user?.userId})</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-gray-600 hover:text-red-600 border border-gray-300 rounded-lg px-4 py-2 transition"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex mb-6 rounded-lg overflow-hidden border border-gray-200 w-fit">
          <button
            onClick={() => setTab("students")}
            className={`px-6 py-2 text-sm font-medium transition ${
              tab === "students" ? "bg-brand-600 text-white" : "bg-white text-gray-600"
            }`}
          >
            Students
          </button>
          <button
            onClick={() => setTab("marks")}
            className={`px-6 py-2 text-sm font-medium transition ${
              tab === "marks" ? "bg-brand-600 text-white" : "bg-white text-gray-600"
            }`}
          >
            Marks
          </button>
        </div>

        {tab === "students" ? <StudentsTab /> : <MarksTab />}
      </main>
    </div>
  );
}
