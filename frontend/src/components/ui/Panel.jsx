/** Cartão branco com borda #93a6c4 e sombra (padrão "Frame" das telas do Figma). */
export default function Panel({ title, subtitle, actions, children, className = '', bodyClass = '', flush }) {
  return (
    <section className={`panel ${className}`}>
      {(title || actions) && (
        <header className="panel-header">
          <div>
            {title && <h3 className="panel-title">{title}</h3>}
            {subtitle && <p className="panel-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="panel-actions">{actions}</div>}
        </header>
      )}
      <div className={`${flush ? '' : 'panel-body'} ${bodyClass}`}>{children}</div>
    </section>
  );
}
