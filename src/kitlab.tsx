// DEV ONLY (never in the build: `vite build` reads index.html only). Run `npx vite --port 4174` and open /kitlab.html to see every piece of the toon kit.
import { createRoot } from "react-dom/client";
import "./styles.css";
import { KButton } from "@/components/kc/common/primitives";
import {
  ToonCard,
  ToonChip,
  ToonMeter,
  ToonNum,
  ToonRibbon,
  ToonStamp,
  ToonStars,
  ToonTile,
  type ToonTone,
} from "@/components/kc/toon/Toon";

const TONES: ToonTone[] = ["green", "gold", "orange", "red", "blue", "walnut"];

function Lab() {
  return (
    <div
      id="kitlab"
      style={{
        width: 390,
        margin: "0 auto",
        padding: 14,
        background: "var(--toon-paper)",
        minHeight: "100vh",
        display: "grid",
        gap: 18,
      }}
    >
      <ToonCard className="p-4" data-lab="card">
        <div className="flex flex-col items-center gap-3">
          <ToonRibbon tone="green">Served!</ToonRibbon>
          <ToonStars n={3} size={52} />
          <ToonNum size="xl" coin>
            +$110.00
          </ToonNum>
          <div className="flex gap-2">
            <ToonChip icon="coin">Tip $12</ToonChip>
            <ToonChip icon="star">+40</ToonChip>
          </div>
          <KButton variant="green" size="lg" full>
            Continue
          </KButton>
        </div>
      </ToonCard>

      <ToonCard className="grid gap-3 p-4" data-lab="buttons">
        {TONES.map((t) => (
          <KButton key={t} variant={t} full>
            {t}
          </KButton>
        ))}
        <KButton variant="cream" full>
          cream
        </KButton>
        <KButton variant="green" full disabled>
          disabled
        </KButton>
        <div className="flex gap-2">
          <KButton variant="gold" size="sm">
            small
          </KButton>
          <KButton variant="orange" size="lg">
            large
          </KButton>
        </div>
      </ToonCard>

      <ToonCard className="grid gap-4 p-4" data-lab="ribbons">
        {TONES.map((t) => (
          <ToonRibbon key={t} tone={t}>
            {t} ribbon
          </ToonRibbon>
        ))}
      </ToonCard>

      <ToonCard className="grid gap-3 p-4" data-lab="parts">
        <div className="flex flex-wrap items-center gap-3">
          <ToonStamp tone="gold" land>
            A
          </ToonStamp>
          <ToonStamp tone="green">B</ToonStamp>
          <ToonStamp tone="orange">C</ToonStamp>
          <ToonStamp tone="red">D</ToonStamp>
        </div>
        <div className="flex items-center gap-3">
          <ToonStars n={0} size={30} />
          <ToonStars n={1} size={30} />
          <ToonStars n={2} size={30} />
          <ToonStars n={3} size={30} />
        </div>
        <ToonMeter value={0.3} label="3 / 10" />
        <ToonMeter value={0.85} tone="gold" label="17 / 20" />
        <div className="flex flex-wrap gap-2">
          <ToonNum size="md" tone="green">
            +$120
          </ToonNum>
          <ToonNum size="md" tone="cream">
            1,243
          </ToonNum>
          <ToonNum size="md" tone="red">
            -$40
          </ToonNum>
        </div>
        <ToonCard tone="well" className="p-3">
          <ToonChip icon="coin" tone="dark">
            $12,650
          </ToonChip>
        </ToonCard>
      </ToonCard>

      <ToonCard className="p-4" data-lab="tiles">
        <div className="grid grid-cols-3 gap-4">
          <ToonTile icon="basket" label="Food" status="ok" />
          <ToonTile icon="bell" label="Staff" status="bad" onClick={() => {}} />
          <ToonTile icon="axe" label="Tools" status="warn" />
          <ToonTile icon="trophy" label="Rank" status="locked" />
          <ToonTile icon="gift" label="Gift" />
          <ToonTile icon="crown" label="Crown" status="ok" />
        </div>
      </ToonCard>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Lab />);
