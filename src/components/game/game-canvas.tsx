"use client";

import React, { useRef, useEffect, useCallback } from 'react';

// Game configuration
const PLAYER_WIDTH = 20;
const PLAYER_HEIGHT = 20;
const PLAYER_SPEED = 4;
const JUMP_FORCE = 11;
const GRAVITY = 0.5;

const PLATFORM_HEIGHT = 12;
const MIN_PLATFORM_WIDTH = 70;
const MAX_PLATFORM_WIDTH = 130;
const PLATFORM_COUNT = 25;
const VERTICAL_GAP_MIN = 70;
const VERTICAL_GAP_MAX = 110;
const HORIZONTAL_OFFSET_MAX = 150;

const COLORS = {
  PLAYER: '#D464F7', // Accent
  PLATFORM: '#6CFF61', // Primary
  BACKGROUND: '#2B4729',
  TEXT: '#6CFF61',
  GAMEOVER_TEXT: '#D464F7',
};

class SeededRandom {
  private seed: number;
  constructor(seedStr: string) {
    this.seed = this.hash(seedStr);
  }
  private hash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return Math.abs(hash);
  }
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
  nextBetween(min: number, max: number) {
    return min + this.next() * (max - min);
  }
}

type Player = { x: number; y: number; vx: number; vy: number; onGround: boolean; };
type Platform = { x: number; y: number; width: number; };

interface GameCanvasProps {
  seed: string;
  onScoreChange: (score: number) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ seed, onScoreChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameState = useRef({
    player: { x: 0, y: 0, vx: 0, vy: 0, onGround: false },
    platforms: [] as Platform[],
    cameraY: 0,
    keys: { left: false, right: false, space: false },
    score: 0,
    maxHeight: 0,
    gameOver: false,
    random: new SeededRandom(seed),
  });

  const onScoreChangeCallback = useCallback(onScoreChange, [onScoreChange]);

  const initGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = width;
    canvas.height = height;

    const state = gameState.current;
    state.random = new SeededRandom(seed);
    state.platforms = [];
    state.cameraY = 0;
    state.score = 0;
    state.gameOver = false;

    const startPlatform: Platform = {
      x: width / 2 - 50,
      y: height - 40,
      width: 100,
    };
    state.platforms.push(startPlatform);

    let lastPlatform = startPlatform;
    for (let i = 0; i < PLATFORM_COUNT * 2; i++) {
      const newY = lastPlatform.y - state.random.nextBetween(VERTICAL_GAP_MIN, VERTICAL_GAP_MAX);
      const newWidth = state.random.nextBetween(MIN_PLATFORM_WIDTH, MAX_PLATFORM_WIDTH);
      const newX = Math.max(0, Math.min(width - newWidth, lastPlatform.x + state.random.nextBetween(-HORIZONTAL_OFFSET_MAX, HORIZONTAL_OFFSET_MAX)));
      const newPlatform = { x: newX, y: newY, width: newWidth };
      state.platforms.push(newPlatform);
      lastPlatform = newPlatform;
    }

    state.player = {
      x: startPlatform.x + startPlatform.width / 2 - PLAYER_WIDTH / 2,
      y: startPlatform.y - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      onGround: false,
    };
    
    state.maxHeight = height - state.player.y;
    onScoreChangeCallback(0);
  }, [seed, onScoreChangeCallback]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initGame();
    
    const resizeObserver = new ResizeObserver(() => {
      initGame();
    });
    resizeObserver.observe(canvas);

    return () => resizeObserver.disconnect();
  }, [initGame]);

  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const state = gameState.current;

    const gameLoop = () => {
      if (state.gameOver) {
        ctx.fillStyle = "rgba(43, 71, 41, 0.75)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = COLORS.GAMEOVER_TEXT;
        ctx.font = 'bold 48px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
        cancelAnimationFrame(animationFrameId);
        return;
      }

      // Update state
      const { player, platforms, keys, random } = state;
      player.vx = 0;
      if (keys.left) player.vx = -PLAYER_SPEED;
      if (keys.right) player.vx = PLAYER_SPEED;

      player.vy += GRAVITY;
      player.x += player.vx;
      player.y += player.vy;

      if (player.x < 0) player.x = 0;
      if (player.x + PLAYER_WIDTH > canvas.width) player.x = canvas.width - PLAYER_WIDTH;
      
      player.onGround = false;
      for (const platform of platforms) {
        if (
          player.vy > 0 &&
          player.y + PLAYER_HEIGHT >= platform.y &&
          player.y + PLAYER_HEIGHT <= platform.y + PLATFORM_HEIGHT &&
          player.x + PLAYER_WIDTH > platform.x &&
          player.x < platform.x + platform.width
        ) {
          player.vy = 0;
          player.y = platform.y - PLAYER_HEIGHT;
          player.onGround = true;
        }
      }

      if (player.onGround && keys.space) {
        player.vy = -JUMP_FORCE;
        player.onGround = false;
      }

      // Camera
      if (player.y < state.cameraY + canvas.height / 2.5) {
        state.cameraY = player.y - canvas.height / 2.5;
      }
      
      // Score
      state.maxHeight = Math.max(state.maxHeight, (canvas.height - 40) - player.y);
      const newScore = Math.max(0, Math.floor(state.maxHeight / 20));
      if (newScore > state.score) {
        state.score = newScore;
        onScoreChangeCallback(newScore);
      }

      // Game Over Check
      if (player.y - state.cameraY > canvas.height) {
        state.gameOver = true;
      }

      // Platform recycling
      state.platforms = state.platforms.filter(p => p.y > state.cameraY - PLATFORM_HEIGHT);
      while(state.platforms.length < PLATFORM_COUNT * 2) {
        const lastPlatform = state.platforms[state.platforms.length - 1];
        const newY = lastPlatform.y - random.nextBetween(VERTICAL_GAP_MIN, VERTICAL_GAP_MAX);
        const newWidth = random.nextBetween(MIN_PLATFORM_WIDTH, MAX_PLATFORM_WIDTH);
        const newX = Math.max(0, Math.min(canvas.width - newWidth, lastPlatform.x + random.nextBetween(-HORIZONTAL_OFFSET_MAX, HORIZONTAL_OFFSET_MAX)));
        state.platforms.push({ x: newX, y: newY, width: newWidth });
      }

      // Render
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = COLORS.BACKGROUND;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(0, -state.cameraY);

      ctx.fillStyle = COLORS.PLATFORM;
      for (const platform of platforms) {
        ctx.fillRect(platform.x, platform.y, platform.width, PLATFORM_HEIGHT);
      }

      ctx.fillStyle = COLORS.PLAYER;
      ctx.fillRect(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT);
      
      ctx.restore();

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    gameLoop();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') state.keys.left = true;
      if (e.key === 'ArrowRight') state.keys.right = true;
      if (e.key === ' ' || e.key === 'Spacebar') state.keys.space = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') state.keys.left = false;
      if (e.key === 'ArrowRight') state.keys.right = false;
      if (e.key === ' ' || e.key === 'Spacebar') state.keys.space = false;
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [initGame, onScoreChangeCallback]);
  
  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
