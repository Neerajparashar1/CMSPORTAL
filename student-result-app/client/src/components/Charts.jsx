import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { memo, useMemo } from "react";
import { Bar, Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

function ClassAverageChart({ marks }) {
  const chartData = useMemo(() => {
    const byExam = {};
    marks.forEach((m) => {
      const key = m.examName;
      if (!byExam[key]) byExam[key] = { total: 0, count: 0 };
      const pct = (Number(m.marks) / Number(m.totalMarks)) * 100;
      byExam[key].total += pct;
      byExam[key].count += 1;
    });

    const labels = Object.keys(byExam);
    const data = labels.map((k) => (byExam[k].total / byExam[k].count).toFixed(2));

    return {
      labels,
      datasets: [
        {
          label: "Class Average (%)",
          data,
          backgroundColor: "rgba(79, 70, 229, 0.6)",
        },
      ],
    };
  }, [marks]);

  if (marks.length === 0) {
    return <p className="text-gray-400 text-sm text-center py-8">No data available for chart.</p>;
  }

  return <Bar data={chartData} options={{ responsive: true, plugins: { legend: { display: false } } }} />;
}

function MarksTrendChart({ marks }) {
  const chartData = useMemo(() => {
    const sorted = [...marks].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const labels = sorted.map((m) => `${m.examName} - ${m.subject}`);
    const data = sorted.map((m) => ((Number(m.marks) / Number(m.totalMarks)) * 100).toFixed(2));

    return {
      labels,
      datasets: [
        {
          label: "Score (%)",
          data,
          borderColor: "rgba(79, 70, 229, 1)",
          backgroundColor: "rgba(79, 70, 229, 0.2)",
          tension: 0.3,
        },
      ],
    };
  }, [marks]);

  if (marks.length === 0) {
    return <p className="text-gray-400 text-sm text-center py-8">No data available for chart.</p>;
  }

  return <Line data={chartData} options={{ responsive: true, plugins: { legend: { display: false } } }} />;
}

const ClassAverage = memo(ClassAverageChart);
const MarksTrend = memo(MarksTrendChart);

export { ClassAverage, MarksTrend };
