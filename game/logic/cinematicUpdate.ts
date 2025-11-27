
import { UpdateContext } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y } from '../constants';
import { spawnParticles } from '../utils';
import { playSound } from '../SoundManager';
import { FighterState } from '../../types';

export const handleCinematics = (ctx: UpdateContext) => {
    const { player, enemy, particles, camera, cinematic, setEnemyStats, setPlayerStats } = ctx;
    if (!cinematic.active) return;

    const timer = ++cinematic.timer;
    const phase = cinematic.phase;
    
    // Determine roles based on owner
    const attacker = cinematic.owner === 'enemy' ? enemy : player;
    const target = cinematic.owner === 'enemy' ? player : enemy;
    const setTargetStats = cinematic.owner === 'enemy' ? setPlayerStats : setEnemyStats;

    // Calculate Camera Target X to center on the Attacker
    const ax = attacker.position.x + attacker.width/2;
    const targetCamX = ax - (CANVAS_WIDTH / 2);

    // --- DIMENSIONAL RUPTURE (Cinematic Ultimate) ---
    if (phase === 'start') {
        if (timer === 1) { /* Drawing handled in renderer (flash white) */ }
        // Camera Panning Logic
        const py = attacker.position.y + attacker.height/2;
        const targetY = py - (CANVAS_HEIGHT/2);
        
        // Pan to attacker
        camera.x += (targetCamX - camera.x) * 0.1; 
        camera.y += (targetY - camera.y) * 0.1;
        
        const targetZoom = 1.4; 
        camera.zoom = 1 + ((targetZoom - 1) * (Math.min(1, timer / 60)));
        if (timer > 120) { cinematic.phase = 'charge'; cinematic.timer = 0; playSound('ult_charge', 1.0); }
    }
    else if (phase === 'charge') {
        attacker.position.y = Math.max(100, attacker.position.y - 2); 
        attacker.state = FighterState.ULTIMATE; 
        
        // --- SUCTION LOGIC ---
        // Calculate suction destination (Suspended in front of attacker)
        const holdDistance = 150;
        const destX = (attacker.position.x + attacker.width/2) + (attacker.direction * holdDistance) - (target.width/2);
        const destY = attacker.position.y; // Align height with floating attacker

        // Smoothly pull target
        target.position.x += (destX - target.position.x) * 0.15;
        target.position.y += (destY - target.position.y) * 0.15;

        // Lock target in HIT state
        target.velocity.x = 0;
        target.velocity.y = 0;
        target.state = FighterState.HIT;
        target.hitType = 0; 
        target.hitStun = 2; // Refresh stun
        target.direction = -attacker.direction; // Face the void user
        // ---------------------

        const targetZoom = 0.6; 
        camera.zoom += (targetZoom - camera.zoom) * 0.05;
        
        // Ensure camera stays centered on attacker (was previously 0 which moved cam to P1 start)
        camera.x += (targetCamX - camera.x) * 0.05; 
        camera.y += (0 - camera.y) * 0.05; // Y can drift to neutral
        
        if (timer % 2 === 0) { 
            spawnParticles(particles, attacker.position.x + attacker.width/2, attacker.position.y + attacker.height/2, '#fff', 1, 'void'); 
            spawnParticles(particles, attacker.position.x + attacker.width/2, attacker.position.y + attacker.height/2, '#8b5cf6', 2, 'gather'); 
            
            // Visual feedback on target being sucked
            spawnParticles(particles, target.position.x + target.width/2, target.position.y + target.height/2, '#a78bfa', 1, 'dust');
        }
        camera.shake = timer / 20; 
        if (timer > 180) { cinematic.phase = 'slash'; cinematic.timer = 0; }
    }
    else if (phase === 'slash') {
        camera.zoom = 0.6; 
        // Snap camera to attacker X
        camera.x = targetCamX;
        camera.glitch = 50; 
        if (timer > 45) { 
            cinematic.phase = 'shatter'; cinematic.timer = 0; playSound('glass_break', 1.0); 
            // Create cracks relative to the visible screen area or attacker
            for(let i=0; i<10; i++) { 
                cinematic.cracks.push({ 
                    x: (Math.random() * CANVAS_WIDTH) + camera.x, // Adjust to world space 
                    y: Math.random() * CANVAS_HEIGHT, 
                    length: Math.random() * 200 + 100, 
                    angle: Math.random() * Math.PI * 2 
                }); 
            }
             spawnParticles(particles, ax, CANVAS_HEIGHT/2, '#e0f2fe', 30, 'shard'); 
             spawnParticles(particles, ax, CANVAS_HEIGHT/2, '#fff', 10, 'spark');
        }
    }
    else if (phase === 'shatter') {
         camera.shake = 30; camera.glitch = 10;
         // Ensure camera tracks attacker during shatter
         camera.x = targetCamX; 
         
         if (timer % 6 === 0) { 
             target.state = FighterState.HIT; target.hitType = 1; target.hitStun = 10; target.health = Math.max(0, target.health - 4); 
             setTargetStats({ health: Math.max(0, target.health), energy: Math.max(0, target.energy) }); playSound('hit_heavy', 1.0); 
             const tx = target.position.x + target.width/2; const ty = target.position.y + target.height/2; 
             spawnParticles(particles, tx, ty, '#fff', 3, 'spark'); spawnParticles(particles, tx, ty, '#ef4444', 2, 'shard'); 
             target.position.x += (Math.random() - 0.5) * 20; target.position.y += (Math.random() - 0.5) * 20; 
         }
         if (timer > 90) { cinematic.phase = 'impact'; cinematic.timer = 0; playSound('ult_boom', 1.0); }
    }
    else if (phase === 'impact') {
        camera.zoom = 1.0; 
        camera.x = targetCamX;
        camera.shake = 60 - timer; 
        if (timer === 1) { 
            target.health = Math.max(0, target.health - 40); target.state = FighterState.HIT; target.hitType = 4; target.hitStun = 180; 
            target.velocity.y = -15; 
            // Knockback away from attacker
            target.velocity.x = (attacker.position.x < target.position.x ? 1 : -1) * 30; 
            setTargetStats({ health: Math.max(0, target.health), energy: Math.max(0, target.energy) }); 
            spawnParticles(particles, target.position.x, target.position.y, '#fff', 30, 'shockwave'); 
        }
        if (timer > 60) { cinematic.phase = 'end'; cinematic.timer = 0; }
    }
    else if (phase === 'end') {
        attacker.state = FighterState.IDLE; attacker.position.y = Math.min(attacker.position.y + 10, GROUND_Y - attacker.height); 
        camera.glitch = Math.max(0, camera.glitch - 5);
        // During end, let camera drift back to normal game logic, but slowly
        
        if (attacker.position.y >= GROUND_Y - attacker.height) { 
            attacker.position.y = GROUND_Y - attacker.height; 
            cinematic.active = false; cinematic.phase = 'none';
            spawnParticles(particles, attacker.position.x + attacker.width/2, attacker.position.y + attacker.height, '#8b5cf6', 20, 'shockwave'); playSound('slam', 1.0); 
        }
    }
    // --- PHANTOM BARRAGE SEQUENCER (I + O) ---
    else if (phase === 'phantom_start') {
        if (timer === 1) camera.shake = 5;
        const ex = enemy.position.x + enemy.width/2;
        const ey = enemy.position.y + enemy.height/2;
        const targetX = ex - (CANVAS_WIDTH/2);
        const targetY = ey - (CANVAS_HEIGHT/2);
        camera.x += (targetX - camera.x) * 0.2;
        camera.y += (targetY - camera.y) * 0.2;
        camera.zoom += (1.5 - camera.zoom) * 0.1;
        if (timer > 30) { cinematic.phase = 'phantom_barrage'; cinematic.timer = 0; }
    }
    else if (phase === 'phantom_barrage') {
        const ex = enemy.position.x + enemy.width/2;
        const ey = enemy.position.y + enemy.height/2;
        camera.x = ex - (CANVAS_WIDTH/2);
        camera.y = ey - (CANVAS_HEIGHT/2);
        camera.shake = 5;
        const isHeavyHit = timer === 60 || timer === 120 || timer === 180;
        if (isHeavyHit) { camera.shake = 20; camera.glitch = 10; playSound('hit_heavy', 1.0); } else { camera.glitch = 0; }
        if (timer % 4 === 0) {
            playSound('phantom_slash', 1.0);
            enemy.health = Math.max(0, enemy.health - 1.5); enemy.state = FighterState.HIT; enemy.hitType = 1; enemy.hitStun = 5;
            setEnemyStats({ health: enemy.health, energy: enemy.energy });
            spawnParticles(particles, ex + (Math.random()-0.5)*50, ey + (Math.random()-0.5)*100, '#fff', 2, 'spark');
        }
        if (timer > 240) {
            cinematic.phase = 'phantom_sheath'; cinematic.timer = 0;
            player.direction = enemy.direction; player.position.x = enemy.position.x - (enemy.direction * 100); player.position.y = GROUND_Y - player.height;
        }
    }
    else if (phase === 'phantom_sheath') {
        camera.shake = 0; camera.zoom = 1.2;
        const px = player.position.x + player.width/2;
        const ex = enemy.position.x + enemy.width/2;
        const midX = (px + ex) / 2;
        camera.x = midX - (CANVAS_WIDTH/2);
        camera.y = (GROUND_Y - 200) - (CANVAS_HEIGHT/2);
        if (timer > 40) { cinematic.phase = 'phantom_end'; cinematic.timer = 0; playSound('sheath', 1.0); }
    }
    else if (phase === 'phantom_end') {
        if (timer === 1) {
            playSound('final_cut', 1.0);
            camera.glitch = 20; camera.shake = 40;
            enemy.health = Math.max(0, enemy.health - 60); enemy.state = FighterState.HIT; enemy.hitType = 4; enemy.velocity.x = (player.position.x < enemy.position.x ? 1 : -1) * 20; enemy.velocity.y = -15;
            setEnemyStats({ health: enemy.health, energy: enemy.energy });
            spawnParticles(particles, enemy.position.x + enemy.width/2, enemy.position.y + enemy.height/2, '#a855f7', 30, 'shard');
        }
        camera.glitch *= 0.9; camera.zoom += (1 - camera.zoom) * 0.05; camera.x *= 0.9; camera.y *= 0.9;
        if (timer > 60) { cinematic.active = false; cinematic.phase = 'none'; player.state = FighterState.IDLE; }
    }
}
