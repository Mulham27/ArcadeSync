import React from "react";
import { motion } from "framer-motion";
import type { AIDifficulty } from "@/types/game";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Brain, Sparkles, Sword } from "@/lib/icons";

interface DifficultySelectProps {
  onSelectDifficulty: (difficulty: AIDifficulty) => void;
  onBack: () => void;
}

const DIFFICULTIES: {
  difficulty: AIDifficulty;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  accent: string;
}[] = [
  {
    difficulty: "easy",
    icon: Sparkles,
    title: "Easy",
    subtitle: "Perfect for a casual practice round",
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    difficulty: "medium",
    icon: Sword,
    title: "Medium",
    subtitle: "A balanced challenge for skilled players",
    accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
  {
    difficulty: "hard",
    icon: Brain,
    title: "Hard (Impossible)",
    subtitle: "The ultimate test against the machine",
    accent: "text-rose-400 bg-rose-500/10 border-rose-500/20",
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
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

export default function DifficultySelect({ onSelectDifficulty, onBack }: DifficultySelectProps) {
  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center gap-10 w-full max-w-sm"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="text-center space-y-3">
        <div className="relative inline-block">
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse" />
          <Brain className="relative w-14 h-14 text-primary mx-auto" />
        </div>
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-white px-2">AI Consciousness</h2>
          <p className="text-muted-foreground text-sm font-medium">Fine-tune the neural network difficulty</p>
        </div>
      </motion.div>

      {/* Difficulty cards */}
      <div className="flex flex-col gap-4 w-full">
        {DIFFICULTIES.map(({ difficulty, icon: Icon, title, subtitle, accent }) => (
          <motion.div key={difficulty} variants={itemVariants}>
            <button
              onClick={() => onSelectDifficulty(difficulty)}
              className="w-full group text-left outline-none transition-transform active:scale-95"
            >
              <Card className={cn(
                "relative overflow-hidden border-white/5 transition-all duration-300",
                "group-hover:border-primary/40 group-hover:bg-primary/5",
                "bg-slate-900/40 shadow-xl"
              )}>
                <CardContent className="p-5 flex items-center gap-5">
                  <div className={cn(
                    "flex-shrink-0 w-12 h-12 rounded-2xl border flex items-center justify-center shadow-lg transition-all group-hover:scale-110",
                    accent
                  )}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="font-bold text-white group-hover:text-primary transition-colors">{title}</div>
                    <div className="text-[10px] uppercase font-black tracking-widest text-muted-foreground group-hover:text-slate-300 transition-colors mt-0.5">
                      {subtitle}
                    </div>
                  </div>
                </CardContent>
                
                {/* Visual indicator of difficulty */}
                <div className="absolute right-0 bottom-0 top-0 w-1" style={{ color: "transparent" }}>
                   <div className={cn("h-full w-full", accent.split(' ')[1])} />
                </div>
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
          className="w-full text-muted-foreground hover:text-white"
        >
          ← Return to Mode Selection
        </Button>
      </motion.div>
    </motion.div>
  );
}
