import * as XLSX from "xlsx";

export function exportToExcel(rows, filename = "export.xlsx", sheetName = "Sheet1") {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

export function exportStudentsToExcel(students) {
  const rows = students.map((s) => ({
    "User ID": s.userId,
    Name: s.name,
    Class: s.class,
  }));
  exportToExcel(rows, "students.xlsx", "Students");
}

export function exportMarksToExcel(marks) {
  const rows = marks.map((m) => ({
    "Student User ID": m.student.userId,
    "Student Name": m.student.name,
    Class: m.student.class,
    Subject: m.subject,
    Marks: m.marks,
    "Total Marks": m.totalMarks,
    Exam: m.examName,
  }));
  exportToExcel(rows, "marks.xlsx", "Marks");
}
