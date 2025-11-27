import React, { useEffect, useState } from 'react';
import { multiplayerService } from '../../services/MultiplayerService';

interface Room {
    id: string;
    hostId: string;
    playerCount: number;
    status: 'waiting' | 'full';
    createdAt: number;
}

interface MultiplayerLobbyProps {
    onGameStart: (roomId: string, isHost: boolean) => void;
    onBack: () => void;
}

export default function MultiplayerLobby({ onGameStart, onBack }: MultiplayerLobbyProps) {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [joinRoomId, setJoinRoomId] = useState('');
    const [inRoom, setInRoom] = useState(false);
    const [currentRoomId, setCurrentRoomId] = useState('');
    const [isHost, setIsHost] = useState(false);
    const [playerJoined, setPlayerJoined] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');

    useEffect(() => {
        // Connect to multiplayer service
        multiplayerService.connect();

        // Listen for room list updates
        multiplayerService.onRoomListUpdate((updatedRooms) => {
            setRooms(updatedRooms);
        });

        // Listen for player joined (for host)
        multiplayerService.onPlayerJoined((playerId) => {
            setPlayerJoined(true);
            setStatusMessage('玩家已加入！准备开始游戏...');
        });

        // Listen for game start
        multiplayerService.onGameStart((data) => {
            onGameStart(data.roomId, multiplayerService.isHost);
        });

        // Request initial room list
        multiplayerService.requestRoomList();

        return () => {
            multiplayerService.offRoomListUpdate();
        };
    }, [onGameStart]);

    const handleCreateRoom = () => {
        setStatusMessage('正在创建房间...');
        multiplayerService.createRoom((roomId) => {
            setCurrentRoomId(roomId);
            setIsHost(true);
            setInRoom(true);
            setPlayerJoined(false);
            setStatusMessage('等待玩家加入...');
        });
    };

    const handleJoinRoom = (roomId: string) => {
        setStatusMessage('正在加入房间...');
        multiplayerService.joinRoom(roomId, (success, error) => {
            if (success) {
                setCurrentRoomId(roomId);
                setIsHost(false);
                setInRoom(true);
                setStatusMessage('已加入房间，等待房主开始游戏...');
                setShowJoinModal(false);
                setJoinRoomId('');
            } else {
                setStatusMessage(error || '加入房间失败');
                setTimeout(() => setStatusMessage(''), 3000);
            }
        });
    };

    const handleStartGame = () => {
        if (isHost && playerJoined) {
            multiplayerService.startGame(currentRoomId);
        }
    };

    const handleLeaveRoom = () => {
        multiplayerService.disconnect();
        setInRoom(false);
        setCurrentRoomId('');
        setIsHost(false);
        setPlayerJoined(false);
        setStatusMessage('');
        multiplayerService.connect();
        multiplayerService.requestRoomList();
    };

    const getTimeAgo = (timestamp: number) => {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 60) return `${seconds}秒前`;
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}分钟前`;
        const hours = Math.floor(minutes / 60);
        return `${hours}小时前`;
    };

    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in overflow-hidden">
            {/* Animated Grid Background */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.03)_1px,transparent_1px)] bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_60%,transparent_100%)] opacity-40 pointer-events-none"></div>

            {/* Glowing Orbs */}
            <div className="absolute top-20 left-20 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }}></div>

            {/* Header */}
            <div className="relative z-10 mb-8 text-center">
                <div className="absolute -inset-10 bg-cyan-500/20 blur-[100px] rounded-full opacity-50 animate-pulse"></div>
                <h2 className="text-6xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-b from-cyan-400 via-blue-500 to-purple-600 tracking-widest drop-shadow-[0_0_25px_rgba(34,211,238,0.6)] relative glitch-header">
                    联机大厅
                </h2>
                <div className="mt-4 flex items-center justify-center gap-3">
                    <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-cyan-400 to-transparent"></div>
                    <p className="text-cyan-400 font-[Orbitron] tracking-[0.3em] text-xs uppercase animate-pulse">MULTIPLAYER ARENA</p>
                    <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-cyan-400 to-transparent"></div>
                </div>
            </div>

            <div className="relative z-10 w-full max-w-5xl">
                {!inRoom ? (
                    // Lobby View
                    <>
                        {/* Action Buttons */}
                        <div className="flex gap-6 justify-center mb-12">
                            <button
                                onClick={handleCreateRoom}
                                className="group relative px-12 py-6 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-[Orbitron] font-bold text-xl uppercase tracking-widest transition-all shadow-[0_0_30px_rgba(8,145,178,0.5)] hover:shadow-[0_0_50px_rgba(8,145,178,0.7)] hover:scale-105 overflow-hidden"
                            >
                                <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-shine"></div>
                                <span className="relative">⚔️ 创建房间</span>
                            </button>

                            <button
                                onClick={() => setShowJoinModal(true)}
                                className="group relative px-12 py-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-[Orbitron] font-bold text-xl uppercase tracking-widest transition-all shadow-[0_0_30px_rgba(147,51,234,0.5)] hover:shadow-[0_0_50px_rgba(147,51,234,0.7)] hover:scale-105 overflow-hidden"
                            >
                                <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-shine"></div>
                                <span className="relative">🎯 加入房间</span>
                            </button>
                        </div>

                        {/* Room List */}
                        <div className="relative bg-black/60 border-2 border-cyan-500/30 rounded-lg p-8 backdrop-blur-xl shadow-[0_0_50px_rgba(8,145,178,0.2)]">
                            {/* Corner Decorations */}
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400"></div>
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400"></div>
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400"></div>
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400"></div>

                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h3 className="text-2xl font-[Orbitron] text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 font-bold tracking-wider">可用战场</h3>
                                    <p className="text-xs text-gray-500 font-mono mt-1">AVAILABLE BATTLEGROUNDS</p>
                                </div>
                                <button
                                    onClick={() => multiplayerService.requestRoomList()}
                                    className="group relative px-6 py-2 bg-gray-900/80 border border-cyan-500/30 hover:border-cyan-400 text-cyan-400 font-[Orbitron] text-sm uppercase tracking-wider transition-all overflow-hidden"
                                >
                                    <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent group-hover:animate-shine"></div>
                                    <span className="relative flex items-center gap-2">
                                        <span className="animate-spin">⟳</span>
                                        刷新
                                    </span>
                                </button>
                            </div>

                            {rooms.length === 0 ? (
                                <div className="text-center py-20 relative">
                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent"></div>
                                    <div className="relative">
                                        <div className="text-6xl mb-4 opacity-20">⚔️</div>
                                        <p className="text-xl text-gray-400 font-[Orbitron] mb-2">暂无可用战场</p>
                                        <p className="text-sm text-gray-600">创建一个房间，开启史诗对决！</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                                    {rooms.map((room, index) => (
                                        <div
                                            key={room.id}
                                            className={`group relative p-5 rounded border-2 transition-all duration-300 ${room.status === 'waiting'
                                                    ? 'bg-gradient-to-r from-gray-900/80 to-gray-800/80 border-cyan-500/40 hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)] hover:-translate-y-1'
                                                    : 'bg-gray-900/40 border-gray-700/50 opacity-60'
                                                }`}
                                            style={{ animationDelay: `${index * 0.1}s` }}
                                        >
                                            {/* Scan Line Effect */}
                                            {room.status === 'waiting' && (
                                                <div className="absolute inset-0 overflow-hidden rounded pointer-events-none">
                                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/10 to-transparent h-full animate-scan"></div>
                                                </div>
                                            )}

                                            <div className="flex justify-between items-center relative z-10">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-4 mb-3">
                                                        <div className="relative">
                                                            <span className="text-3xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-widest drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">
                                                                {room.id}
                                                            </span>
                                                            <div className="absolute -bottom-1 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-400/50 to-transparent"></div>
                                                        </div>
                                                        <div className={`relative px-3 py-1 text-xs font-[Orbitron] uppercase tracking-wider overflow-hidden ${room.status === 'waiting'
                                                                ? 'text-green-400'
                                                                : 'text-red-400'
                                                            }`}>
                                                            <div className={`absolute inset-0 ${room.status === 'waiting'
                                                                    ? 'bg-green-500/20 border border-green-500/50'
                                                                    : 'bg-red-500/20 border border-red-500/50'
                                                                }`}></div>
                                                            <span className="relative flex items-center gap-1">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${room.status === 'waiting' ? 'bg-green-400 animate-pulse' : 'bg-red-400'
                                                                    }`}></span>
                                                                {room.status === 'waiting' ? 'READY' : 'FULL'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-6 text-sm">
                                                        <div className="flex items-center gap-2 text-gray-400 font-mono">
                                                            <span className="text-cyan-400">▶</span>
                                                            <span>{room.playerCount}/2 FIGHTERS</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-gray-500 font-mono text-xs">
                                                            <span className="text-purple-400">⏱</span>
                                                            <span>{getTimeAgo(room.createdAt)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                {room.status === 'waiting' && (
                                                    <button
                                                        onClick={() => handleJoinRoom(room.id)}
                                                        className="group/btn relative px-8 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-[Orbitron] font-bold uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(8,145,178,0.4)] hover:shadow-[0_0_30px_rgba(8,145,178,0.6)] hover:scale-105 overflow-hidden"
                                                    >
                                                        <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover/btn:animate-shine"></div>
                                                        <span className="relative">⚡ 快速加入</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    // In Room View
                    <div className="relative bg-black/60 border-2 border-cyan-500/30 rounded-lg p-12 backdrop-blur-xl shadow-[0_0_50px_rgba(8,145,178,0.2)]">
                        {/* Corner Decorations */}
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400"></div>

                        <div className="text-center">
                            <div className="mb-8">
                                <h3 className="text-3xl font-[Orbitron] text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 font-bold tracking-wider mb-2">
                                    {isHost ? '房间已创建' : '已加入房间'}
                                </h3>
                                <p className="text-xs text-gray-500 font-mono tracking-widest">
                                    {isHost ? 'ROOM CREATED' : 'JOINED ROOM'}
                                </p>
                            </div>

                            {/* Room Code */}
                            <div className="relative mb-12">
                                <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent blur-xl"></div>
                                <div className="relative bg-black/80 border-2 border-cyan-500/50 rounded-lg p-8">
                                    <p className="text-gray-400 text-sm mb-4 font-[Orbitron] tracking-wider">房间代码 / ROOM CODE</p>
                                    <div className="relative inline-block">
                                        <p className="text-6xl font-['Black_Ops_One'] text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 tracking-[0.3em] select-all drop-shadow-[0_0_20px_rgba(34,211,238,0.8)]">
                                            {currentRoomId}
                                        </p>
                                        <div className="absolute -bottom-2 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"></div>
                                    </div>
                                </div>
                            </div>

                            {/* Player Status */}
                            <div className="mb-8 space-y-4">
                                <div className="flex items-center justify-center gap-4 p-4 bg-gray-900/50 border border-cyan-500/30 rounded">
                                    <span className="text-cyan-400 font-[Orbitron]">👤 房主</span>
                                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                                </div>
                                <div className={`flex items-center justify-center gap-4 p-4 bg-gray-900/50 border rounded transition-all ${playerJoined || !isHost
                                        ? 'border-cyan-500/30'
                                        : 'border-gray-700/30'
                                    }`}>
                                    <span className={`font-[Orbitron] ${playerJoined || !isHost ? 'text-cyan-400' : 'text-gray-600'}`}>
                                        👤 玩家
                                    </span>
                                    {playerJoined || !isHost ? (
                                        <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                                    ) : (
                                        <div className="w-3 h-3 bg-gray-600 rounded-full"></div>
                                    )}
                                </div>
                            </div>

                            {/* Status Message */}
                            {statusMessage && (
                                <div className="mb-6">
                                    <p className="text-cyan-400 font-[Orbitron] text-sm animate-pulse">{statusMessage}</p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-4 justify-center">
                                {isHost && playerJoined && (
                                    <button
                                        onClick={handleStartGame}
                                        className="group relative px-12 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-[Orbitron] font-bold text-lg uppercase tracking-widest transition-all shadow-[0_0_30px_rgba(34,197,94,0.5)] hover:shadow-[0_0_50px_rgba(34,197,94,0.7)] hover:scale-105 overflow-hidden"
                                    >
                                        <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-shine"></div>
                                        <span className="relative">🎮 开始游戏</span>
                                    </button>
                                )}
                                <button
                                    onClick={handleLeaveRoom}
                                    className="group relative px-8 py-3 border-2 border-red-500/50 hover:border-red-500 text-red-400 hover:text-red-300 font-[Orbitron] uppercase tracking-wider transition-all overflow-hidden"
                                >
                                    <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-red-500/20 to-transparent group-hover:animate-shine"></div>
                                    <span className="relative">离开房间</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Status Message */}
            {statusMessage && !inRoom && (
                <div className="relative z-10 mt-8">
                    <div className="bg-black/60 border border-cyan-500/30 rounded px-6 py-3 backdrop-blur-xl">
                        <p className="text-cyan-400 font-mono text-sm">{statusMessage}</p>
                    </div>
                </div>
            )}

            {/* Back Button */}
            {!inRoom && (
                <button
                    onClick={onBack}
                    className="relative z-10 mt-12 group px-8 py-3 border-2 border-gray-700 hover:border-red-500 text-gray-500 hover:text-red-400 transition-all font-[Orbitron] tracking-widest text-sm uppercase overflow-hidden"
                >
                    <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-red-500/20 to-transparent group-hover:animate-shine"></div>
                    <span className="relative">← 返回主菜单</span>
                </button>
            )}

            {/* Join Room Modal */}
            {showJoinModal && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="relative bg-black/90 border-2 border-purple-500/50 rounded-lg p-12 max-w-md w-full shadow-[0_0_50px_rgba(147,51,234,0.5)]">
                        {/* Corner Decorations */}
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-purple-400"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-purple-400"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-purple-400"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-purple-400"></div>

                        <h3 className="text-2xl font-[Orbitron] text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 font-bold tracking-wider mb-8 text-center">
                            输入房间代码
                        </h3>

                        <div className="relative inline-block w-full mb-8">
                            <input
                                type="text"
                                placeholder="------"
                                value={joinRoomId}
                                onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                                className="w-full px-8 py-4 bg-black/80 border-2 border-purple-500/50 focus:border-purple-400 text-white font-['Black_Ops_One'] text-center tracking-[0.5em] text-3xl outline-none transition-all shadow-[0_0_20px_rgba(147,51,234,0.3)] focus:shadow-[0_0_30px_rgba(147,51,234,0.5)] placeholder-gray-700"
                                maxLength={6}
                                autoFocus
                            />
                            <div className="absolute -bottom-2 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-purple-400 to-transparent"></div>
                        </div>

                        <div className="flex gap-4">
                            <button
                                onClick={() => handleJoinRoom(joinRoomId)}
                                disabled={joinRoomId.length !== 6}
                                className="flex-1 group relative px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:from-gray-700 disabled:to-gray-700 text-white font-[Orbitron] font-bold uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(147,51,234,0.5)] hover:shadow-[0_0_30px_rgba(147,51,234,0.7)] disabled:shadow-none overflow-hidden disabled:cursor-not-allowed"
                            >
                                <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-shine"></div>
                                <span className="relative">加入</span>
                            </button>
                            <button
                                onClick={() => {
                                    setShowJoinModal(false);
                                    setJoinRoomId('');
                                }}
                                className="group relative px-8 py-3 border-2 border-gray-700 hover:border-gray-500 text-gray-400 hover:text-gray-300 font-[Orbitron] uppercase tracking-wider transition-all overflow-hidden"
                            >
                                <span className="relative">取消</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes scan {
                    0% { transform: translateY(-100%); }
                    100% { transform: translateY(100%); }
                }
                .animate-scan {
                    animation: scan 3s linear infinite;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgba(0, 0, 0, 0.3);
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: linear-gradient(180deg, #22d3ee 0%, #3b82f6 100%);
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: linear-gradient(180deg, #06b6d4 0%, #2563eb 100%);
                }
            `}</style>
        </div>
    );
}
