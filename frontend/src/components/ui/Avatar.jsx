import { initials } from '../../utils/format';

/** Foto de perfil: imagem quando houver; senão iniciais em gradiente (redondo p/ pessoas, quadrado p/ startups). */
export default function Avatar({ name, src, size = 40, square = false }) {
  const style = { width: size, height: size * 41 / 40, fontSize: size * 18 / 40, ...(square ? { borderRadius: size / 4 } : {}) };
  return (
    <span className={`avatar ${square ? 'avatar-square' : ''}`} style={style} aria-hidden={!src}>
      {src ? <img src={src} alt={name} /> : initials(name)}
    </span>
  );
}
