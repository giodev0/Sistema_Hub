import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/**
 * "Startups por trilha": barras agrupadas residente × não residente, com o número de startups
 * escrito em cada barra (adaptação pedida sobre o protótipo).
 */
export default function TrilhaBarChart({ data }) {
  return (
    <div className="chart-box" style={{ height: 250 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 12, left: 12, bottom: 0 }} barGap={6} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke="#93a6c4" strokeDasharray="4 4" />
          <XAxis dataKey="trilha" tickLine={false} axisLine={{ stroke: '#93a6c4' }} tick={{ fill: '#68758a', fontSize: 12 }} />
          <YAxis hide allowDecimals={false} />
          <Tooltip cursor={{ fill: 'rgba(46,102,186,0.06)' }} contentStyle={{ borderRadius: 10, borderColor: '#93a6c4', fontSize: 13 }} />
          <Bar dataKey="residente" name="Residente" fill="var(--chart-residente)" radius={[5, 5, 1, 1]} maxBarSize={26}>
            <LabelList dataKey="residente" position="top" fill="#000b1c" fontSize={13} fontWeight={700} />
          </Bar>
          <Bar dataKey="naoResidente" name="Não residente" fill="var(--chart-nao-residente)" radius={[5, 5, 1, 1]} maxBarSize={26}>
            <LabelList dataKey="naoResidente" position="top" fill="#000b1c" fontSize={13} fontWeight={700} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
