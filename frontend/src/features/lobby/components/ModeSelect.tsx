import React from "react";
import { motion } from "framer-motion";
import type { GameMode, GameType } from "@/types/game";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Globe, Users, Cpu, Zap } from "@/lib/icons";

interface ModeSelectProps {
  onSelectMode: (mode: GameMode) => void;
  gameType: GameType;
}

const MODES: { mode: GameMode; icon: React.ComponentType<{ className?: string }>; title: string; desc: string; gradient: string }[] = [
  {
    mode: "online",
    icon: Globe,
    title: "Online Multiplayer",
    desc: "Battle friends across the digital grid",
    gradient: "from-indigo-500/20 to-indigo-500/5",
  },
  {
    mode: "local",
    icon: Users,
    title: "Local Multiplayer",
    desc: "Shared screen combat for two players",
    gradient: "from-emerald-500/20 to-emerald-500/5",
  },
  {
    mode: "ai",
    icon: Cpu,
    title: "Challenge AI",
    desc: "Test your skills against the machine",
    gradient: "from-rose-500/20 to-rose-500/5",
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
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

export default function ModeSelect({ onSelectMode, gameType }: ModeSelectProps) {
  const availableModes = MODES.filter(m => {
    if (gameType === "pacman" && m.mode === "local") return false;
    return true;
  });

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center gap-8 w-full max-w-sm"
    >
      <motion.div variants={itemVariants} className="relative">
        <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
        <div className="relative flex items-center justify-center w-24 h-24 rounded-3xl bg-slate-900 border border-white/10 shadow-2xl text-5xl">
          <Zap className="w-12 h-12 text-primary" />
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="text-center space-y-2">
        <h1 className="text-4xl font-black tracking-tight text-white">
          Select <span className="text-primary">Mode</span>
        </h1>
        <p className="text-muted-foreground text-sm font-medium">Choose your theater of operations</p>
      </motion.div>

      <div className="flex flex-col gap-4 w-full">
        {availableModes.map(({ mode, icon: Icon, title, desc, gradient }) => (
          <motion.div key={mode} variants={itemVariants}>
            <button
              onClick={() => onSelectMode(mode)}
              className="w-full group text-left outline-none transition-transform active:scale-95"
            >
              <Card className={cn(
                "relative overflow-hidden border-white/5 transition-all duration-300",
                "group-hover:border-primary/40 group-hover:bg-primary/5",
                "bg-slate-900/40"
              )}>
                <CardContent className="p-5 flex items-center gap-5">
                  <div className={cn(
                    "flex-shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:scale-110",
                    gradient
                  )}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="font-bold text-white group-hover:text-primary transition-colors">{title}</div>
                    <div className="text-[10px] uppercase font-black tracking-widest text-muted-foreground group-hover:text-slate-300 transition-colors">
                      {desc}
                    </div>
                  </div>
                </CardContent>
                
                {/* Glossy sweep */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </Card>
            </button>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
