import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
export function DiscoveryDialog({ open, title, close, children }: { open: boolean; title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { if (!open) return; const dialog = ref.current; const overflow = document.body.style.overflow; dialog?.showModal(); document.body.style.overflow = 'hidden'; return () => { dialog?.close(); document.body.style.overflow = overflow; }; }, [open]);
  return <dialog ref={ref} className="experience-dialog" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); close(); }} onClose={close} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>{open && <div className="experience-dialog-inner"><header><div><span className="account-eyebrow">A LITTLE MORE STUFFSUS</span><h2 id={titleId}>{title}</h2></div><button autoFocus aria-label="Close customer feature" onClick={close}><X size={19} /></button></header><div className="experience-dialog-body">{children}</div></div>}</dialog>;
}
