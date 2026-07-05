import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useCallback } from "react";

export default function ReportCard({ student, marks }) {
  const handleDownload = useCallback(() => {
    const doc = new jsPDF();

    doc.setTextColor(139, 0, 0);
    doc.setFontSize(16);
    doc.text("Institute of Technology & Management, Gwalior", 14, 16);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(13);
    doc.text("Student Report Card", 14, 26);

    doc.setFontSize(11);
    doc.text(`Name: ${student.name}`, 14, 38);
    doc.text(`User ID: ${student.userId}`, 14, 45);
    doc.text(`Class: ${student.class || "-"}`, 14, 52);

    const totalObtained = marks.reduce((sum, m) => sum + Number(m.marks), 0);
    const totalMax = marks.reduce((sum, m) => sum + Number(m.totalMarks), 0);
    const percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : "0.00";

    autoTable(doc, {
      startY: 60,
      head: [["Exam", "Subject", "Marks", "Total"]],
      body: marks.map((m) => [m.examName, m.subject, String(m.marks), String(m.totalMarks)]),
      headStyles: { fillColor: [139, 0, 0] },
    });

    const finalY = doc.lastAutoTable.finalY || 66;
    doc.setFontSize(12);
    doc.text(`Total: ${totalObtained} / ${totalMax}`, 14, finalY + 10);
    doc.text(`Percentage: ${percentage}%`, 14, finalY + 18);

    doc.save(`report-card-${student.userId}.pdf`);
  }, [student, marks]);

  return (
    <button
      onClick={handleDownload}
      disabled={marks.length === 0}
      className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2 rounded-full text-sm font-bold uppercase tracking-wide disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
    >
      Download Report Card (PDF)
    </button>
  );
}
