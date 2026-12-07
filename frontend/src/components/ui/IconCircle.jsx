/** Ícone dentro de círculo com borda (usado nas linhas do tempo do Figma). */
export default function IconCircle({ icon: Icon, tone = 'default', size = 56 }) {
  return (
    <span className={`icon-circle tone-${tone}`} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.46)} aria-hidden="true" />
    </span>
  );
}
