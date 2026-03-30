// games/uno/UnoCard.tsx
// Individual UNO card visual component — fully redesigned.

import type { UnoCard as UnoCardType, UnoColor } from "../types";
import { cardLabel, colorHex } from "../utils/unoLogic";

interface UnoCardProps {
  card: UnoCardType;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  faceDown?: boolean;
  playable?: boolean; // green glow hint
}

const SIZE = {
  xs: { wrap: "w-9 h-13",    center: "text-base", corner: "text-[9px]",  pip: "w-2 h-2"    },
  sm: { wrap: "w-12 h-17",   center: "text-xl",   corner: "text-[10px]", pip: "w-2.5 h-2.5" },
  md: { wrap: "w-16 h-24",   center: "text-3xl",  corner: "text-xs",     pip: "w-3 h-3"    },
  lg: { wrap: "w-20 h-[116px]", center: "text-4xl",  corner: "text-sm",     pip: "w-3.5 h-3.5"},
};

// Card face renders the colored front
export function UnoCardFace({
  card, selected, disabled, playable, onClick, size = "md",
}: UnoCardProps) {
  const s = SIZE[size];
  const label = cardLabel(card);
  const hex = card.color === "wild" ? null : colorHex(card.color);
  const isWild = card.color === "wild";

  // White oval in center
  const ovalSize = size === "xs" ? "w-5 h-7" : size === "sm" ? "w-7 h-10" : size === "md" ? "w-9 h-14" : "w-12 h-18";

  return (
    <button
      onClick={onClick}
      disabled={disabled || !onClick}
      title={isWild ? `Wild ${card.value === "wild4" ? "Draw Four" : ""}` : `${card.color} ${label}`}
      className={[
        s.wrap,
        "relative flex flex-col items-center justify-between p-1.5 rounded-xl border-2 select-none overflow-hidden",
        "transition-all duration-150",
        onClick && !disabled ? "cursor-pointer" : "cursor-default",
        // lift & glow when playable and it's your turn
        playable && !disabled && onClick
          ? "hover:-translate-y-3 hover:shadow-2xl hover:border-white/80 hover:z-20"
          : "",
        // slightly elevated when selected
        selected ? "-translate-y-4 z-30 ring-4 ring-white shadow-2xl scale-105" : "",
        // barely dimmed when not playable (but still colored!)
        disabled && !selected ? "opacity-60 brightness-75" : "",
      ].join(" ")}
      style={{
        background: isWild
          ? "linear-gradient(145deg, #312e81 0%, #1e1b4b 100%)"
          : `linear-gradient(145deg, ${hex}ff 0%, ${hex}bb 100%)`,
        borderColor: selected
          ? "#ffffff"
          : playable && !disabled
          ? `${hex ?? "#a855f7"}cc`
          : isWild
          ? "#6d28d999"
          : `${hex}77`,
        boxShadow: selected
          ? `0 0 24px ${hex ?? "#a855f7"}, 0 8px 24px rgba(0,0,0,0.5)`
          : playable && !disabled
          ? `0 0 12px ${hex ?? "#a855f7"}66`
          : "0 2px 8px rgba(0,0,0,0.4)",
      }}
    >
      {/* Top-left pip */}
      <div className={`self-start font-black text-white/90 leading-none ${s.corner}`}>
        {isWild ? (card.value === "wild4" ? "+4" : "W") : label}
      </div>

      {/* Center oval with symbol */}
      <div className={`${ovalSize} rounded-full bg-white/90 flex items-center justify-center shadow-inner overflow-hidden`}
        style={{ transform: "rotate(-20deg)" }}>
        <span
          className={`${s.center} font-black leading-none`}
          style={{
            transform: "rotate(20deg)",
            color: isWild ? "#4c1d95" : hex ?? "#1e1b4b",
          }}
        >
          {isWild ? (
            <div className="grid grid-cols-2 gap-0.5">
              {["#ef4444","#3b82f6","#22c55e","#eab308"].map(c => (
                <div key={c} className={`${s.pip} rounded-sm`} style={{ background: c }} />
              ))}
            </div>
          ) : (
            label
          )}
        </span>
      </div>

      {/* Bottom-right pip (rotated 180°) */}
      <div className={`self-end font-black text-white/90 leading-none rotate-180 ${s.corner}`}>
        {isWild ? (card.value === "wild4" ? "+4" : "W") : label}
      </div>

      {/* Glossy sheen */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/25 via-transparent to-black/10 pointer-events-none" />

      {/* Playable pulse ring */}
      {playable && !disabled && !selected && (
        <div className="absolute inset-0 rounded-xl border-2 border-white/40 animate-pulse pointer-events-none" />
      )}
    </button>
  );
}

// Card back (for opponent hands or draw pile)
export function UnoCardBack({ size = "md" }: { size?: "xs"|"sm"|"md"|"lg" }) {
  const s = SIZE[size];
  return (
    <div className={`${s.wrap} relative rounded-xl border-2 border-slate-600 overflow-hidden select-none`}
      style={{ background: "linear-gradient(145deg, #1e293b 0%, #0f172a 100%)" }}>
      {/* Inner border frame */}
      <div className="absolute inset-1.5 rounded-lg border-2 border-slate-600/50
        flex items-center justify-center overflow-hidden"
        style={{ background: "linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #7f1d1d 100%)" }}>
        <span className="font-black text-white tracking-tight text-sm drop-shadow">UNO</span>
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none rounded-xl" />
    </div>
  );
}

// Main export used in hand
export function UnoCardComponent({ card, onClick, disabled, selected, size = "md", faceDown, playable }: UnoCardProps) {
  if (faceDown) return <UnoCardBack size={size} />;
  return (
    <UnoCardFace
      card={card}
      onClick={onClick}
      disabled={disabled}
      selected={selected}
      size={size}
      playable={playable}
    />
  );
}

// ── Color Picker Modal ─────────────────────────────────────────────────────────
interface ColorPickerProps {
  onChoose: (color: UnoColor) => void;
}

export function ColorPicker({ onChoose }: ColorPickerProps) {
  const COLS: { color: UnoColor; hex: string; emoji: string; label: string }[] = [
    { color: "red",    hex: "#ef4444", emoji: "🔴", label: "Red"    },
    { color: "blue",   hex: "#3b82f6", emoji: "🔵", label: "Blue"   },
    { color: "green",  hex: "#22c55e", emoji: "🟢", label: "Green"  },
    { color: "yellow", hex: "#eab308", emoji: "🟡", label: "Yellow" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-lg animate-fade-in">
      <div className="bg-slate-900/95 border border-slate-600 rounded-3xl p-8 flex flex-col items-center gap-6
        shadow-2xl shadow-black/50 max-w-xs w-full mx-4">
        <div className="text-4xl">🌈</div>
        <div className="text-center">
          <h3 className="text-2xl font-black text-white mb-1">Choose a Color</h3>
          <p className="text-slate-400 text-sm">Pick the color you want to play</p>
        </div>
        <div className="grid grid-cols-2 gap-3 w-full">
          {COLS.map(({ color, hex, emoji, label }) => (
            <button
              key={color}
              onClick={() => onChoose(color)}
              className="flex flex-col items-center gap-2 py-5 rounded-2xl font-bold text-white
                border-2 border-transparent hover:border-white/60 hover:scale-105 active:scale-95
                transition-all duration-150 shadow-lg"
              style={{ background: `linear-gradient(145deg, ${hex}ee, ${hex}99)` }}
            >
              <span className="text-3xl">{emoji}</span>
              <span className="text-sm font-black">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
