/** A sitting wolf howling at the moon. Original drawing: tall head, two tall ears, short muzzle, compact body. */
export function HowlingWolf({ size = 160 }: { size?: number }) {
  return (
    <svg
      className="wolf"
      width={size}
      height={size}
      viewBox="0 0 160 160"
      role="img"
      aria-label="A wolf howling at the moon"
    >
      <circle className="wolf-moon" cx="112" cy="40" r="26" />
      <circle className="wolf-crater" cx="104" cy="34" r="4" />
      <circle className="wolf-crater" cx="120" cy="48" r="3" />
      <circle className="wolf-spark" cx="34" cy="26" r="2" />
      <circle className="wolf-spark" cx="146" cy="88" r="1.6" />
      <circle className="wolf-spark" cx="62" cy="14" r="1.4" />
      {/* Body, sitting, with the head raised and the muzzle pointing at the moon */}
      <path
        className="wolf-body"
        d="M52 148
           C44 132 46 112 56 98
           L60 80
           L54 62 L60 66 L62 52 L68 64
           L76 58 L90 46 L96 52 L86 66
           C92 74 92 88 86 100
           C96 112 100 130 96 148 Z"
      />
      <circle className="wolf-eye" cx="74" cy="68" r="2.2" />
      <path className="wolf-tail" d="M96 146 C114 146 124 136 120 124 C116 132 108 138 96 138 Z" />
    </svg>
  );
}
