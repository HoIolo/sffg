import React, { useEffect } from 'react';
import { GameStatus } from '../types';
import { stopSound } from '../game/SoundManager';
import { Fighter } from '../game/classes/Fighter';
import { Projectile } from '../game/classes/Projectile';
import { Particle } from '../game/classes/Particle';
import { generateCity } from '../game/utils';
import { SCENE_WIDTH, GROUND_Y } from '../game/constants';

interface GameResetProps {
    status: GameStatus;
    gameId: number;
    playerRef: React.MutableRefObject<Fighter>;
    enemyRef: React.MutableRefObject<Fighter>;
    projectilesRef: React.MutableRefObject<Projectile[]>;
    particlesRef: React.MutableRefObject<Particle[]>;
    cameraRef: React.MutableRefObject<{ x: number; y: number; shake: number; zoom: number; glitch: number }>;
    cinematicRef: React.MutableRefObject<any>;
    clashRef: React.MutableRefObject<any>;
    inputBuffer: React.MutableRefObject<any>;
    p2InputBuffer: React.MutableRefObject<any>;
    cityBuildingsRef: React.MutableRefObject<any[]>;
    frameCount: React.MutableRefObject<number>;
    setPlayerStats: any;
    setEnemyStats: any;
}

export function useGameReset({
    status,
    gameId,
    playerRef,
    enemyRef,
    projectilesRef,
    particlesRef,
    cameraRef,
    cinematicRef,
    clashRef,
    inputBuffer,
    p2InputBuffer,
    cityBuildingsRef,
    frameCount,
    setPlayerStats,
    setEnemyStats
}: GameResetProps) {
    const resetGame = () => {
        playerRef.current = new Fighter(200, GROUND_Y, '#22d3ee', true);
        enemyRef.current = new Fighter(SCENE_WIDTH - 600, GROUND_Y, '#ef4444', false);
        projectilesRef.current = [];
        particlesRef.current = [];
        cameraRef.current = { x: 0, y: 0, shake: 0, zoom: 1, glitch: 0 };
        cinematicRef.current = { active: false, phase: 'none', timer: 0, text: '维度破裂', cracks: [], owner: 'player' };
        clashRef.current = { active: false, p1Power: 50, p2Power: 50, clashX: 0, clashY: 0, timer: 0, p1ProjIndex: -1, p2ProjIndex: -1, p1BurstActive: false, p2BurstActive: false };
        inputBuffer.current = { type: 'none', timer: 0 };
        p2InputBuffer.current = { type: 'none', timer: 0 };
        stopSound('beam_clash');
        setPlayerStats({ health: 300, energy: 100 });
        setEnemyStats({ health: 300, energy: 100 });
        frameCount.current = 0;
        cityBuildingsRef.current = generateCity();
    };

    // Only reset when a NEW game starts (gameId changes), not just when resuming (status changes)
    useEffect(() => {
        if (status === GameStatus.PLAYING) {
            resetGame();
        }
    }, [gameId]);

    // Stop sounds if leaving playing state (to Menu or Pause)
    useEffect(() => {
        return () => stopSound('beam_clash');
    }, [status]);
}
