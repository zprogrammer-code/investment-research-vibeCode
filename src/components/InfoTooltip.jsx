import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function InfoTooltip({ label, text, children }) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState(null);
  const buttonRef = useRef(null);
  const tipRef = useRef(null);
  const closeTimer = useRef(null);
  const pointerType = useRef('mouse');
  const tipId = useId();

  function clearClose() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function scheduleClose() {
    clearClose();
    closeTimer.current = setTimeout(() => setOpen(false), 80);
  }

  function place() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(260, window.innerWidth - 16);
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
    if (left < 8) left = 8;
    const below = rect.bottom + 8;
    const placeAbove = below + 120 > window.innerHeight && rect.top > 140;
    setBox({
      left,
      top: placeAbove ? undefined : below,
      bottom: placeAbove ? window.innerHeight - rect.top + 8 : undefined,
      width,
    });
  }

  useEffect(() => {
    if (!open) return undefined;
    place();
    function onKey(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    function onPointer(event) {
      const target = event.target;
      if (buttonRef.current?.contains(target) || tipRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onResize() {
      place();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [open]);

  useEffect(() => () => clearClose(), []);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={open ? tipId : undefined}
        className={
          children != null
            ? 'inline-flex max-w-full rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400'
            : 'absolute right-0.5 top-0.5 z-10 flex h-8 w-8 items-center justify-center'
        }
        onPointerDown={(event) => {
          pointerType.current = event.pointerType;
          event.stopPropagation();
        }}
        onClick={(event) => {
          event.stopPropagation();
          if (pointerType.current === 'touch') setOpen((current) => !current);
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          clearClose();
          setOpen(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') return;
          scheduleClose();
        }}
        onFocus={() => {
          clearClose();
          setOpen(true);
        }}
        onBlur={() => scheduleClose()}
      >
        {children != null ? (
          children
        ) : (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-300 text-[10px] font-bold leading-none text-[#0b0e14]" aria-hidden="true">
            ?
          </span>
        )}
      </button>
      {open && box
        ? createPortal(
            <div
              ref={tipRef}
              id={tipId}
              role="tooltip"
              style={{ left: box.left, top: box.top, bottom: box.bottom, width: box.width }}
              className="fixed z-50 rounded-lg border border-white/[0.08] bg-[#151922] px-3 py-2 text-xs leading-relaxed text-[#cbd5e1] shadow-xl"
              onPointerEnter={() => {
                clearClose();
                setOpen(true);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== 'mouse') return;
                scheduleClose();
              }}
            >
              {text}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
