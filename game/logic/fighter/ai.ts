
import { UpdateContext } from '../types';
import { FighterState } from '../types';
import { MOVE_SPEED, JUMP_FORCE, GROUND_Y } from '../../constants';
import { playSound } from '../../SoundManager';
import { spawnParticles } from '../../utils';

export const handleAI = (ctx: UpdateContext) => {
    const { enemy, player, particles } = ctx;

    if (enemy.state !== FighterState.DEAD && enemy.state !== FighterState.HIT && enemy.state !== FighterState.SKILL_1_CHARGE) {
        const dist = Math.abs(player.position.x - enemy.position.x);
        const dir = Math.sign(player.position.x - enemy.position.x);
        enemy.direction = dir;
        
        if (dist > 100) {
            enemy.velocity.x = dir * MOVE_SPEED;
            if (enemy.isGrounded) enemy.state = FighterState.RUN;
        } else {
            enemy.velocity.x = 0;
            if (Date.now() - enemy.lastAttackTime > 1000) enemy.attack();
        }

        // AI JUMP LOGIC
        // 1. Random Ground Jump
        if (enemy.isGrounded && Math.random() < 0.01) {
            enemy.velocity.y = JUMP_FORCE;
            enemy.state = FighterState.JUMP;
            enemy.jumpCount = 1;
        }
        // 2. Air Jump (Double Jump) Logic
        // Jump if player is high up OR just randomly to be erratic
        const playerIsHigh = player.position.y < enemy.position.y - 100;
        if (!enemy.isGrounded && enemy.jumpCount < 2 && enemy.velocity.y > 0) {
             if (playerIsHigh || Math.random() < 0.05) {
                enemy.velocity.y = JUMP_FORCE * 0.9;
                enemy.jumpCount++;
                playSound('dash', 1.0);
                spawnParticles(particles, enemy.position.x + enemy.width/2, enemy.position.y + enemy.height, '#fff', 5, 'dust');
             }
        }
    }
};
