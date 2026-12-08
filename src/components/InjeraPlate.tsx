// A top-down injera platter: the one illustration the landing page leans on.
const MOUNDS = ["#b03a1e", "#5c8a3a", "#e9b232", "#8e2a17", "#c97a2b", "#f2ecd6"];

// Deterministic speckle so server and browser render the same markup.
const SPECKLE = Array.from({ length: 46 }, (_, i) => {
  const angle = i * 2.399963;
  const dist = Math.sqrt((i + 1) / 46) * 152;
  return {
    x: (200 + Math.cos(angle) * dist).toFixed(1),
    y: (200 + Math.sin(angle) * dist).toFixed(1),
    r: 2 + (i % 3),
  };
});

export function InjeraPlate({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <circle cx="200" cy="200" r="198" fill="#f8f5ec" />
      <circle cx="200" cy="200" r="186" fill="none" stroke="#e4decb" strokeWidth="2" />
      <circle cx="200" cy="200" r="166" fill="#d9b77e" />
      <circle cx="200" cy="200" r="166" fill="none" stroke="#c49c5e" strokeWidth="3" opacity="0.5" />
      {SPECKLE.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e8ce9b" opacity="0.75" />
      ))}
      {MOUNDS.map((color, i) => {
        const a = ((i * 60 - 90) * Math.PI) / 180;
        const x = 200 + Math.cos(a) * 94;
        const y = 200 + Math.sin(a) * 94;
        return (
          <g key={color}>
            <circle cx={x + 2} cy={y + 4} r="37" fill="#000" opacity="0.14" />
            <circle cx={x} cy={y} r="36" fill={color} />
            <circle cx={x - 11} cy={y - 12} r="11" fill="#fff" opacity="0.2" />
            <circle cx={x + 12} cy={y + 10} r="3" fill="#000" opacity="0.12" />
            <circle cx={x - 4} cy={y + 15} r="2.5" fill="#000" opacity="0.1" />
          </g>
        );
      })}
      <circle cx="200" cy="200" r="38" fill="#ead2a0" />
      <circle cx="200" cy="200" r="28" fill="none" stroke="#d3b27a" strokeWidth="3" />
      <circle cx="200" cy="200" r="17" fill="none" stroke="#d3b27a" strokeWidth="3" />
      <circle cx="200" cy="200" r="7" fill="#d3b27a" />
    </svg>
  );
}
