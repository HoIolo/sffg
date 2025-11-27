
import { Fighter } from '../../classes/Fighter';
import { FighterState } from '../types';
import { SCENE_WIDTH } from '../../constants';
import { checkCollision, spawnParticles } from '../../utils';
import { playSound } from '../../SoundManager';
import { UpdateContext } from '../types';

export const resolveBodyCollision = (p1: Fighter, p2: Fighter) => {
    // Ignore if either is dead, dodging, or in a phantom dash (needs to collide to trigger)
    if (p1.state === FighterState.DEAD || p2.state === FighterState.DEAD) return;
    if (p1.state === FighterState.DODGE || p2.state === FighterState.DODGE) return;
    if (p1.state === FighterState.PHANTOM_ULTIMATE || p2.state === FighterState.PHANTOM_ULTIMATE) return;

    // Construct Hitboxes
    const r1 = { x: p1.position.x, y: p1.position.y, width: p1.width, height: p1.height };
    const r2 = { x: p2.position.x, y: p2.position.y, width: p2.width, height: p2.height };

    // Check Overlap
    if (
        r1.x < r2.x + r2.width &&
        r1.x + r1.width > r2.x &&
        r1.y < r2.y + r2.height &&
        r1.y + r1.height > r2.y
    ) {
        // Collision detected
        
        // Find centers
        const c1 = r1.x + r1.width / 2;
        const c2 = r2.x + r2.width / 2;
        
        // Calculate X Overlap
        // Distance between centers
        const dist = c1 - c2; 
        const minDist = (r1.width + r2.width) / 2;
        
        // We only care about X separation for body blocking
        const overlapX = minDist - Math.abs(dist);
        
        if (overlapX > 0) {
            const move = overlapX / 2;
            
            if (dist > 0) {
                // p1 is right of p2
                p1.position.x += move;
                p2.position.x -= move;
            } else {
                // p1 is left of p2
                p1.position.x -= move;
                p2.position.x += move;
            }
            
            // Constrain to map boundaries immediately
            if (p1.position.x < 0) p1.position.x = 0;
            if (p1.position.x + p1.width > SCENE_WIDTH) p1.position.x = SCENE_WIDTH - p1.width;
            
            if (p2.position.x < 0) p2.position.x = 0;
            if (p2.position.x + p2.width > SCENE_WIDTH) p2.position.x = SCENE_WIDTH - p2.width;
        }
    }
};

export const handleMeleeHitDetection = (attacker: Fighter, defender: Fighter, ctx: UpdateContext) => {
    const { particles, camera, setPlayerStats, setEnemyStats } = ctx;
    
    if (attacker.isAttacking && attacker.frames === 15) { 
        const attackRect = { x: attacker.position.x + (attacker.direction === 1 ? attacker.width : -100), y: attacker.position.y, width: 100, height: attacker.height };
        if (checkCollision(attackRect, defender) && defender.state !== FighterState.DODGE) {
            if (defender.state === FighterState.BLOCK) {
                defender.health = Math.max(0, defender.health - (attacker.currentDamage * 0.1)); 
                defender.velocity.x = (attacker.currentKnockback.x * 0.5) * attacker.direction;
                playSound('block', 1.0); 
                spawnParticles(particles, defender.position.x + defender.width/2, defender.position.y + 40, '#888', 3, 'spark');
            } else {
                defender.health = Math.max(0, defender.health - attacker.currentDamage); 
                defender.velocity.x = attacker.currentKnockback.x * attacker.direction; 
                defender.velocity.y = attacker.currentKnockback.y;
                defender.state = FighterState.HIT; 
                defender.hitType = (attacker.comboStep === 3) ? 1 : 0; 
                defender.hitStun = (attacker.comboStep === 3) ? 30 : 15;
                spawnParticles(particles, defender.position.x + defender.width/2, defender.position.y + 40, '#fff', 8, 'spark');
                attacker.hasHit = true; 
                playSound(attacker.comboStep === 3 ? 'hit_heavy' : 'hit_light', 1.0); 
                camera.shake = attacker.comboStep === 3 ? 10 : 2;
                attacker.energy = Math.min(100, attacker.energy + 5);
            }
            
            // Sync Stats
            const updateStats = attacker.isPlayer ? setEnemyStats : setPlayerStats;
            const attackerUpdate = attacker.isPlayer ? setPlayerStats : setEnemyStats;
            
            updateStats({ health: Math.max(0, defender.health), energy: Math.max(0, defender.energy) });
            attackerUpdate({ health: Math.max(0, attacker.health), energy: Math.max(0, attacker.energy) });
        }
    }
}
