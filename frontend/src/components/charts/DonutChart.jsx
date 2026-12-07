import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

/** Anel de cobertura (Dashboard): parte concluída em azul forte, restante em azul claro. */
export default function DonutChart({ value, label }) {
  const v = Math.max(0, Math.min(100, value));
  const data = [{ v }, { v: 100 - v }];
  return (
    <div className="donut">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="v" innerRadius="78%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
            <Cell fill="#004af7" />
            <Cell fill="#93a6c4" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center">
        <strong>{Math.round(v)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
