import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">Student Result Portal</h1>
      <p className="text-gray-600 mb-8">
        Teachers can manage students and marks. Students can view their results and download
        report cards.
      </p>
      <Link
        to="/login"
        className="inline-block bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-lg font-medium"
      >
        Login to Continue
      </Link>
    </div>
  );
}
