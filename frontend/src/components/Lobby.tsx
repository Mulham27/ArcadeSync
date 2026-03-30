import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hash, Plus, Rocket, ShieldCheck } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface LobbyProps {
  onCreateRoom: () => void;
  onJoinRoom: (roomId: string) => void;
  error: string | null;
}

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
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export default function Lobby({ onCreateRoom, onJoinRoom, error }: LobbyProps) {
  const [roomIdInput, setRoomIdInput] = useState("");

  const handleJoin = () => {
    const trimmed = roomIdInput.trim().toUpperCase();
    if (trimmed.length > 0) onJoinRoom(trimmed);
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center gap-8 w-full max-w-sm"
    >
      {/* Premium Hero Section */}
      <motion.div variants={itemVariants} className="relative group">
        <div className="absolute inset-0 bg-primary/20 blur-[30px] rounded-full group-hover:bg-primary/30 transition-colors" />
        <div className="relative flex items-center justify-center w-24 h-24 rounded-[2rem] bg-slate-900 border border-white/10 shadow-2xl text-5xl">
          <ShieldCheck className="w-12 h-12 text-primary" />
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="text-center space-y-2">
        <h1 className="text-4xl font-black tracking-tight text-white px-2">
          Multiplayer <span className="text-primary">Arena</span>
        </h1>
        <p className="text-muted-foreground text-sm font-medium">Connect to the grid and start your battle</p>
      </motion.div>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs text-center font-bold uppercase tracking-wider"
          >
            ⚠️ {error}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={itemVariants} className="w-full space-y-6">
        {/* Create room */}
        <Button
          id="btn-create-room"
          onClick={onCreateRoom}
          className="w-full h-16 rounded-2xl font-black text-lg bg-primary hover:bg-primary/90 shadow-[0_8px_30px_rgb(124,58,237,0.3)] transition-all active:scale-95 group"
        >
          <Plus className="mr-2 h-5 w-5 transition-transform group-hover:rotate-90" />
          Create New Room
        </Button>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/5" />
          </div>
          <span className="relative bg-slate-900/40 px-4 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
            or join existing
          </span>
        </div>

        {/* Join room */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="input-room-id" className="text-[10px] font-black uppercase tracking-[0.1em] text-muted-foreground ml-1">
              Secret Room Code
            </Label>
                <div className="relative">
              <Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="input-room-id"
                placeholder="AB12CD"
                value={roomIdInput}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRoomIdInput(e.target.value.toUpperCase())}
                onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && handleJoin()}
                maxLength={8}
                className="h-14 pl-12 rounded-2xl bg-white/5 border-white/10 text-white placeholder:text-slate-600 font-mono text-lg tracking-[0.2em] focus-visible:ring-primary focus-visible:ring-offset-0"
              />
            </div>
          </div>
          <Button
            id="btn-join-room"
            variant="secondary"
            onClick={handleJoin}
            disabled={roomIdInput.trim().length === 0}
            className="w-full h-14 rounded-2xl font-bold transition-all active:scale-95 disabled:opacity-30 group"
          >
            <Rocket className="mr-2 h-4 w-4 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
            Launch into Match
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
