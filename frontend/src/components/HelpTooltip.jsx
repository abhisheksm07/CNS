import { useState, useRef, useEffect } from "react";

const glossary = {
  "QBER": "Quantum Bit Error Rate — the percentage of mismatched bits detected during BB84 basis comparison. Values above 18% flag probable eavesdropping.",
  "BB84": "Bennett-Brassard 1984 — a quantum key distribution protocol. Q-SecCom simulates its basis-selection and disturbance-detection logic for educational visualization.",
  "AES": "Advanced Encryption Standard — a symmetric block cipher. Q-SecCom uses AES-256-CBC for real payload encryption via PyCryptodome.",
  "CRC": "Cyclic Redundancy Check — a checksum algorithm used to detect accidental packet corruption or deliberate tampering.",
  "DH": "Diffie-Hellman key exchange — a method for two parties to securely derive a shared secret over an insecure channel.",
  "QDAE": "Quantum Disturbance Analytics Engine — the backend intelligence layer that aggregates QBER, entropy drift, coherence, and integrity signals into a trust score.",
};

export default function HelpTooltip({ term, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const definition = glossary[term];

  if (!definition) return children;

  return (
    <span className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Definition of ${term}`}
        className="border-b border-dotted border-cyanline/60 text-cyanline transition hover:text-white"
      >
        {children}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute left-1/2 z-50 mt-2 w-72 -translate-x-1/2 rounded-md border border-cyanline/30 bg-black/90 p-3 text-left text-[11px] leading-relaxed text-slate-300 shadow-[0_0_18px_rgba(47,252,255,.15)]"
        >
          <span className="mb-1 block font-black uppercase tracking-[0.18em] text-cyanline">{term}</span>
          {definition}
        </span>
      )}
    </span>
  );
}
