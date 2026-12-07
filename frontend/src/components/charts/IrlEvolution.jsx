import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { notaIrl } from '../../utils/metrics';

/** Evolução histórica do IRL (comparativo semestral), como no protótipo. */
export default function IrlEvolution({ irls }) {
  const data = irls.map((i) => ({ semestre: i.semestre, nota: notaIrl(i) }));
  return (
    <div className="chart-box" style={{ height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 16, left: 16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#93a6c4" strokeDasharray="4 4" />
          <XAxis dataKey="semestre" tickLine={false} axisLine={{ stroke: '#93a6c4' }} tick={{ fill: '#68758a', fontSize: 12 }} />
          <YAxis hide domain={[0, 10]} />
          <Tooltip cursor={{ fill: 'rgba(46,102,186,0.06)' }} contentStyle={{ borderRadius: 10, borderColor: '#93a6c4', fontSize: 13 }} />
          <Bar dataKey="nota" name="IRL" fill="#658fc3" radius={[3, 3, 0, 0]} maxBarSize={50}>
            <LabelList dataKey="nota" position="top" fill="#000b1c" fontSize={13} fontWeight={700} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
