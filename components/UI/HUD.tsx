import React from "react";
import { GameMode } from "../../types";

interface HUDProps {
  playerStats: { health: number; energy: number };
  enemyStats: { health: number; energy: number };
  gameMode?: GameMode;
  isHost?: boolean;
}

export default function HUD({
  playerStats,
  enemyStats,
  gameMode,
  isHost,
}: HUDProps) {
  // Helper to calculate bar width percentage
  const getBarWidth = (currentHp: number, min: number, max: number) => {
    if (currentHp >= max) return "100%";
    if (currentHp <= min) return "0%";
    return `${((currentHp - min) / (max - min)) * 100}%`;
  };

  // 5-Segment Energy Bar
  const renderEnergySegments = (energy: number, isPlayer: boolean) => {
    const maxBars = 5;
    const energyPerBar = 20;

    return (
      <div
        className={`flex w-[80%] mt-2 gap-1 h-3 transform ${
          isPlayer ? "-skew-x-12" : "skew-x-12"
        }`}
      >
        {[...Array(maxBars)].map((_, i) => {
          const segmentValue = Math.max(
            0,
            Math.min(energyPerBar, energy - i * energyPerBar)
          );
          const fillPct = (segmentValue / energyPerBar) * 100;
          const isFull = fillPct === 100;

          return (
            <div
              key={i}
              className="flex-1 bg-gray-900 border border-gray-700 relative overflow-hidden"
            >
              <div
                className={`h-full transition-all duration-100 ${
                  isPlayer
                    ? isFull
                      ? "bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
                      : "bg-cyan-700"
                    : isFull
                    ? gameMode === GameMode.MULTIPLAYER
                      ? "bg-red-500 shadow-[0_0_8px_#ef4444]"
                      : "bg-orange-500 shadow-[0_0_8px_#f97316]"
                    : gameMode === GameMode.MULTIPLAYER
                    ? "bg-red-800"
                    : "bg-orange-800"
                }`}
                style={{ width: `${fillPct}%` }}
              />
              {isFull && <div className="absolute inset-0 bg-white/20"></div>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="absolute top-0 left-0 w-full flex justify-center pt-6 z-30 pointer-events-none">
      <div className="w-full max-w-6xl flex justify-between items-start px-4">
        {/* Player Stats (P1) */}
        <div className="flex flex-col w-[40%] relative group">
          <div className="flex justify-between mb-2 items-end px-2">
            <span className="font-[Orbitron] font-black text-2xl text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] tracking-widest">
              {gameMode === GameMode.MULTIPLAYER ? "玩家1" : "Player 1"}
            </span>
            <span className="font-[Rajdhani] font-bold text-xl text-white">
              {Math.round(playerStats.health)}
            </span>
          </div>
          <div className="h-8 w-full bg-gray-900/80 transform -skew-x-12 border-2 border-gray-700 shadow-[0_0_15px_rgba(0,0,0,0.5)] relative overflow-hidden">
            <div
              className="absolute inset-0 bg-red-600 transition-all duration-200 ease-out"
              style={{ width: getBarWidth(playerStats.health, 0, 100) }}
            />
            <div
              className="absolute inset-0 bg-lime-500 transition-all duration-200 ease-out"
              style={{ width: getBarWidth(playerStats.health, 100, 200) }}
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-500 transition-all duration-200 ease-out"
              style={{ width: getBarWidth(playerStats.health, 200, 300) }}
            >
              <div className="absolute top-0 left-0 w-full h-[40%] bg-white/30"></div>
            </div>
          </div>
          {renderEnergySegments(playerStats.energy, true)}
          {playerStats.energy >= 100 && (
            <span className="absolute -bottom-5 left-0 text-[10px] text-purple-400 font-[Orbitron] font-bold tracking-widest animate-pulse">
              最大能量 // 维度破裂就绪
            </span>
          )}
        </div>

        {/* VS Logo */}
        <div className="absolute left-1/2 -translate-x-1/2 top-2 flex flex-col items-center">
          <div className="text-6xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-b from-red-500 to-red-900 drop-shadow-[0_0_15px_rgba(220,38,38,0.6)] scale-110">
            VS
          </div>
          <div className="text-xs text-gray-500 font-[Orbitron] tracking-[0.5em] mt-1">
            第 1 回合
          </div>
        </div>

        {/* Enemy Stats (P2) */}
        <div className="flex flex-col w-[40%] items-end relative">
          <div className="flex justify-between w-full mb-2 items-end px-2 flex-row-reverse">
            <span className="font-[Orbitron] font-black text-2xl text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)] tracking-widest">
              {gameMode === GameMode.MULTIPLAYER ? "玩家2" : "Player 2"}
            </span>
            <span className="font-[Rajdhani] font-bold text-xl text-white">
              {Math.round(enemyStats.health)}
            </span>
          </div>
          <div className="h-8 w-full bg-gray-900/80 transform skew-x-12 border-2 border-gray-700 shadow-[0_0_15px_rgba(0,0,0,0.5)] relative overflow-hidden">
            <div
              className="absolute inset-y-0 right-0 bg-purple-800 transition-all duration-200 ease-out"
              style={{ width: getBarWidth(enemyStats.health, 0, 100) }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-orange-500 transition-all duration-200 ease-out"
              style={{ width: getBarWidth(enemyStats.health, 100, 200) }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-gradient-to-l from-red-600 via-red-500 to-red-600 transition-all duration-200 ease-out"
              style={{ width: getBarWidth(enemyStats.health, 200, 300) }}
            >
              <div className="absolute top-0 left-0 w-full h-[40%] bg-white/30"></div>
            </div>
          </div>
          <div className="w-full flex justify-end">
            {renderEnergySegments(enemyStats.energy, false)}
          </div>
        </div>
      </div>
    </div>
  );
}
