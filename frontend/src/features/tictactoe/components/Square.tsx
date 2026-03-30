import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface SquareProps {
  value: string;
  index: number;
  onClick: (index: number) => void;
  disabled: boolean;
  isWinner: boolean;
}

export default function Square({ value, index, onClick, disabled, isWinner }: SquareProps) {
  const isEmpty = value === "";

  return (
    <motion.button
      id={`square-${index}`}
      whileHover={!disabled && isEmpty ? { scale: 1.02, backgroundColor: "rgba(255, 255, 255, 0.05)" } : {}}
      whileTap={!disabled && isEmpty ? { scale: 0.95 } : {}}
      onClick={() => !disabled && isEmpty && onClick(index)}
      disabled={disabled && !isEmpty}
      className={cn(
        "relative flex items-center justify-center w-full aspect-square rounded-2xl text-5xl font-black transition-all duration-300 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        isWinner 
          ? "bg-primary/20 ring-2 ring-primary shadow-[0_0_20px_rgba(124,58,237,0.3)] z-10" 
          : "bg-slate-800/40 border border-white/5",
        !disabled && isEmpty ? "cursor-pointer" : "cursor-default"
      )}
      aria-label={`Square ${index + 1}: ${value || "empty"}`}
    >
      <AnimatePresence mode="wait">
        {value && (
          <motion.span
            key={value}
            initial={{ scale: 0, opacity: 0, rotate: -45 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            className={cn(
              "drop-shadow-lg",
              value === "X" ? "text-rose-500" : "text-emerald-500"
            )}
          >
            {value}
          </motion.span>
        )}
      </AnimatePresence>

      {!value && !disabled && (
        <span className="text-slate-700 text-sm opacity-0 group-hover:opacity-100 transition-opacity">
          ·
        </span>
      )}
    </motion.button>
  );
}
