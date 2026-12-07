/** Pílula de status (tons do Figma: azul, verde, amarelo, vermelho). */
export default function Badge({ tone = 'blue', children, size = 'md' }) {
  return <span className={`badge badge-${tone} badge-${size}`}>{children}</span>;
}
