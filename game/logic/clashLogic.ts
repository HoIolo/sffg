
import { UpdateContext } from './types';
import { spawnParticles } from '../utils';
import { playSound, stopSound } from '../SoundManager';
import { FighterState } from '../../types';
import { CANVAS_WIDTH, SCENE_WIDTH } from '../constants';
import { Projectile } from '../classes/Projectile';

export const handleClash = (ctx: UpdateContext): boolean => {
    const { player, enemy, projectiles, particles, camera, clash, keys, aiEnabled, setPlayerStats, setEnemyStats } = ctx;

    // --- ROBUST BEAM DISCOVERY ---
    // Find active mega/super beams for both players every frame
    let p1Beam: Projectile | null = null;
    let p2Beam: Projectile | null = null;

    projectiles.forEach((p) => {
        if (p.active && (p.projType === 'beam_mega' || p.projType === 'beam_super')) {
            if (p.owner === 'player') p1Beam = p;
            else p2Beam = p;
        }
    });

    // --- CLASH DETECTION LOGIC ---
    if (!clash.active) {
        if (p1Beam && p2Beam && p1Beam !== p2Beam) { // Ensure distinct beams
            // Vertical Alignment Check
            if (Math.abs(p1Beam.y - p2Beam.y) < 50) {
                
                // Direction Agnostic Collision Logic
                // Determine who is on the left
                const isP1Left = p1Beam.x < p2Beam.x;
                
                let collision = false;

                if (isP1Left) {
                    // P1 is Left (should face Right 1), P2 is Right (should face Left -1)
                    if (p1Beam.direction === 1 && p2Beam.direction === -1) {
                         // P1 extends right, P2 extends left
                         const p1Tip = p1Beam.x + p1Beam.width;
                         const p2Tip = p2Beam.x - p2Beam.width; // Width extends leftwards for direction -1
                         // Check for overlap (Collision happens if tips meet or pass each other)
                         if (p1Tip >= p2Tip) collision = true;
                    }
                } else {
                    // P1 is Right (should face Left -1), P2 is Left (should face Right 1)
                    if (p1Beam.direction === -1 && p2Beam.direction === 1) {
                         // P1 extends left, P2 extends right
                         const p1Tip = p1Beam.x - p1Beam.width;
                         const p2Tip = p2Beam.x + p2Beam.width;
                         // Check for overlap
                         if (p2Tip >= p1Tip) collision = true;
                    }
                }

                if (collision) {
                    clash.active = true;
                    clash.p1Power = 50;
                    clash.p2Power = 50;
                    clash.timer = 0;
                    clash.clashY = (p1Beam.y + p2Beam.y) / 2;
                    clash.p1BurstActive = false;
                    clash.p2BurstActive = false;
                    
                    player.state = FighterState.SKILL_1;
                    enemy.state = FighterState.SKILL_1;
                    
                    playSound('beam_clash', 1.0);
                    
                    p1Beam.life = 10000;
                    p2Beam.life = 10000;
                }
            }
        }
    }

    // --- ACTIVE CLASH UPDATE ---
    if (clash.active) {
        clash.timer++;

        // Ensure fighters stay in firing state
        player.state = FighterState.SKILL_1;
        enemy.state = FighterState.SKILL_1;

        if (!p1Beam || !p2Beam || !p1Beam.active || !p2Beam.active) {
            clash.active = false;
            clash.p1BurstActive = false;
            clash.p2BurstActive = false;
            player.forceAura = false; 
            enemy.forceAura = false;
            stopSound('beam_clash');
            if (p1Beam) { p1Beam.overrideWidth = null; p1Beam.burstActive = false; }
            if (p2Beam) { p2Beam.overrideWidth = null; p2Beam.burstActive = false; }
            return false;
        } 

        // P1 BURST TRIGGER (Must have at least 1 bar / 20 energy)
        if (keys['o'] && !clash.p1BurstActive && player.energy >= 20) {
            clash.p1BurstActive = true;
            p1Beam.burstActive = true;
            p1Beam.burstTimer = 0;
            player.forceAura = true;
            
            playSound('super_kame_fire', 1.0);
            spawnParticles(particles, player.position.x + player.width/2, player.position.y + 40, '#22d3ee', 30, 'gather');
            spawnParticles(particles, player.position.x + player.width/2, player.position.y + 40, '#fff', 10, 'shockwave');
            camera.shake = 15;
        }

        // P2 BURST TRIGGER (Must have at least 1 bar / 20 energy)
        // AI or Manual Key '6'
        const triggerP2Burst = keys['6'] || (aiEnabled && !clash.p2BurstActive && enemy.energy >= 40 && Math.random() < 0.05);
        if (triggerP2Burst && !clash.p2BurstActive && enemy.energy >= 20) {
            clash.p2BurstActive = true;
            p2Beam.burstActive = true;
            p2Beam.burstTimer = 0;
            enemy.forceAura = true;
            
            playSound('super_kame_fire', 1.0);
            spawnParticles(particles, enemy.position.x + enemy.width/2, enemy.position.y + 40, '#ef4444', 30, 'gather');
            spawnParticles(particles, enemy.position.x + enemy.width/2, enemy.position.y + 40, '#fff', 10, 'shockwave');
            camera.shake = 15;
        }

        // CONTINUOUS ENERGY DRAIN DURING BURST (P1)
        if (clash.p1BurstActive) {
            const drainRate = 0.5;
            player.energy = Math.max(0, player.energy - drainRate);
            setPlayerStats({ health: player.health, energy: player.energy });

            // Automatically increase P1 power based on energy consumed
            // 1 Energy Point = +1 Push Power
            clash.p1Power = Math.min(100, clash.p1Power + drainRate);
            clash.p2Power = Math.max(0, clash.p2Power - drainRate);

            if (player.energy <= 0) {
                clash.p1BurstActive = false;
                p1Beam.burstActive = false;
                player.forceAura = false;
            }
        }

        // CONTINUOUS ENERGY DRAIN DURING BURST (P2)
        if (clash.p2BurstActive) {
            const drainRate = 0.5;
            enemy.energy = Math.max(0, enemy.energy - drainRate);
            setEnemyStats({ health: enemy.health, energy: enemy.energy });

            // Automatically increase P2 power based on energy consumed
            // 1 Energy Point = +1 Push Power
            clash.p2Power = Math.min(100, clash.p2Power + drainRate);
            clash.p1Power = Math.max(0, clash.p1Power - drainRate);

            if (enemy.energy <= 0) {
                clash.p2BurstActive = false;
                p2Beam.burstActive = false;
                enemy.forceAura = false;
            }
        }

        // Calculate Clash Position
        const p1Center = player.position.x + player.width / 2;
        const p2Center = enemy.position.x + enemy.width / 2;
        
        const ratio = clash.p1Power / 100;
        const clashX = p1Center + (p2Center - p1Center) * ratio;
        
        clash.clashX = clashX;
        clash.clashY = (p1Beam.y + p2Beam.y) / 2;

        // --- DIRECTION-AWARE WIDTH CALCULATION ---
        // P1 Beam
        if (p1Beam.direction === 1) {
             // Facing Right: Starts at x+30, ends at clashX
             p1Beam.overrideWidth = Math.max(0, clashX - (p1Beam.x + 30));
        } else {
             // Facing Left: Starts at x-30, ends at clashX
             p1Beam.overrideWidth = Math.max(0, (p1Beam.x - 30) - clashX);
        }

        // P2 Beam
        if (p2Beam.direction === 1) {
             p2Beam.overrideWidth = Math.max(0, clashX - (p2Beam.x + 30));
        } else {
             p2Beam.overrideWidth = Math.max(0, (p2Beam.x - 30) - clashX);
        }

        p1Beam.life = 10000;
        p2Beam.life = 10000;

        // CAMERA
        const dist = Math.abs(p1Center - p2Center);
        const padding = 350;
        const requiredWidth = dist + padding * 2;
        let targetZoom = CANVAS_WIDTH / requiredWidth;
        
        // Lowered min zoom to 0.2 to allow full view
        targetZoom = Math.min(1.2, Math.max(0.2, targetZoom));
        targetZoom += Math.sin(clash.timer * 0.2) * 0.02; 

        camera.zoom += (targetZoom - camera.zoom) * 0.1;

        const viewWidthInWorld = CANVAS_WIDTH / camera.zoom;
        const halfView = viewWidthInWorld / 2;
        
        let midX = Math.max(halfView, Math.min(clashX, SCENE_WIDTH - halfView));
        if (viewWidthInWorld >= SCENE_WIDTH) {
            midX = SCENE_WIDTH / 2;
        }

        const targetCamX = midX - (CANVAS_WIDTH / 2);
        camera.x += (targetCamX - camera.x) * 0.1;
        
        const baseShake = 2;
        const growingShake = Math.min(10, clash.timer / 20); 
        camera.shake = baseShake + growingShake;
        if (clash.p1BurstActive) camera.shake += 2;
        if (clash.p2BurstActive) camera.shake += 2;

        if (clash.timer % 3 === 0) {
                spawnParticles(particles, clashX, clash.clashY, '#fff', 2, 'spark');
                spawnParticles(particles, clashX, clash.clashY, Math.random() > 0.5 ? '#22d3ee' : '#ef4444', 1, 'shard');
        }

        // AI Mashing
        if (aiEnabled && Math.random() > 0.3) {
                // If burst active, power increment is doubled (x4 total since base is 2)
                const increment = clash.p2BurstActive ? 4 : 2;
                clash.p2Power = Math.min(100, clash.p2Power + increment);
                clash.p1Power = Math.max(0, clash.p1Power - increment);
        }

        // WIN CONDITION
        if (clash.p1Power >= 100) {
            // P1 WIN
            clash.active = false;
            clash.p1BurstActive = false;
            clash.p2BurstActive = false;
            player.forceAura = false;
            enemy.forceAura = false;
            stopSound('beam_clash');
            playSound('ult_boom', 1.0);
            spawnParticles(particles, clashX, clash.clashY, '#fff', 50, 'shockwave');
            camera.shake = 30;

            p2Beam.active = false;
            p2Beam.burstActive = false;
            
            p1Beam.overrideWidth = 4000; 
            p1Beam.life = 240; 
            
            player.state = FighterState.SKILL_1; 
            player.recoilFrames = 240;

            enemy.health = Math.max(0, enemy.health - 100);
            setEnemyStats({ health: enemy.health, energy: enemy.energy }); 
            
            enemy.state = FighterState.HIT;
            enemy.hitType = 4;
            enemy.hitStun = 180; 
            enemy.velocity.x = 40 * (p1Beam.direction); // Knockback matches beam direction
            enemy.velocity.y = -10;
        } else if (clash.p1Power <= 0) {
            // P2 WIN
            clash.active = false;
            clash.p1BurstActive = false;
            clash.p2BurstActive = false;
            player.forceAura = false;
            enemy.forceAura = false;
            stopSound('beam_clash');
            playSound('ult_boom', 1.0);
            spawnParticles(particles, clashX, clash.clashY, '#fff', 50, 'shockwave');
            camera.shake = 30;

            p1Beam.active = false;
            p1Beam.burstActive = false; 

            p2Beam.overrideWidth = 4000;
            p2Beam.life = 240; 
            
            enemy.recoilFrames = 240; 
            enemy.state = FighterState.SKILL_1;

            player.health = Math.max(0, player.health - 100);
            setPlayerStats({ health: player.health, energy: player.energy });

            player.state = FighterState.HIT;
            player.hitType = 4;
            player.hitStun = 180;
            player.velocity.x = 40 * (p2Beam.direction); // Knockback matches beam direction
            player.velocity.y = -10;
        }
        
        projectiles.forEach(p => p.update());
        return true; 
    }

    return false;
};
