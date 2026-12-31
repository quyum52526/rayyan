import Image from "next/image";
import type { CSSProperties } from "react";

type Layer = {
  src: string;
  /** Left edge and width of the 1080px square canvas, as % of the stage width. */
  x: number;
  width: number;
  /** Baseline the product stands on, as % of the stage height. */
  floor: number;
  /** Where the product's opaque pixels end inside its canvas (0–1, measured), so it stands on `floor` rather than on its transparent margin. */
  bottom: number;
  row: "back" | "mid" | "front";
};

// Stand-up pouch pairs at the back, one pair in the middle, the big jars in front. Every canvas stays inside
// 0–100% of the stage width, so the scene never pushes the page wider on small screens.
const layers: Layer[] = [
  { src: "/story/coriander-powder.webp", x: 9, width: 25, floor: 40, bottom: 1, row: "back" },
  { src: "/story/shahi-mezbani-masala.webp", x: 37.5, width: 25, floor: 42, bottom: 1, row: "back" },
  { src: "/story/green-chili-powder.webp", x: 66, width: 25, floor: 40, bottom: 1, row: "back" },
  { src: "/story/turmeric-powder.webp", x: 22, width: 28, floor: 13, bottom: 1, row: "mid" },
  { src: "/story/garlic-powder.webp", x: 50, width: 28, floor: 13, bottom: 1, row: "mid" },
  { src: "/story/chili-powder.webp", x: 1, width: 29, floor: 2, bottom: 1, row: "front" },
  { src: "/story/ginger-powder.webp", x: 70, width: 29, floor: 2, bottom: 1, row: "front" },
];

type StoryCollageProps = { label: string; badgeNumber: string; badgeText: string };

/** The "Why RAYYAN" scene: transparent product cut-outs layered for depth, straight on the section background. */
export default function StoryCollage({ label, badgeNumber, badgeText }: StoryCollageProps) {
  return (
    <div className="story-collage">
      <div className="story-collage-stage" role="img" aria-label={label}>
        <span className="story-collage-floor" />
        {layers.map((layer) => (
          <span
            className={`story-collage-item is-${layer.row}`}
            style={{ "--x": `${layer.x}%`, "--w": `${layer.width}%`, "--floor": `${layer.floor}%`, "--b": layer.bottom } as CSSProperties}
            key={layer.src}
          >
            <Image src={layer.src} width={408} height={548} alt="" sizes="(max-width: 620px) 46vw, 260px" />
          </span>
        ))}
      </div>
      <div className="story-badge"><strong>{badgeNumber}</strong><span>{badgeText}</span></div>
    </div>
  );
}
