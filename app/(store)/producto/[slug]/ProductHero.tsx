import { photoSrcSet, type PageStyle } from "@/lib/tancanela/product-page";
import BottleArt from "./BottleArt";

type Props = {
  style: PageStyle;
  name: string;
  subtitle: string;
  category: string;
  photo?: string;
  svg: { type?: string; glass?: string; liquid?: string; cap?: string };
  desktop?: string;
  mobile?: string;
};

/** Banner de la página: la imagen subida en el panel o, si no hay, una composición propia. */
export default function ProductHero({ style, name, subtitle, category, photo, svg, desktop, mobile }: Props) {
  const image = desktop || mobile;
  if (image) {
    return (
      <div className="pp-hero pp-hero-image">
        <picture>
          {mobile && <source media="(max-width: 700px)" srcSet={mobile} />}
          <img src={image} alt={`${name} · ${subtitle || "Tan Canela"}`} fetchPriority="high" />
        </picture>
      </div>
    );
  }

  return (
    <div className="pp-hero pp-hero-art" aria-hidden="true">
      <Ornament style={style} />
      <div className="pp-hero-copy">
        <span className="pp-hero-kicker">{category} · Tan Canela</span>
        <span className="pp-hero-title">{name}</span>
        {subtitle && <span className="pp-hero-sub">{subtitle}</span>}
      </div>
      <div className="pp-hero-object">
        {photo ? (
          <img src={photo} srcSet={photoSrcSet(photo)} sizes="(max-width: 700px) 45vw, 330px" alt="" />
        ) : (
          <BottleArt {...svg} />
        )}
      </div>
    </div>
  );
}

function Ornament({ style }: { style: PageStyle }) {
  if (style === "sereno") {
    return (
      <svg className="pp-orn pp-orn-waves" viewBox="0 0 1200 400" preserveAspectRatio="none">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M-50 ${150 + i * 46} q 150 -46 300 0 t 300 0 t 300 0 t 300 0 t 300 0`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            opacity={0.55 - i * 0.07}
          />
        ))}
      </svg>
    );
  }
  const rays = style === "editorial" ? 36 : 22;
  return (
    <svg className={`pp-orn pp-orn-sun pp-orn-${style}`} viewBox="0 0 400 400">
      {Array.from({ length: rays }, (_, i) => {
        const a = (Math.PI * 2 * i) / rays;
        const r2 = i % 2 ? 172 : 196;
        const point = (r: number) => [(200 + Math.cos(a) * r).toFixed(2), (200 + Math.sin(a) * r).toFixed(2)];
        const [x1, y1] = point(120);
        const [x2, y2] = point(r2);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.2" />;
      })}
      <circle cx="200" cy="200" r="104" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
