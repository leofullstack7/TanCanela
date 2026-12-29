/** Ilustración del envase para productos que aún no tienen fotos. */
export default function BottleArt({
  type = "dropper",
  glass = "#e8d8c0",
  liquid = "#c48a68",
  cap = "#f3efe8",
}: {
  type?: string;
  glass?: string;
  liquid?: string;
  cap?: string;
}) {
  const stroke = { stroke: "rgba(27,19,15,.28)", strokeWidth: 1.4 };
  const label = (y: number) => (
    <text
      x="80"
      y={y}
      transform={`rotate(-90 80 ${y})`}
      textAnchor="middle"
      fontSize="17"
      fill="rgba(27,19,15,.72)"
      style={{ fontFamily: "var(--f-serif), serif" }}
    >
      tancanela
    </text>
  );

  if (type === "jar" || type === "box") {
    return (
      <svg viewBox="0 0 160 160" className="pp-bottle">
        {type === "jar" && <rect x="34" y="30" width="92" height="30" rx="8" fill={cap} {...stroke} />}
        <rect x="26" y={type === "jar" ? 58 : 34} width="108" height={type === "jar" ? 78 : 102} rx="14" fill={glass} {...stroke} />
        <rect x="34" y="92" width="92" height="36" rx="8" fill={liquid} opacity=".6" />
        <text x="80" y="84" textAnchor="middle" fontSize="18" fill="rgba(27,19,15,.72)" style={{ fontFamily: "var(--f-serif), serif" }}>
          tancanela
        </text>
      </svg>
    );
  }

  const slim = type === "tube" || type === "airless";
  return (
    <svg viewBox="0 0 160 300" className="pp-bottle">
      {type === "dropper" || type === "petals" || type === "beads" ? (
        <>
          <rect x="68" y="16" width="24" height="44" rx="12" fill={cap} {...stroke} />
          <rect x="56" y="54" width="48" height="30" rx="4" fill={cap} {...stroke} />
        </>
      ) : (
        <rect x={slim ? 54 : 62} y="30" width={slim ? 52 : 36} height="54" rx="7" fill={cap} {...stroke} />
      )}
      <rect x={slim ? 50 : 36} y="82" width={slim ? 60 : 88} height="196" rx={slim ? 12 : 20} fill={glass} {...stroke} />
      <rect x={slim ? 56 : 43} y="122" width={slim ? 48 : 74} height="148" rx="12" fill={liquid} opacity=".55" />
      {(type === "beads" || type === "petals") &&
        Array.from({ length: 26 }, (_, i) => (
          <ellipse
            key={i}
            cx={52 + ((i * 23) % 58)}
            cy={140 + ((i * 37) % 118)}
            rx="6"
            ry={type === "petals" ? 3.6 : 6}
            transform={`rotate(${(i * 47) % 180} ${52 + ((i * 23) % 58)} ${140 + ((i * 37) % 118)})`}
            fill={liquid}
            stroke="#fff"
            strokeOpacity=".7"
          />
        ))}
      {label(196)}
    </svg>
  );
}
