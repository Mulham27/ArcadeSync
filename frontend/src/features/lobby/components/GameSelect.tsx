import { motion } from "framer-motion";
import type { GameType } from "@/types/game";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { FaGamepad, FaHashtag, FaGhost } from "react-icons/fa";
import { GiSnake } from "react-icons/gi";

import { TbCards } from "react-icons/tb";
import { MdGrid4X4 } from "react-icons/md";
import type { IconType } from "react-icons";
import { ArrowRight } from "@/lib/icons";

interface GameSelectProps {
  onSelectGame: (game: GameType) => void;
}

const GAMES: { 
  type: GameType; 
  icon: IconType; 
  title: string; 
  desc: string; 
  gradient: string;
  shadowGlow: string;
  borderHover: string;
}[] = [
  {
    type: "tictactoe",
    icon: FaHashtag,
    title: "Tic-Tac-Toe",
    desc: "The classic game of X's and O's. Play against friends globally or test your wits against the AI.",
    gradient: "from-indigo-500/20 to-indigo-500/5",
    shadowGlow: "group-hover:shadow-[0_0_30px_-10px_rgba(99,102,241,0.4)]",
    borderHover: "group-hover:border-indigo-500/50",
  },
  {
    type: "snake",
    icon: GiSnake,
    title: "Snake",
    desc: "Classic arcade action. Grow long, don't hit yourself, and top the leaderboards!",
    gradient: "from-emerald-500/20 to-emerald-500/5",
    shadowGlow: "group-hover:shadow-[0_0_30px_-10px_rgba(16,185,129,0.4)]",
    borderHover: "group-hover:border-emerald-500/50",
  },
  {
    type: "pacman",
    icon: FaGhost,
    title: "Pac-Man",
    desc: "Eat the dots, avoid the ghosts. Can you clear the maze and survive to the end?",
    gradient: "from-yellow-400/20 to-yellow-400/5",
    shadowGlow: "group-hover:shadow-[0_0_30px_-10px_rgba(250,204,21,0.4)]",
    borderHover: "group-hover:border-yellow-400/50",
  },
  {
    type: "uno",
    icon: TbCards,
    title: "UNO",
    desc: "Race to empty your hand! Play cards, call UNO, and outsmart your opponents.",
    gradient: "from-rose-500/20 to-rose-500/5",
    shadowGlow: "group-hover:shadow-[0_0_30px_-10px_rgba(244,63,94,0.4)]",
    borderHover: "group-hover:border-rose-500/50",
  },
  {
    type: "2048",
    icon: MdGrid4X4,
    title: "2048 Duel",
    desc: "Race to build the legendary 2048 tile! Go head-to-head online or battle the AI.",
    gradient: "from-orange-500/20 to-orange-500/5",
    shadowGlow: "group-hover:shadow-[0_0_30px_-10px_rgba(249,115,22,0.4)]",
    borderHover: "group-hover:border-orange-500/50",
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
  hidden: { opacity: 0, scale: 0.95, y: 30 },
  visible: { 
    opacity: 1, 
    scale: 1, 
    y: 0, 
    transition: { duration: 0.5, ease: "easeOut" as const } 
  },
};

export default function GameSelect({ onSelectGame }: GameSelectProps) {
  return (
    <div className="space-y-12 w-full max-w-4xl mx-auto pb-8">
      {/* Dynamic Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="text-center space-y-5"
      >
        <div className="relative inline-flex items-center justify-center p-5 rounded-3xl bg-primary/10 border border-primary/20 shadow-inner group">
          <div className="absolute inset-0 rounded-3xl bg-primary/20 blur-xl opacity-50 group-hover:opacity-100 transition-opacity duration-700" />
          <FaGamepad className="relative text-5xl text-primary drop-shadow-[0_0_15px_rgba(124,58,237,0.5)] animate-bounce-slow" />
        </div>
        <div className="space-y-2">
          <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-white uppercase italic">
            Arcade<span className="text-primary tracking-tighter">Sync</span>
          </h1>
          <p className="text-muted-foreground text-sm md:text-base font-semibold uppercase tracking-widest">
            Select your adventure and dive into the action
          </p>
        </div>
      </motion.div>

      {/* Grid Layout */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full"
      >
        {GAMES.map((game) => {
          const Icon = game.icon;
          
          return (
            <motion.div 
              key={game.type} 
              variants={itemVariants}
            >
              <button
                onClick={() => onSelectGame(game.type)}
                className="w-full h-full text-left outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-3xl transition-transform active:scale-[0.98] group"
              >
                <Card className={cn(
                  "relative h-full overflow-hidden border-white/5 transition-all duration-500",
                  "bg-slate-900/60 backdrop-blur-md",
                  game.shadowGlow,
                  game.borderHover
                )}>
                  <CardContent className={cn(
                    "p-8 flex flex-col items-center text-center gap-6 h-full min-h-[300px] justify-center"
                  )}>
                    {/* Icon Container */}
                    <div className={cn(
                      "flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br flex items-center justify-center text-3xl md:text-4xl shadow-xl transition-all duration-500",
                      "group-hover:scale-110 group-hover:rotate-6",
                      game.gradient
                    )}>
                      <Icon className="text-white drop-shadow-md" />
                    </div>

                    {/* Text Details */}
                    <div className="flex-1 space-y-2 relative z-10">
                      <h3 className="text-xl md:text-2xl font-black italic tracking-tight text-white group-hover:text-primary transition-colors duration-300 uppercase">
                        {game.title}
                      </h3>
                      <p className="text-muted-foreground text-sm leading-relaxed group-hover:text-slate-300 transition-colors duration-300">
                        {game.desc}
                      </p>
                    </div>

                    {/* Arrow Indicator */}
                    <div className="hidden md:flex flex-shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-500 -translate-x-4 group-hover:translate-x-0 items-center justify-center h-12 w-12 rounded-full bg-white/5 border border-white/10">
                      <ArrowRight className="text-primary w-5 h-5" />
                    </div>
                  </CardContent>
                  
                  {/* Sweep highlight animation on hover */}
                  <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                  <div className="absolute inset-y-0 -left-px w-px bg-gradient-to-b from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 delay-100" />
                  
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-[1.5s] ease-in-out pointer-events-none" />
                </Card>
              </button>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
