import { dateTile } from '../../utils/format';

/** Bloco de data "29 / SET - 10:00" usado nas listas de atividades. */
export default function DateTile({ date, hora }) {
  const t = dateTile(date, hora);
  return (
    <div className="date-tile">
      <strong>{t.day}</strong>
      <span>{t.label}</span>
    </div>
  );
}
