import { useRef, useEffect } from 'react';
import { GameStatus, BeamClashState } from '../types';
import { Particle } from '../game/classes/Particle';
import { spawnParticles } from '../game/utils';

interface KeyboardInputHandlerProps {
    status: GameStatus;
    clashRef: React.MutableRefObject<BeamClashState>;
    particlesRef: React.MutableRefObject<Particle[]>;
}

export function useKeyboardInput({ status, clashRef, particlesRef }: KeyboardInputHandlerProps) {
    const keys = useRef<{ [key: string]: boolean }>({});

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const key = e.key.toLowerCase();
            keys.current[key] = true;

            // BEAM STRUGGLE INPUT
            if (clashRef.current.active && status === GameStatus.PLAYING) {
                if (key === 'u') {
                    const increment = clashRef.current.p1BurstActive ? 4 : 2;
                    clashRef.current.p1Power = Math.min(100, clashRef.current.p1Power + increment);
                    clashRef.current.p2Power = Math.max(0, clashRef.current.p2Power - increment);
                    spawnParticles(particlesRef.current, clashRef.current.clashX, clashRef.current.clashY, '#22d3ee', 2, 'spark');
                }
                if (key === '4') {
                    const increment = clashRef.current.p2BurstActive ? 4 : 2;
                    clashRef.current.p2Power = Math.min(100, clashRef.current.p2Power + increment);
                    clashRef.current.p1Power = Math.max(0, clashRef.current.p1Power - increment);
                    spawnParticles(particlesRef.current, clashRef.current.clashX, clashRef.current.clashY, '#ef4444', 2, 'spark');
                }
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            keys.current[e.key.toLowerCase()] = false;
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [status]);

    return keys;
}
