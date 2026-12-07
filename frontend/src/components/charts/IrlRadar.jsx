import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { IRL_EIXOS } from '../../constants/domain';

/**
 * Gráfico de teia (radar) do diagnóstico IRL — substitui as barras do protótipo, como pedido.
 * Opcionalmente sobrepõe o diagnóstico anterior para comparação.
 */
export default function IrlRadar({ irl, anterior, height = 300 }) {
  if (!irl) return null;
  const data = IRL_EIXOS.map((e) => ({
    eixo: e.label,
    atual: Number(irl.scores?.[e.id] ?? 0),
    anterior: anterior ? Number(anterior.scores?.[e.id] ?? 0) : undefined,
  }));
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="66%">
          <PolarGrid stroke="#93a6c4" />
          <PolarAngleAxis dataKey="eixo" tick={{ fill: '#000b1c', fontSize: 12 }} />
          <PolarRadiusAxis domain={[0, 10]} tickCount={6} tick={false} axisLine={false} />
          {anterior && (
            <Radar name={`Anterior (${anterior.semestre})`} dataKey="anterior" stroke="#658fc3" fill="#658fc3" fillOpacity={0.15} strokeDasharray="4 3" isAnimationActive={false} />
          )}
          <Radar name={`Atual (${irl.semestre})`} dataKey="atual" stroke="#004af7" fill="#004af7" fillOpacity={0.3} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#93a6c4', fontSize: 13 }} />
          {anterior && <Legend wrapperStyle={{ fontSize: 12 }} />}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
