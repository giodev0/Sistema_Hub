import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Modal no padrão do Figma: título, linha divisória, conteúdo, linha divisória e ações. */
export default function Modal({ title, onClose, children, footer, size = 'md', onSubmit }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('input, select, textarea, button:not(.modal-close)')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const Body = onSubmit ? 'form' : 'div';
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <Body
          className="modal-inner"
          onSubmit={onSubmit ? (e) => { e.preventDefault(); onSubmit(e); } : undefined}
          noValidate
        >
          <header className="modal-header">
            <h2>{title}</h2>
            <button type="button" className="modal-close" onClick={onClose} disabled={!onClose} aria-label="Fechar">
              <X size={16} />
            </button>
          </header>
          <div className="modal-body">{children}</div>
          {footer && <footer className="modal-footer">{footer}</footer>}
        </Body>
      </div>
    </div>
  );
}
