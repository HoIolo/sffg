import React from 'react';

interface MainMenuProps {
    onStartPractice: () => void;
    onStartMultiplayer: () => void;
    bgmEnabled: boolean;
    onToggleBGM: () => void;
}

export default function MainMenu({ onStartPractice, onStartMultiplayer, bgmEnabled, onToggleBGM }: MainMenuProps) {
    return (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-gradient-to-b from-black/80 via-black/60 to-black/80 backdrop-blur-[2px]">
            {/* Animated Background Grid Lines */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,18,18,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(18,18,18,0.1)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none"></div>

            {/* Main Logo */}
            <div className="relative mb-12 text-center group">
                <div className="absolute -inset-10 bg-cyan-500/20 blur-[100px] rounded-full opacity-50 animate-pulse"></div>
                <h1 className="text-9xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-b from-white via-gray-200 to-gray-500 italic tracking-tighter drop-shadow-[0_0_35px_rgba(255,255,255,0.4)] relative z-10 glitch-header">
                    暗影
                </h1>
                <h1 className="text-9xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-b from-red-500 via-red-600 to-red-900 italic tracking-tighter drop-shadow-[0_0_35px_rgba(220,38,38,0.6)] -mt-8 ml-24 relative z-10 glitch-header-2">
                    格斗
                </h1>
                <div className="mt-6 flex items-center justify-center gap-4">
                    <div className="h-[2px] w-24 bg-gradient-to-r from-transparent to-cyan-400"></div>
                    <p className="text-cyan-400 font-[Orbitron] tracking-[0.5em] text-sm uppercase glow-text animate-pulse">神经网络格斗系统 v2.1</p>
                    <div className="h-[2px] w-24 bg-gradient-to-l from-transparent to-cyan-400"></div>
                </div>
            </div>

            {/* Main Menu Box */}
            <div className="relative w-full max-w-4xl flex gap-8 z-20">
                {/* Left: Controls Panel */}
                <div className="flex-1 bg-black/60 p-8 border-l-2 border-cyan-500/50 backdrop-blur-md relative transform hover:translate-x-2 transition-transform duration-300">
                    <h3 className="text-gray-500 font-[Orbitron] text-xs uppercase tracking-widest mb-6 border-b border-gray-800 pb-2">战斗模块</h3>
                    <div className="space-y-4 font-[Rajdhani]">
                        <div className="flex justify-between items-center text-gray-300">
                            <span className="uppercase text-sm">移动</span>
                            <div className="space-x-1"><kbd className="cyber-key">A</kbd><kbd className="cyber-key">D</kbd><kbd className="cyber-key">K</kbd></div>
                        </div>
                        <div className="flex justify-between items-center text-gray-300">
                            <span className="uppercase text-sm">普通连击</span>
                            <kbd className="cyber-key">J</kbd>
                        </div>
                        <div className="flex justify-between items-center text-cyan-200">
                            <span className="uppercase text-sm font-bold shadow-cyan-500/50">能量波 / 光束</span>
                            <kbd className="cyber-key border-cyan-500 text-cyan-300">U</kbd>
                        </div>
                        <div className="flex justify-between items-center text-cyan-200">
                            <span className="uppercase text-sm font-bold">幻影冲刺</span>
                            <kbd className="cyber-key border-cyan-500 text-cyan-300">I</kbd>
                        </div>
                        <div className="flex justify-between items-center text-purple-300">
                            <span className="uppercase text-sm font-bold drop-shadow-[0_0_5px_rgba(168,85,247,0.8)]">维度破裂</span>
                            <kbd className="cyber-key bg-purple-900/40 border-purple-500 text-purple-200">O</kbd>
                        </div>
                    </div>
                </div>

                {/* Right: Actions */}
                <div className="flex-1 flex flex-col justify-center items-stretch gap-6 pl-8 border-l border-gray-800">
                    <button
                        onClick={onStartPractice}
                        className="group relative px-8 py-6 bg-red-600 hover:bg-red-500 text-white font-['Orbitron'] font-bold text-2xl uppercase tracking-widest skew-x-[-12deg] transition-all hover:scale-105 shadow-[0_0_30px_rgba(220,38,38,0.4)] overflow-hidden"
                    >
                        <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-shine"></div>
                        <span className="block skew-x-[12deg]">练习模式</span>
                        <span className="absolute bottom-1 right-2 text-[10px] font-mono opacity-50 skew-x-[12deg]">执行游戏循环()</span>
                    </button>

                    <button
                        onClick={onStartMultiplayer}
                        className="group relative px-8 py-5 bg-purple-700 hover:bg-purple-600 text-white font-['Orbitron'] font-bold text-xl uppercase tracking-widest skew-x-[-12deg] transition-all hover:scale-105 shadow-[0_0_30px_rgba(147,51,234,0.4)] overflow-hidden"
                    >
                        <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-shine"></div>
                        <span className="block skew-x-[12deg]">联机对战</span>
                        <span className="absolute bottom-1 right-2 text-[10px] font-mono opacity-50 skew-x-[12deg]">Beta</span>
                    </button>

                    <div className="flex gap-4">
                        <button
                            onClick={onToggleBGM}
                            className={`flex-1 py-4 border font-[Orbitron] uppercase text-sm tracking-wider transition-all skew-x-[-12deg] group ${bgmEnabled ? 'border-green-500/50 text-green-400 bg-green-900/10' : 'border-gray-600 text-gray-400 bg-black/40'}`}
                        >
                            <span className="block skew-x-[12deg]">
                                音乐: {bgmEnabled ? '开' : '关'}
                            </span>
                        </button>
                    </div>

                    <div className="text-right mt-4">
                        <p className="text-[10px] text-gray-600 font-mono">版本 v2.1.0 // 按 'P' 暂停</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
