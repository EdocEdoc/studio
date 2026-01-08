"use client";

import { useState, useEffect, FormEvent } from "react";
import { GameCanvas } from "@/components/game/game-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dices, Gamepad2 } from "lucide-react";

export default function Home() {
  const [seed, setSeed] = useState('');
  const [score, setScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);

  useEffect(() => {
    setSeed(Math.random().toString(36).substring(7));
  }, []);

  const handleNewGame = () => {
    setScore(0);
    setGameKey(prev => prev + 1);
  };

  const handleRandomSeed = () => {
    const newSeed = Math.random().toString(36).substring(7);
    setSeed(newSeed);
  }

  const startWithNewSeed = (e: FormEvent) => {
    e.preventDefault();
    handleNewGame();
  }

  return (
    <div className="bg-background min-h-screen flex flex-col items-center justify-center p-4 selection:bg-accent selection:text-accent-foreground">
      <div className="absolute top-4 left-4 flex items-center gap-2">
        <Gamepad2 className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-headline font-bold text-primary">
          Pixel Jump
        </h1>
      </div>

      <main className="w-full max-w-6xl mx-auto flex flex-col-reverse md:flex-row gap-6 md:gap-8 items-center md:items-start justify-center">
        <div className="w-full max-w-md md:max-w-none md:flex-1 aspect-[4/3] relative shadow-pixel-purple rounded-none border-2 border-foreground bg-black">
          {seed && <GameCanvas key={gameKey} seed={seed} onScoreChange={setScore} />}
        </div>
        
        <aside className="w-full max-w-xs flex-shrink-0">
          <Card className="rounded-none border-2 border-foreground bg-card shadow-pixel-green">
            <CardHeader className="border-b-2 border-foreground p-4">
              <CardTitle className="font-headline text-2xl text-primary">
                Game Info
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-6">
              <div className="space-y-2">
                <p className="text-lg font-headline text-primary/80">Score</p>
                <p className="text-5xl font-headline text-primary font-bold">{score}</p>
              </div>

              <form onSubmit={startWithNewSeed} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="seed-input" className="text-lg font-headline text-primary/80">Level Seed</Label>
                  <div className="flex items-center gap-2">
                    <Input 
                      id="seed-input" 
                      value={seed} 
                      onChange={(e) => setSeed(e.target.value)}
                      className="font-mono bg-input border-2 border-foreground rounded-none focus:ring-accent focus:ring-2 focus:ring-offset-0"
                      placeholder="Enter a seed"
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={handleRandomSeed} aria-label="Randomize Seed">
                      <Dices className="h-6 w-6 text-accent"/>
                    </Button>
                  </div>
                </div>

                <Button type="submit" className="w-full text-lg font-headline bg-accent text-accent-foreground hover:bg-accent/90 rounded-none border-2 border-foreground active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all shadow-pixel-sm-purple">
                  Start Game
                </Button>
              </form>
            </CardContent>
          </Card>
          <div className="mt-4 text-center text-muted-foreground font-mono text-xs space-y-1 p-2 bg-card/50 border-2 border-dashed border-foreground/50">
            <p className="font-bold text-foreground">Controls:</p>
            <p><span className="text-primary">← →</span> to Move</p>
            <p><span className="text-primary">[SPACE]</span> to Jump</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
