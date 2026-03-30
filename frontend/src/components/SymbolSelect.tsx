import { motion } from "framer-motion";
import type { Player } from "@/types/game";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SymbolSelectProps {
  onSelectSymbol: (symbol: Player) => void;
  onBack: () => void;
}

const SYMBOLS: {
  symbol: Player;
  title: string;
  subtitle: string;
  accent: string;
}[] = [
  {
    symbol: "X",
    title: "Vanguard X",
    subtitle: "Command the first strike",
    accent: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  },
  {
    symbol: "O",
    title: "Sentinel O",
    subtitle: "Master the counter-play",
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1 },
};

export default function SymbolSelect({ onSelectSymbol, onBack }: SymbolSelectProps) {
  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center gap-10 w-full max-w-sm text-center"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="space-y-4">
        <div className="flex justify-center items-center gap-6 text-6xl font-black italic tracking-tighter">
          <span className="text-rose-500 drop-shadow-[0_0_15px_rgba(244,63,94,0.5)]">X</span>
          <span className="text-slate-700 text-2xl not-italic tracking-normal">VS</span>
          <span className="text-emerald-500 drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]">O</span>
        </div>
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-white uppercase italic">Choose Your Side</h2>
          <p className="text-muted-foreground text-sm font-medium italic">Determine your destiny on the grid</p>
        </div>
      </motion.div>

      {/* Choice cards */}
      <div className="grid grid-cols-1 gap-4 w-full">
        {SYMBOLS.map(({ symbol, title, subtitle, accent }) => (
          <motion.div key={symbol} variants={itemVariants}>
            <button
              onClick={() => onSelectSymbol(symbol)}
              className="w-full group text-left outline-none transition-transform active:scale-95"
            >
              <Card className={cn(
                "relative overflow-hidden border-white/5 transition-all duration-300",
                "group-hover:border-primary/40 group-hover:bg-primary/5",
                "bg-slate-900/40 shadow-xl"
              )}>
                <CardContent className="p-6 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-black text-xl text-white group-hover:text-primary transition-colors tracking-tight italic">
                      {title}
                    </div>
                    <div className="text-[10px] uppercase font-black tracking-[0.2em] text-muted-foreground group-hover:text-slate-300 transition-colors">
                      {subtitle}
                    </div>
                  </div>
                  <div className={cn(
                    "w-16 h-16 rounded-2xl border flex items-center justify-center text-4xl font-black italic shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:rotate-6",
                    accent
                  )}>
                    {symbol}
                  </div>
                </CardContent>
                
                {/* Visual marker */}
                <div className={cn("absolute left-0 top-0 bottom-0 w-1", accent.split(' ')[2])} />
              </Card>
            </button>
          </motion.div>
        ))}
      </div>

      {/* Back button */}
      <motion.div variants={itemVariants} className="w-full">
        <Button
          variant="ghost"
          onClick={onBack}
          className="w-full text-muted-foreground hover:text-white font-black tracking-widest uppercase text-xs"
        >
          ← Return to Command Center
        </Button>
      </motion.div>
    </motion.div>
  );
}
