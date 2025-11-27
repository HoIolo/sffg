
import { UpdateContext } from '../types';
import { Fighter } from '../../classes/Fighter';
import { FighterState } from '../types';
import { MOVE_SPEED, JUMP_FORCE } from '../../constants';
import { playSound } from '../../SoundManager';
import { spawnParticles } from '../../utils';

interface InputConfig {
    left: string;
    right: string;
    jump: string;
    attack: string;
    block: string;
    dodge: string;
}

export const handleManualInput = (fighter: Fighter, config: InputConfig, ctx: UpdateContext, customKeys?: { [key: string]: boolean }) => {
    const keys = customKeys || ctx.keys;
    const { particles } = ctx;

    // Dodge (Cost: 0.5 Bars / 10 Energy)
    if (keys[config.dodge] && fighter.dodgeCooldown <= 0 && fighter.energy >= 10 && fighter.state !== FighterState.ATTACK && fighter.state !== FighterState.BLOCK) {
        fighter.state = FighterState.DODGE;
        fighter.velocity.x = fighter.direction * 15;
        fighter.dodgeCooldown = 60;
        fighter.energy -= 10;
        playSound('dodge', 1.0);
        spawnParticles(particles, fighter.position.x + fighter.width / 2, fighter.position.y + fighter.height / 2, '#94a3b8', 5, 'dust');
    }

    // Block
    if (keys[config.block] && fighter.isGrounded && fighter.state !== FighterState.ATTACK && fighter.state !== FighterState.SKILL_1_CHARGE && fighter.state !== FighterState.SKILL_1 && fighter.state !== FighterState.DODGE) {
        fighter.state = FighterState.BLOCK;
        fighter.velocity.x = 0;
    } else if (!keys[config.block] && fighter.state === FighterState.BLOCK) {
        fighter.state = FighterState.IDLE;
    }

    if (fighter.state !== FighterState.BLOCK && fighter.state !== FighterState.DODGE) {
        // Movement
        if (fighter.state !== FighterState.ATTACK && fighter.state !== FighterState.SKILL_1_CHARGE && fighter.state !== FighterState.SKILL_1) {
            if (keys[config.left]) {
                fighter.velocity.x = -MOVE_SPEED;
                fighter.direction = -1;
                if (fighter.isGrounded) fighter.state = FighterState.RUN;
            } else if (keys[config.right]) {
                fighter.velocity.x = MOVE_SPEED;
                fighter.direction = 1;
                if (fighter.isGrounded) fighter.state = FighterState.RUN;
            } else {
                if (fighter.isGrounded) fighter.state = FighterState.IDLE;
            }

            // JUMPING LOGIC
            if (!keys[config.jump]) fighter.jumpLock = false;

            if (keys[config.jump] && !fighter.jumpLock) {
                if (fighter.isGrounded) {
                    fighter.velocity.y = JUMP_FORCE;
                    fighter.state = FighterState.JUMP;
                    fighter.jumpCount = 1;
                    fighter.jumpLock = true;
                } else if (fighter.jumpCount < 2) {
                    fighter.velocity.y = JUMP_FORCE * 0.9;
                    fighter.state = FighterState.JUMP;
                    fighter.jumpCount++;
                    fighter.jumpLock = true;
                    playSound('dash', 1.0);
                    spawnParticles(particles, fighter.position.x + fighter.width / 2, fighter.position.y + fighter.height, '#fff', 5, 'dust');
                }
            }
        }

        // Attack
        if (keys[config.attack] && !fighter.isAttacking && fighter.state !== FighterState.SKILL_1_CHARGE && fighter.state !== FighterState.SKILL_1) {
            const now = Date.now();
            if (now - fighter.lastAttackTime < 800) {
                fighter.comboStep = (fighter.comboStep + 1) % 4;
            } else {
                fighter.comboStep = 0;
            }
            fighter.attack();
        }
    }
}
