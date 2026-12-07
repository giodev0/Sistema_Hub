/** Card de resumo (componente "Card" do Figma): rótulo, valor grande, nota colorida e ícone. */
export default function StatCard({ label, value, note, tone = 'success', icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && <Icon size={24} className="stat-icon" aria-hidden="true" />}
      </div>
      <strong className="stat-value">{value}</strong>
      {note && <span className={`stat-note tone-${tone}`}>{note}</span>}
    </div>
  );
}
