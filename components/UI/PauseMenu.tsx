import React from 'react';

interface PauseMenuProps {
    bgmEnabled: boolean;
    aiEnabled: boolean;
    onToggleBGM: () => void;
    onToggleAI: () => void;
    onResume: () => void;
    onBackToMenu: () => void;
}

export default function PauseMenu({
    bgmEnabled,
    aiEnabled,
    onToggleBGM,
    onToggleAI,
    onResume,
    onBackToMenu
}: PauseMenuProps) {
    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/70 backdrop-blur-md animate-fade-in">
            <div className="w-full max-w-2xl bg-gray-900/90 border border-gray-700 p-8 shadow-[0_0_50px_rgba(0,0,0,0.8)] relative clip-corner">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-red-500"></div>

                <h2 className="text-5xl font-['Black_Ops_One'] text-white text-center mb-2 tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">系统暂停</h2>
                <p className="text-center text-cyan-400 font-[Orbitron] tracking-[0.5em] text-xs mb-10">模拟已停止</p>

                <div className="space-y-6 px-12">
                    {/* BGM Toggle */}
                    <div className="flex justify-between items-center border-b border-gray-800 pb-4">
                        <span className="font-[Rajdhani] text-2xl text-gray-300 uppercase">背景音乐</span>
                        <button
                            onClick={onToggleBGM}
                            className={`w-16 h-8 rounded-full relative transition-colors duration-300 ${bgmEnabled ? 'bg-cyan-600' : 'bg-gray-700'}`}
                        >
                            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-all duration-300 ${bgmEnabled ? 'left-9' : 'left-1'}`}></div>
                        </button>
                    </div>

                    {/* AI Toggle */}
                    <div className="flex justify-between items-center border-b border-gray-800 pb-4">
                        <span className="font-[Rajdhani] text-2xl text-gray-300 uppercase">AI 对手</span>
                        <button
                            onClick={onToggleAI}
                            className={`w-16 h-8 rounded-full relative transition-colors duration-300 ${aiEnabled ? 'bg-red-600' : 'bg-gray-700'}`}
                        >
                            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-all duration-300 ${aiEnabled ? 'left-9' : 'left-1'}`}></div>
                        </button>
                    </div>
                </div>

                <div className="flex gap-4 mt-10 justify-center">
                    <button
                        onClick={onResume}
                        className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-[Orbitron] font-bold uppercase tracking-wider skew-x-[-12deg] transition-all hover:scale-105 shadow-[0_0_15px_rgba(8,145,178,0.5)]"
                    >
                        <span className="block skew-x-[12deg]">继续游戏</span>
                    </button>
                    <button
                        onClick={onBackToMenu}
                        className="px-8 py-3 border border-gray-600 hover:border-red-500 hover:text-red-400 text-gray-400 font-[Orbitron] font-bold uppercase tracking-wider skew-x-[-12deg] transition-all"
                    >
                        <span className="block skew-x-[12deg]">退出至菜单</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
