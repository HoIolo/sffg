
import { UpdateContext } from '../types';
import { FighterState } from '../types';
import { checkCollision, spawnParticles } from '../../utils';
import { playSound } from '../../SoundManager';

export const handleProjectiles = (ctx: UpdateContext) => {
    const { projectiles, player, enemy, particles, camera, frameCount } = ctx;

    projectiles.forEach(p => {
        p.update();
        const target = p.owner === 'player' ? enemy : player;
        let hit = false;
        
        // MEGA / SUPER BEAM
        if (p.projType === 'beam_mega' || p.projType === 'beam_super') {
            const beamRect = { x: p.direction === 1 ? p.x : p.x - p.width, y: p.y - p.radius/2, width: p.width, height: p.radius };
            if (checkCollision(beamRect, target) && target.state !== FighterState.DODGE) {
                let damage = p.damage;
                if (target.state === FighterState.BLOCK) { damage *= 0.2; if (frameCount % 10 === 0) playSound('block', 1.0); } 
                else { target.state = FighterState.HIT; target.hitType = 0; target.hitStun = 5; }
                target.health = Math.max(0, target.health - damage);
                target.velocity.x = (target.state === FighterState.BLOCK ? 2 : p.knockback.x) * p.direction; 
                spawnParticles(particles, target.position.x + target.width/2, target.position.y + target.height/2, '#22d3ee', 2, 'spark');
            }
        } 
        // STANDARD PROJECTILES
        else if (p.active) {
            const rectP = { x: p.x - p.radius, y: p.y - p.radius, width: p.radius * 2, height: p.radius * 2 };
            if (checkCollision(rectP, target) && target.state !== FighterState.DODGE) {
                hit = true; p.active = false;
                if (target.state === FighterState.BLOCK) {
                    target.health = Math.max(0, target.health - (p.damage * 0.1)); playSound('block', 1.0); spawnParticles(particles, p.x, p.y, '#fff', 5, 'spark');
                } else {
                    target.health = Math.max(0, target.health - p.damage); target.state = FighterState.HIT; target.hitType = 1; target.hitStun = 20;
                    target.velocity.x = p.knockback.x * (p.velocity.x > 0 ? 1 : -1); target.velocity.y = p.knockback.y;
                    playSound('hit_heavy', 1.0); spawnParticles(particles, p.x, p.y, p.color, 10, 'spark'); camera.shake = 5;
                }
            }
        }
    });

    // Filter out inactive projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
        if (!projectiles[i].active) projectiles.splice(i, 1);
    }
}
