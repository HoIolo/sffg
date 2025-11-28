import { useRef, useEffect, MutableRefObject } from 'react';
import { FighterState, GameStatus, BeamClashState } from '../types';
import { Fighter } from '../game/classes/Fighter';
import { Projectile } from '../game/classes/Projectile';
import { Particle } from '../game/classes/Particle';
import { multiplayerService } from '../services/MultiplayerService';

interface MultiplayerInputHandlerProps {
    isMultiplayer: boolean;
    isHost: boolean;
    status: GameStatus;
    p2Keys: MutableRefObject<{ [key: string]: boolean }>;
    playerRef: MutableRefObject<Fighter>;
    enemyRef: MutableRefObject<Fighter>;
    cameraRef: MutableRefObject<{ x: number; y: number; shake: number; zoom: number; glitch: number }>;
    clashRef: MutableRefObject<BeamClashState>;
    cinematicRef: MutableRefObject<any>;
    projectilesRef: MutableRefObject<Projectile[]>;
    setPlayerStats: any;
    setEnemyStats: any;
}

export function useMultiplayerInput({
    isMultiplayer,
    isHost,
    status,
    p2Keys,
    playerRef,
    enemyRef,
    cameraRef,
    clashRef,
    cinematicRef,
    projectilesRef,
    setPlayerStats,
    setEnemyStats
}: MultiplayerInputHandlerProps) {
    useEffect(() => {
        if (!isMultiplayer) return;

        const handleRemoteInput = (input: any) => {
            if (isHost) {
                // Host receives P2 input (which are sent as P1 keys: a,d,k,j...)
                // We must MAP them to P2 internal keys (arrowleft, arrowright, 2, 1...)

                const keyMap: { [key: string]: string } = {
                    'a': 'arrowleft',
                    'd': 'arrowright',
                    'k': '2', // Jump
                    'j': '1', // Attack
                    'h': '0', // Block
                    'l': '3', // Dodge
                    'u': '4', // Skill 1
                    'i': '5', // Skill 2
                    'o': '6'  // Ultimate
                };

                const internalKey = keyMap[input.key];
                if (internalKey) {
                    if (!p2Keys.current) p2Keys.current = {};
                    p2Keys.current[internalKey] = input.isDown;
                }
            }
        };

        // Client sends input (Always sends local P1 keys)
        const handleLocalInput = (e: KeyboardEvent) => {
            if (!isHost && status === GameStatus.PLAYING) {
                const key = e.key.toLowerCase();
                // Only send relevant keys to reduce traffic
                const validKeys = ['a', 'd', 'k', 'j', 'h', 'l', 'u', 'i', 'o'];
                if (validKeys.includes(key)) {
                    const isDown = e.type === 'keydown';
                    multiplayerService.sendInput({ key, isDown });
                }
            }
        };

        if (isHost) {
            multiplayerService.socket?.on('remote_input', (data: { key: string, isDown: boolean }) => {
                handleRemoteInput(data);
            });
        } else {
            window.addEventListener('keydown', handleLocalInput);
            window.addEventListener('keyup', handleLocalInput);

            multiplayerService.socket?.on('game_state', (state: any) => {
                // Apply state
                if (playerRef.current) {
                    if (!state || !state.p1 || !state.p2) {
                        return;
                    }

                    // Client is P2 in the host's game
                    // So client receives:
                    // - state.p2 -> their own player (should be playerRef)
                    // - state.p1 -> the opponent (should be enemyRef)

                    const myState = state.p2;      // Client's fighter (P2 in host's game)
                    const opponentState = state.p1; // Host's fighter (P1 in host's game)

                    // Update player (client's own fighter) - Client is P2, should be red
                    playerRef.current.position.x = myState.x;
                    playerRef.current.position.y = myState.y;
                    playerRef.current.state = myState.state as FighterState;
                    playerRef.current.frames = myState.frame;
                    playerRef.current.scaleX = myState.scaleX;
                    playerRef.current.health = myState.health;
                    playerRef.current.energy = myState.energy;
                    playerRef.current.direction = myState.direction || 1;
                    playerRef.current.chargeFrames = myState.chargeFrames;
                    playerRef.current.color = '#ef4444'; // Client (P2) should be red

                    // Update enemy (host's fighter) - Host is P1, should be blue
                    enemyRef.current.position.x = opponentState.x;
                    enemyRef.current.position.y = opponentState.y;
                    enemyRef.current.state = opponentState.state as FighterState;
                    enemyRef.current.frames = opponentState.frame;
                    enemyRef.current.scaleX = opponentState.scaleX;
                    enemyRef.current.health = opponentState.health;
                    enemyRef.current.energy = opponentState.energy;
                    enemyRef.current.direction = opponentState.direction || -1;
                    enemyRef.current.chargeFrames = opponentState.chargeFrames;
                    enemyRef.current.color = '#22d3ee'; // Host (P1) should be blue

                    // Sync Camera
                    cameraRef.current = { ...cameraRef.current, ...state.camera };

                    // Sync Clash
                    clashRef.current = state.clash;

                    // Sync Cinematic
                    cinematicRef.current = state.cinematic;

                    // Sync Stats UI - client's stats go to playerStats, opponent's to enemyStats
                    setPlayerStats({ health: myState.health, energy: myState.energy });
                    setEnemyStats({ health: opponentState.health, energy: opponentState.energy });

                    // Sync Projectiles
                    projectilesRef.current = state.projectiles.map((p: any) => {
                        const proj = new Projectile(p.x, p.y, p.velocity, p.color, p.owner, p.projType, p.direction);
                        proj.life = p.life;
                        proj.maxLife = p.maxLife;
                        proj.width = p.width;
                        proj.overrideWidth = p.overrideWidth;
                        proj.burstActive = p.burstActive;
                        proj.burstTimer = p.burstTimer;
                        proj.active = p.active;
                        return proj;
                    });

                    // 处理游戏结束状态
                    if (state.gameOver) {
                        // 触发游戏结束逻辑
                        const gameOverEvent = new CustomEvent('gameOverFromHost', {
                            detail: state.gameOver
                        });
                        window.dispatchEvent(gameOverEvent);
                    }
                }
            });
        }

        return () => {
            if (isHost) {
                multiplayerService.socket?.off('remote_input');
            } else {
                window.removeEventListener('keydown', handleLocalInput);
                window.removeEventListener('keyup', handleLocalInput);
                multiplayerService.socket?.off('game_state');
            }
        };
    }, [isMultiplayer, isHost, status]);
}
