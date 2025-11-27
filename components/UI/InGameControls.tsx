import React from 'react';
import { GameStage } from '../../types';

interface InGameControlsProps {
    stage: GameStage;
    aiEnabled: boolean;
    onToggleStage: () => void;
    onToggleAI: () => void;
}

export default function InGameControls({ stage, aiEnabled, onToggleStage, onToggleAI }: InGameControlsProps) {
    return (
        <div className="absolute bottom-0 w-full flex justify-center pb-2 z-30 opacity-0 hover:opacity-100 transition-opacity duration-300">
            <div className="w-full max-w-4xl bg-gray-900/90 border border-gray-700 rounded-lg p-2 flex justify-between items-center backdrop-blur shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                <button
                    onClick={onToggleStage}
                    className="flex items-center gap-2 bg-black/40 hover:bg-black/60 px-4 py-1 border border-cyan-500/30 rounded transition-all hover:border-cyan-400 group"
                >
                    <span className="w-2 h-2 rounded-full bg-cyan-400 group-hover:animate-pulse"></span>
                    <span className="text-xs text-cyan-200 font-[Orbitron] uppercase tracking-wider">
                        {stage === GameStage.DOJO ? '虚空道场' : '霓虹都市'}
                    </span>
                </button>

                <span className="text-[10px] text-gray-500 font-mono">按 'P' 暂停</span>

                <div className="flex items-center gap-3 bg-black/40 px-4 py-1 rounded border border-gray-700/50 pointer-events-auto">
                    <span className={`text-xs font-[Orbitron] font-bold tracking-wider ${aiEnabled ? 'text-red-500 animate-pulse' : 'text-gray-500'}`}>
                        {aiEnabled ? 'AI: 致命' : 'AI: 训练'}
                    </span>
                    <button
                        onClick={onToggleAI}
                        className={`w-10 h-5 rounded-sm transition-colors relative skew-x-[10deg] border border-white/20 ${aiEnabled ? 'bg-red-900/80' : 'bg-gray-800'}`}
                    >
                        <div className={`absolute top-0.5 w-4 h-3.5 bg-white/90 shadow-[0_0_5px_white] transition-all duration-300 ${aiEnabled ? 'left-5 bg-red-400' : 'left-0.5'}`} />
                    </button>
                </div>
            </div>
        </div>
    );
}
