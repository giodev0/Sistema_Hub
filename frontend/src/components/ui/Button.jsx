/**
 * Botão do design system (variantes do componente "Botão" no Figma):
 * primary (azul #1c4684), secondary (branco com borda), danger (vermelho), ghost.
 */
export default function Button({
  variant = 'primary', size = 'md', icon: Icon, children, href, className = '', type = 'button', ...rest
}) {
  const cls = `btn btn-${variant} btn-${size} ${className}`.trim();
  const content = (
    <>
      {Icon && <Icon size={size === 'sm' ? 15 : 18} aria-hidden="true" />}
      {children && <span>{children}</span>}
    </>
  );
  if (href) {
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={cls} {...rest}>
      {content}
    </button>
  );
}
