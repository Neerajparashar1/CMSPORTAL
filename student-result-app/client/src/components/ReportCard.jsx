import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useCallback } from "react";

export default function ReportCard({ student, marks }) {
  const handleDownload = useCallback(() => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Student Report Card", 14, 20);

    doc.setFontSize(11);
    doc.text(`Name: ${student.name}`, 14, 32);
    doc.text(`User ID: ${student.userId}`, 14, 39);
    doc.text(`Class: ${student.class || "-"}`, 14, 46);

    const totalObtained = marks.reduce((sum, m) => sum + Number(m.marks), 0);
    const totalMax = marks.reduce((sum, m) => sum + Number(m.totalMarks), 0);
    const percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : "0.00";

    autoTable(doc, {
      startY: 54,
      head: [["Exam", "Subject", "Marks", "Total"]],
      body: marks.map((m) => [m.examName, m.subject, String(m.marks), String(m.totalMarks)]),
    });

    const finalY = doc.lastAutoTable.finalY || 60;
    doc.setFontSize(12);
    doc.text(`Total: ${totalObtained} / ${totalMax}`, 14, finalY + 10);
    doc.text(`Percentage: ${percentage}%`, 14, finalY + 18);

    doc.save(`report-card-${student.userId}.pdf`);
  }, [student, marks]);

  return (
    <button
      onClick={handleDownload}
      disabled={marks.length === 0}
      className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
    >
      Download Report Card (PDF)
    </button>
  );
}
