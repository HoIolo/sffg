import { UpdateContext } from '../types';
import { Fighter } from '../../classes/Fighter';
import { FighterState } from '../types';
import { spawnParticles, checkCollision } from '../../utils';
import { playSound } from '../../SoundManager';
import { CANVAS_WIDTH } from '../../constants';
import { Projectile } from '../../classes/Projectile';

export const updateFighterState = (f: Fighter, ctx: UpdateContext) => {
    const { player, enemy, particles, cinematic, camera, projectiles } = ctx;

    const landEvent = f.update();
    if (landEvent === 'land') {
        spawnParticles(particles, f.position.x + f.width/2, f.position.y + f.height, '#888', 5, 'dust');
    }

    // PHANTOM ULTIMATE DASH & HIT CHECK
    if (f.state === FighterState.PHANTOM_ULTIMATE && !cinematic.active) {
        const target = f === player ? enemy : player;
        if (checkCollision(f, target)) {
            cinematic.active = true; cinematic.phase = 'phantom_start'; cinematic.timer = 0; cinematic.text = '幻影连斩'; cinematic.cracks = []; cinematic.owner = f.isPlayer ? 'player' : 'enemy';
            f.velocity.x = 0; f.velocity.y = 0;
            target.velocity.x = 0; target.velocity.y = 0;
            playSound('hit_heavy', 1.0);
            playSound('teleport', 1.0);
            camera.shake = 10;
        } else if (f.frames > 15) {
            f.state = FighterState.IDLE;
            f.velocity.x = 0;
        }
    }

    // Super Ultimate Logic
    if (f.state === FighterState.SUPER_ULTIMATE) {
        f.velocity.x = 0;
        if (f.frames === 60) { playSound('super_kame_charge', 1.0); spawnParticles(particles, f.position.x + f.width/2, f.position.y + f.height/2, f.isPlayer ? '#3b82f6' : '#ef4444', 20, 'gather'); }
        if (f.frames > 60 && f.frames < 180) {
            camera.shake = (f.frames - 60) / 10;
            if (Math.random() < 0.2) spawnParticles(particles, f.position.x + f.width/2 + (Math.random()-0.5)*100, f.position.y + f.height, f.isPlayer ? '#3b82f6' : '#ef4444', 1, 'rock');
        }
        if (f.frames === 180) {
            playSound('super_kame_fire', 1.0); camera.shake = 50;
            const handX = f.position.x + f.width/2 + (f.direction * 60);
            const handY = f.position.y + 37;
            projectiles.push(new Projectile(handX, handY, { x: 0, y: 0 }, f.color, f.isPlayer ? 'player' : 'enemy', 'beam_super', f.direction));
        }
        if (f.frames > 360) f.state = FighterState.IDLE;
    }
    
    // Skill 2 Dash Logic
    if (f.state === FighterState.SKILL_2) {
        if (f.velocity.y > 0 && f.skillStep === 0) { 
            f.skillStep = 1; f.velocity.x = f.direction * 25; f.velocity.y = 0; playSound('dash', 1.0);
        }
        if (f.skillStep >= 1 && f.skillStep < 4) { 
            spawnParticles(particles, f.position.x + f.width/2, f.position.y + f.height/2, f.color, 1, 'spark');
            const target = f === player ? enemy : player;
            
            if (checkCollision(f, target)) {
                if (target.state !== FighterState.DODGE) {
                    if (target.state === FighterState.BLOCK) {
                        target.health = Math.max(0, target.health - 1); target.velocity.x = f.direction * 5; 
                        playSound('block', 1.0);
                        spawnParticles(particles, target.position.x + target.width/2, target.position.y + 40, '#888', 3, 'spark');
                    } else {
                        target.velocity.x = f.direction * 5; target.velocity.y = -5;
                        target.health = Math.max(0, target.health - 5); target.state = FighterState.HIT; target.hitType = 1; target.hitStun = 20;
                        playSound('hit_light', 1.0);
                    }
                }
                f.skillStep++;
            }
            if (Math.abs(f.velocity.x) < 5 || f.position.x <= 0 || f.position.x >= CANVAS_WIDTH - f.width) {
                f.skillStep = 4; f.velocity.x = 0; f.velocity.y = 20; 
            }
        }
        if (f.skillStep === 4 && f.isGrounded) { 
            f.state = FighterState.IDLE; camera.shake = 10; playSound('slam', 1.0);
            spawnParticles(particles, f.position.x + f.width/2, f.position.y + f.height, f.color, 15, 'shockwave');
            const target = f === player ? enemy : player;
            const dist = Math.abs((f.position.x + f.width/2) - (target.position.x + target.width/2));
            if (dist < 150 && target.isGrounded && target.state !== FighterState.DODGE) {
                    if (target.state === FighterState.BLOCK) { target.health = Math.max(0, target.health - 2); playSound('block', 1.0); }
                    else { target.health = Math.max(0, target.health - 10); target.state = FighterState.HIT; target.hitType = 2; target.hitStun = 30; target.velocity.y = -10; }
            }
        }
    }
}