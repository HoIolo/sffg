import React from 'react';
import { GameStage } from '../../types';

interface StageSelectionProps {
    onStageSelect: (stage: GameStage | 'RANDOM') => void;
    onBack: () => void;
}

export default function StageSelection({ onStageSelect, onBack }: StageSelectionProps) {
    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md animate-fade-in">
            <h2 className="text-5xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 mb-2 tracking-widest drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]">选择场地</h2>
            <p className="text-cyan-500 font-[Orbitron] tracking-[0.6em] text-xs mb-16 animate-pulse">正在初始化环境模拟</p>

            <div className="flex flex-wrap gap-8 justify-center px-4">
                {/* DOJO CARD */}
                <button
                    onClick={() => onStageSelect(GameStage.DOJO)}
                    className="group relative w-64 h-80 bg-gray-900 border border-gray-700 hover:border-purple-500 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(168,85,247,0.3)] overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#020617] via-[#2e1065] to-[#020617] opacity-80 group-hover:opacity-100 transition-opacity"></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                        <div className="w-16 h-16 rounded-full border-2 border-purple-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform bg-black/50 backdrop-blur">
                            <div className="w-2 h-2 bg-purple-400 rounded-full animate-ping"></div>
                        </div>
                        <span className="font-['Orbitron'] text-xl font-bold text-gray-200 group-hover:text-purple-300">虚空道场</span>
                        <span className="text-xs text-gray-500 mt-2 font-mono">虚拟现实</span>
                    </div>
                    <div className="absolute bottom-0 w-full h-1/2 bg-[linear-gradient(transparent_0%,rgba(168,85,247,0.1)_100%)]"></div>
                </button>

                {/* CITY CARD */}
                <button
                    onClick={() => onStageSelect(GameStage.CYBER_CITY)}
                    className="group relative w-64 h-80 bg-gray-900 border border-gray-700 hover:border-cyan-500 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)] overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a] via-[#1e3a8a] to-[#0f172a] opacity-80 group-hover:opacity-100 transition-opacity"></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                        <div className="w-16 h-16 rounded-full border-2 border-cyan-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform bg-black/50 backdrop-blur">
                            <div className="w-10 h-1 bg-cyan-400 shadow-[0_0_5px_cyan]"></div>
                        </div>
                        <span className="font-['Orbitron'] text-xl font-bold text-gray-200 group-hover:text-cyan-300">霓虹都市</span>
                        <span className="text-xs text-gray-500 mt-2 font-mono">城市特战</span>
                    </div>
                    <div className="absolute bottom-10 left-0 w-full flex justify-around opacity-30">
                        <div className="w-4 h-20 bg-cyan-500 blur-sm"></div>
                        <div className="w-6 h-12 bg-purple-500 blur-sm"></div>
                        <div className="w-4 h-24 bg-blue-500 blur-sm"></div>
                    </div>
                </button>

                {/* RANDOM CARD */}
                <button
                    onClick={() => onStageSelect('RANDOM')}
                    className="group relative w-64 h-80 bg-gray-900 border border-gray-700 hover:border-white transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black opacity-90"></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                        <div className="text-5xl font-['Black_Ops_One'] text-gray-600 group-hover:text-white transition-colors mb-4">?</div>
                        <span className="font-['Orbitron'] text-xl font-bold text-gray-200 group-hover:text-white">随机</span>
                        <span className="text-xs text-gray-500 mt-2 font-mono">系统选择</span>
                    </div>
                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle,transparent_20%,#000_120%)] group-hover:opacity-20"></div>
                </button>
            </div>

            <button
                onClick={onBack}
                className="mt-16 px-8 py-2 border border-gray-800 text-gray-500 hover:text-white hover:border-white transition-all font-[Orbitron] tracking-widest text-sm uppercase"
            >
                中止序列
            </button>
        </div>
    );
}
