import React, { useState, useCallback, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import HUD from './components/UI/HUD';
import MainMenu from './components/UI/MainMenu';
import StageSelection from './components/UI/StageSelection';
import MultiplayerLobby from './components/UI/MultiplayerLobby';
import PauseMenu from './components/UI/PauseMenu';
import GameOver from './components/UI/GameOver';
import InGameControls from './components/UI/InGameControls';
import { GameStatus, MatchResult, GameStage, GameMode } from './types';
import { generateMatchCommentary } from './services/geminiService';
import { multiplayerService } from './services/MultiplayerService';
import { startBGM, stopBGM } from './game/SoundManager';

export default function App() {
    const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
    const [stage, setStage] = useState<GameStage>(GameStage.DOJO);
    const [playerStats, setPlayerStats] = useState<{ health: number; energy: number }>({ health: 300, energy: 100 });
    const [enemyStats, setEnemyStats] = useState<{ health: number; energy: number }>({ health: 300, energy: 100 });
    const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
    const [commentary, setCommentary] = useState<string>('');
    const [loadingCommentary, setLoadingCommentary] = useState(false);
    const [aiEnabled, setAiEnabled] = useState(true); // Default to True
    const [bgmEnabled, setBgmEnabled] = useState(false);
    const [gameSessionId, setGameSessionId] = useState(0); // Used to force reset only on new game

    // Multiplayer State
    const [gameMode, setGameMode] = useState<GameMode>(GameMode.SINGLE);
    const [roomId, setRoomId] = useState<string>('');
    const [isHost, setIsHost] = useState(false);

    const startGame = () => {
        setMatchResult(null);
        setCommentary('');
        setPlayerStats({ health: 300, energy: 100 });
        setEnemyStats({ health: 300, energy: 100 });

        // Increment game ID to trigger a full reset in GameCanvas
        setGameSessionId(prev => prev + 1);
        setStatus(GameStatus.PLAYING);

        if (!bgmEnabled) {
            startBGM();
            setBgmEnabled(true);
        }
    };

    const startMultiplayerGame = (id: string, host: boolean) => {
        setMatchResult(null);
        setCommentary('');
        setPlayerStats({ health: 300, energy: 100 });
        setEnemyStats({ health: 300, energy: 100 });
        setGameSessionId(prev => prev + 1);
        setRoomId(id);
        setIsHost(host);
        setGameMode(GameMode.MULTIPLAYER);
        setStatus(GameStatus.PLAYING);

        if (!bgmEnabled) {
            startBGM();
            setBgmEnabled(true);
        }
    };



    const handleStageSelect = (selected: GameStage | 'RANDOM') => {
        if (selected === 'RANDOM') {
            const stages = [GameStage.DOJO, GameStage.CYBER_CITY];
            const randomStage = stages[Math.floor(Math.random() * stages.length)];
            setStage(randomStage);
        } else {
            setStage(selected);
        }
        startGame();
    };

    const handleTogglePause = useCallback(() => {
        setStatus(prevStatus => {
            if (prevStatus === GameStatus.PLAYING) return GameStatus.PAUSED;
            if (prevStatus === GameStatus.PAUSED) return GameStatus.PLAYING;
            return prevStatus;
        });
    }, []);

    // Global Key Listener for Pause
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === 'p') {
                handleTogglePause();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleTogglePause]);

    // Wrapped in useCallback to prevent unnecessary updates
    const handleGameOver = useCallback(async (result: MatchResult) => {
        setStatus(GameStatus.GAME_OVER);
        setMatchResult(result);
        setLoadingCommentary(true);

        // Call Gemini API
        const text = await generateMatchCommentary(result);
        setCommentary(text);
        setLoadingCommentary(false);
    }, []);

    const handleRematch = () => {
        if (gameMode === GameMode.MULTIPLAYER && roomId) {
            multiplayerService.requestRematch(roomId);
        } else {
            startGame();
        }
    };

    // Multiplayer Rematch Listener
    useEffect(() => {
        if (gameMode === GameMode.MULTIPLAYER) {
            multiplayerService.onRematch(() => {
                // Restart Game
                setGameSessionId(prev => prev + 1);
                setPlayerStats({ health: 300, energy: 100 });
                setEnemyStats({ health: 300, energy: 100 });
                setMatchResult(null);
                setStatus(GameStatus.PLAYING);
            });
        }
    }, [gameMode]);

    const toggleStage = () => {
        setStage(prev => prev === GameStage.DOJO ? GameStage.CYBER_CITY : GameStage.DOJO);
    };

    const toggleBGM = () => {
        if (bgmEnabled) {
            stopBGM();
            setBgmEnabled(false);
        } else {
            startBGM();
            setBgmEnabled(true);
        }
    }

    const isMenuOrPaused = status === GameStatus.MENU || status === GameStatus.PAUSED || status === GameStatus.STAGE_SELECTION || status === GameStatus.MULTIPLAYER_LOBBY;

    return (
        <div className="min-h-screen w-full font-sans flex flex-col items-center justify-center bg-black overflow-hidden relative">

            {/* GLOBAL BACKGROUND: The Game Canvas is always rendered but blurred in Menu/Pause/Selection */}
            <div className={`absolute inset-0 w-full h-full transition-all duration-1000 ${isMenuOrPaused ? 'opacity-40 blur-sm scale-110' : 'opacity-100 scale-100'}`}>
                <div className="w-full h-full relative">
                    <GameCanvas
                        status={status}
                        stage={stage}
                        onGameOver={handleGameOver}
                        setPlayerStats={setPlayerStats}
                        setEnemyStats={setEnemyStats}
                        aiEnabled={aiEnabled}
                        gameId={gameSessionId}
                        isMultiplayer={gameMode === GameMode.MULTIPLAYER}
                        isHost={isHost}
                        roomId={roomId}
                    />
                    {/* CRT & Scanline Overlay Global */}
                    <div className="absolute inset-0 z-10 scanlines opacity-30 pointer-events-none mix-blend-overlay"></div>
                    <div className="absolute inset-0 z-10 bg-[radial-gradient(circle,_transparent_60%,_rgba(0,0,0,0.8)_100%)] pointer-events-none"></div>
                </div>
            </div>

            {/* --- HUD LAYER (Visible when PLAYING, PAUSED, GAME OVER) --- */}
            {status !== GameStatus.MENU && status !== GameStatus.STAGE_SELECTION && status !== GameStatus.MULTIPLAYER_LOBBY && (
                <HUD playerStats={playerStats} enemyStats={enemyStats} gameMode={gameMode} isHost={isHost} />
            )}

            {/* --- HOME PAGE OVERLAY --- */}
            {status === GameStatus.MENU && (
                <MainMenu
                    onStartPractice={() => setStatus(GameStatus.STAGE_SELECTION)}
                    onStartMultiplayer={() => setStatus(GameStatus.MULTIPLAYER_LOBBY)}
                    bgmEnabled={bgmEnabled}
                    onToggleBGM={toggleBGM}
                />
            )}

            {/* --- MULTIPLAYER LOBBY --- */}
            {status === GameStatus.MULTIPLAYER_LOBBY && (
                <MultiplayerLobby
                    onGameStart={(id, host) => {
                        startMultiplayerGame(id, host);
                    }}
                    onBack={() => {
                        multiplayerService.disconnect();
                        setStatus(GameStatus.MENU);
                        setRoomId('');
                        setIsHost(false);
                    }}
                />
            )}

            {/* --- STAGE SELECTION OVERLAY --- */}
            {status === GameStatus.STAGE_SELECTION && (
                <StageSelection
                    onStageSelect={handleStageSelect}
                    onBack={() => setStatus(GameStatus.MENU)}
                />
            )}

            {/* --- PAUSE MENU OVERLAY --- */}
            {status === GameStatus.PAUSED && (
                <PauseMenu
                    bgmEnabled={bgmEnabled}
                    aiEnabled={aiEnabled}
                    onToggleBGM={toggleBGM}
                    onToggleAI={() => setAiEnabled(!aiEnabled)}
                    onResume={handleTogglePause}
                    onBackToMenu={() => setStatus(GameStatus.MENU)}
                />
            )}

            {/* --- GAME OVER OVERLAY --- */}
            {status === GameStatus.GAME_OVER && matchResult && (
                <GameOver
                    matchResult={matchResult}
                    commentary={commentary}
                    loadingCommentary={loadingCommentary}
                    gameMode={gameMode}
                    onRematch={handleRematch}
                    onBackToMenu={() => setStatus(GameStatus.MENU)}
                />
            )}

            {/* --- IN-GAME CONTROL BAR (Only Playing) --- */}
            {status === GameStatus.PLAYING && (
                <InGameControls
                    stage={stage}
                    aiEnabled={aiEnabled}
                    onToggleStage={toggleStage}
                    onToggleAI={() => setAiEnabled(!aiEnabled)}
                />
            )}

            <style>{`
        .cyber-key {
            background: linear-gradient(180deg, #2a2a2a 0%, #1a1a1a 100%);
            border: 1px solid #444;
            border-bottom: 3px solid #111;
            padding: 4px 10px;
            border-radius: 2px;
            color: #eee;
            font-family: 'Orbitron', sans-serif;
            font-weight: 700;
            font-size: 0.85em;
            box-shadow: 0 2px 5px rgba(0,0,0,0.5);
            display: inline-block;
            min-width: 32px;
            text-align: center;
        }
        @keyframes shine {
            100% { left: 125%; }
        }
        .clip-corner {
            clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
        }
        .glow-text {
            text-shadow: 0 0 5px rgba(34,211,238,0.8);
        }
        .glitch-header {
            animation: glitch-anim 3s infinite linear alternate-reverse;
        }
        .glitch-header-2 {
            animation: glitch-anim-2 4s infinite linear alternate-reverse;
        }
        @keyframes glitch-anim {
            0% { transform: translate(0) }
            20% { transform: translate(-2px, 2px) }
            40% { transform: translate(-2px, -2px) }
            60% { transform: translate(2px, 2px) }
            80% { transform: translate(2px, -2px) }
            100% { transform: translate(0) }
        }
        @keyframes glitch-anim-2 {
            0% { transform: translate(0) }
            25% { transform: translate(2px, 0) }
            50% { transform: translate(-2px, 0) }
            75% { transform: translate(0, 2px) }
            100% { transform: translate(0, -2px) }
        }
      `}</style>
        </div>
    );
}