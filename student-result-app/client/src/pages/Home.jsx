import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-gray-100 px-4">
      <div className="text-center max-w-xl">
        <h1 className="text-4xl font-bold text-brand-700 mb-4">
          Student Result Management System
        </h1>
        <p className="text-gray-600 mb-8">
          Teachers upload marks, students check their results — simple, fast, and reliable.
        </p>
        <Link
          to="/login"
          className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-3 rounded-lg shadow transition"
        >
          Login to Continue
        </Link>
      </div>
    </div>
  );
}
