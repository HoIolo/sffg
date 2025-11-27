import React from 'react';
import { MatchResult, GameMode } from '../../types';

interface GameOverProps {
    matchResult: MatchResult;
    commentary: string;
    loadingCommentary: boolean;
    gameMode: GameMode;
    onRematch: () => void;
    onBackToMenu: () => void;
}

export default function GameOver({
    matchResult,
    commentary,
    loadingCommentary,
    gameMode,
    onRematch,
    onBackToMenu
}: GameOverProps) {
    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-8 text-center animate-fade-in">
            <div className="w-full h-2 bg-gradient-to-r from-transparent via-red-600 to-transparent mb-12"></div>

            <h2 className={`text-9xl font-['Black_Ops_One'] mb-4 italic ${matchResult.winner === 'PLAYER' ? 'text-cyan-500 drop-shadow-[0_0_50px_rgba(6,182,212,0.6)]' : 'text-red-600 drop-shadow-[0_0_50px_rgba(220,38,38,0.6)]'}`}>
                {matchResult.winner === 'PLAYER' ? '胜利' : '失败'}
            </h2>
            <div className="text-3xl text-white font-[Orbitron] mb-8 tracking-[0.5em] uppercase">
                {matchResult.winner === 'PLAYER' ? '目标已清除' : '系统严重受损'}
            </div>

            <div className="max-w-3xl w-full bg-gray-900/60 p-10 border border-gray-700 relative overflow-hidden shadow-2xl group">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-cyan-500 via-purple-500 to-red-500"></div>
                {loadingCommentary ? (
                    <div className="flex flex-col items-center justify-center space-y-4 py-8">
                        <div className="w-12 h-12 border-4 border-t-cyan-400 border-r-transparent border-b-purple-500 border-l-transparent rounded-full animate-spin"></div>
                        <span className="font-[Orbitron] tracking-widest text-sm text-cyan-400 animate-pulse">正在解密战斗记录...</span>
                    </div>
                ) : (
                    <div className="text-center">
                        <p className="text-[10px] text-cyan-500 mb-4 uppercase tracking-[0.3em] font-[Orbitron]">AI 实时解说</p>
                        <p className="text-2xl italic text-gray-100 font-[Rajdhani] font-medium leading-relaxed drop-shadow-md">"{commentary}"</p>
                    </div>
                )}
            </div>

            <div className="flex gap-8 mt-12">
                <button
                    onClick={onRematch}
                    className="px-12 py-4 bg-white text-black hover:bg-cyan-400 hover:text-black font-[Orbitron] font-black shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all hover:-translate-y-1 uppercase tracking-widest clip-corner"
                >
                    {gameMode === GameMode.MULTIPLAYER ? '申请再战' : '重启系统'}
                </button>
                <button
                    onClick={onBackToMenu}
                    className="px-12 py-4 border-2 border-gray-600 text-gray-400 hover:border-white hover:text-white font-[Orbitron] font-bold transition-all uppercase tracking-widest hover:shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                >
                    主菜单
                </button>
            </div>
        </div>
    );
}
