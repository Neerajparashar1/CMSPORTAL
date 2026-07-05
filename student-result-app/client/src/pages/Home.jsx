import { Link } from "react-router-dom";

const FEATURES = [
  { title: "Manage Students", desc: "Add students individually or bulk-import via Excel." },
  { title: "Upload Results", desc: "Drop in the official internal marks sheet as-is - no reformatting." },
  { title: "Instant Access", desc: "Students view marks, trends and download report cards anytime." },
];

export default function Home() {
  return (
    <div>
      <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 text-white">
        <div className="max-w-3xl mx-auto px-4 py-20 text-center animate-fade-in-up">
          <img
            src="/itm-logo.png"
            alt="ITM Gwalior"
            className="h-28 w-auto mx-auto mb-6 bg-white rounded-2xl p-3 shadow-lg"
          />
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-2 tracking-tight">Student Result Portal</h1>
          <p className="text-gold-400 font-semibold mb-6">Institute of Technology &amp; Management, Gwalior</p>
          <p className="text-brand-100 mb-10 max-w-xl mx-auto">
            Teachers can manage students and marks. Students can view their results and download
            report cards.
          </p>
          <Link
            to="/login"
            className="inline-block bg-white text-brand-700 hover:bg-gold-400 hover:text-brand-800 px-8 py-3 rounded-full font-bold text-sm uppercase tracking-wide transition-all active:scale-[0.97] shadow-md"
          >
            Login to Continue
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-14 grid grid-cols-1 sm:grid-cols-3 gap-6">
        {FEATURES.map((f) => (
          <div key={f.title} className="card text-center hover:shadow-md transition-shadow">
            <h3 className="font-bold text-brand-600 mb-2">{f.title}</h3>
            <p className="text-sm text-gray-600">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
