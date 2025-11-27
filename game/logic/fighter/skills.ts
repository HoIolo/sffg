import { UpdateContext } from '../types';
import { Fighter } from '../../classes/Fighter';
import { FighterState } from '../types';
import { playSound } from '../../SoundManager';
import { spawnParticles } from '../../utils';
import { Projectile } from '../../classes/Projectile';
import { GROUND_Y } from '../../constants';

interface SkillConfig {
    key1: string; // e.g., 'i' or '5'
    key2: string; // e.g., 'o' or '6'
    key3: string; // e.g., 'u' or '4'
    bufferType1: string;
    bufferType2: string;
    bufferType3: string;
}

export const handleSkillBuffer = (fighter: Fighter, buffer: any, config: SkillConfig, ctx: UpdateContext, customKeys?: { [key: string]: boolean }) => {
    const keys = customKeys || ctx.keys;
    const { particles, cinematic } = ctx;

    // 1. Buffer Initiation
    if (buffer.type === 'none') {
        if (keys[config.key2]) { buffer.type = config.bufferType2; buffer.timer = 5; }
        else if (keys[config.key1]) { buffer.type = config.bufferType1; buffer.timer = 5; }
        else if (keys[config.key3]) { buffer.type = config.bufferType3; buffer.timer = 5; }
    }

    // 2. Buffer Resolution
    if (buffer.type !== 'none') {
        if (buffer.timer > 0) buffer.timer--;

        let executed = false;

        const executePhantom = () => {
            // PHANTOM BARRAGE: Cost 1 Bar (20 Energy)
            if (fighter.energy >= 20 && fighter.isGrounded && fighter.ultimateCooldown <= 0) {
                fighter.energy -= 20;
                fighter.ultimateCooldown = 600;
                fighter.state = FighterState.PHANTOM_ULTIMATE;
                fighter.frames = 0;
                fighter.velocity.x = fighter.direction * 45;
                playSound('dash', 1.0);
                keys[config.key1] = false; keys[config.key2] = false;
                cinematic.owner = fighter.isPlayer ? 'player' : 'enemy';
                return true;
            }
            return false;
        };

        const executeSuper = () => {
            // SUPER KAMEHAMEHA: Cost 1 Bar (20 Energy)
            if (fighter.energy >= 20 && fighter.isGrounded) {
                fighter.energy -= 20;
                fighter.state = FighterState.SUPER_ULTIMATE;
                fighter.velocity.x = 0;
                fighter.frames = 0;
                keys[config.key3] = false; keys[config.key2] = false;
                return true;
            }
            return false;
        };

        const executeUltimate = () => {
            // DIMENSIONAL RUPTURE: Cost 1 Bar (20 Energy)
            if (fighter.energy >= 20 && fighter.ultimateCooldown <= 0 && fighter.state !== FighterState.SKILL_1_CHARGE) {
                cinematic.active = true; cinematic.phase = 'start'; cinematic.timer = 0; cinematic.text = '维度破裂'; cinematic.cracks = []; cinematic.owner = fighter.isPlayer ? 'player' : 'enemy';
                fighter.energy -= 20;
                fighter.ultimateCooldown = 600;
                fighter.state = FighterState.ULTIMATE;
                fighter.velocity.x = 0;
                fighter.velocity.y = 0;
                playSound('ult_time_stop', 1.0);
                keys[config.key2] = false;
                return true;
            }
            return false;
        };

        const executeSkill2 = () => {
            // Dash Strike Costs 1 Bar (20 Energy)
            if (fighter.energy >= 20 && fighter.skill2Cooldown <= 0 && fighter.state !== FighterState.SKILL_1_CHARGE) {
                fighter.state = FighterState.SKILL_2;
                fighter.energy -= 20;
                fighter.skill2Cooldown = 180;
                fighter.skillStep = 0;
                fighter.velocity.y = -15;
                playSound('dash', 1.0);
                spawnParticles(particles, fighter.position.x + fighter.width / 2, fighter.position.y + fighter.height, '#fff', 10, 'dust');
                return true;
            }
            return false;
        };

        const executeSkill1 = () => {
            // Start Charge (Needs at least 1 Bar / 20 Energy)
            if (fighter.skill1Cooldown <= 0 && fighter.state !== FighterState.SKILL_1_CHARGE && fighter.state !== FighterState.SKILL_1) {
                if (fighter.energy >= 20) {
                    fighter.state = FighterState.SKILL_1_CHARGE;
                    fighter.velocity.x = 0;
                    fighter.chargeFrames = 0;
                    return true;
                }
            }
            return false;
        }

        if (buffer.type === config.bufferType2) {
            if (keys[config.key1]) executed = executePhantom();
            else if (keys[config.key3]) executed = executeSuper();
        } else if (buffer.type === config.bufferType1) {
            if (keys[config.key2]) executed = executePhantom();
        } else if (buffer.type === config.bufferType3) {
            if (keys[config.key2]) executed = executeSuper();
        }

        if (!executed) {
            if (buffer.timer === 0 ||
                (buffer.type === config.bufferType1 && !keys[config.key1]) ||
                (buffer.type === config.bufferType2 && !keys[config.key2]) ||
                (buffer.type === config.bufferType3 && !keys[config.key3])) {

                if (buffer.type === config.bufferType1) executeSkill2();
                else if (buffer.type === config.bufferType2) executeUltimate();
                else if (buffer.type === config.bufferType3) executeSkill1();

                executed = true;
            }
        }

        if (executed) {
            buffer.type = 'none';
            buffer.timer = 0;
        }
    }
}

export const handleSkillCharging = (fighter: Fighter, controlKey: string, ctx: UpdateContext, customKeys?: { [key: string]: boolean }) => {
    const keys = customKeys || ctx.keys;
    const { particles, camera, projectiles } = ctx;

    // SKILL 1 CHARGE LOGIC (Hold Key)
    if (fighter.state === FighterState.SKILL_1_CHARGE) {
        fighter.chargeFrames++;
        if (fighter.chargeFrames % 20 === 0) playSound('charge', 1.0);

        const partColor = fighter.isPlayer ? '#22d3ee' : '#ef4444';

        if (fighter.chargeFrames === 300) {
            playSound('charge_ready', 1.0);
            camera.shake = 10;
            spawnParticles(particles, fighter.position.x + fighter.width / 2 + (fighter.direction * 40), fighter.position.y + 40, partColor, 20, 'gather');
            spawnParticles(particles, fighter.position.x + fighter.width / 2 + (fighter.direction * 40), fighter.position.y + 40, '#fff', 5, 'shockwave');
        }
        if (fighter.chargeFrames === 30) { playSound('dash', 1.0); camera.shake = 5; }
        if (fighter.chargeFrames > 150) camera.shake = 2 + (fighter.chargeFrames - 150) / 50;
        if (Math.random() < 0.1 + (fighter.chargeFrames / 1000)) spawnParticles(particles, fighter.position.x + fighter.width / 2 + (Math.random() - 0.5) * 120, GROUND_Y, '#555', 1, 'rock');
        if (Math.random() < 0.3) spawnParticles(particles, fighter.position.x + fighter.width / 2 + (Math.random() - 0.5) * 80, fighter.position.y + fighter.height, fighter.isPlayer ? '#bae6fd' : '#fca5a5', 1, 'spark');

        // RELEASE KEY
        if (!keys[controlKey]) {
            fighter.state = FighterState.SKILL_1;
            fighter.skill1Cooldown = 120;
            fighter.frames = 0;

            let level = 1;
            if (fighter.chargeFrames > 30 && fighter.chargeFrames < 300) level = 2;
            if (fighter.chargeFrames >= 300) level = 3;
            fighter.chargeLevel = level;

            const handY = fighter.position.y + 37;
            const handX = fighter.position.x + fighter.width / 2 + (fighter.direction * 60);

            if (level === 1) {
                // Small Ball (0.5 Bars)
                fighter.energy -= 10;
                playSound('energy', 1.0);
                projectiles.push(new Projectile(handX, handY, { x: 15 * fighter.direction, y: 0 }, fighter.color, fighter.isPlayer ? 'player' : 'enemy', 'ball'));
                fighter.recoilFrames = 20;
            } else if (level === 2) {
                // Beam Level 2 (1 Bar)
                fighter.energy -= 20;
                playSound('beam_fire', 1.0);
                camera.shake = 10;
                projectiles.push(new Projectile(handX, handY, { x: 20 * fighter.direction, y: 0 }, fighter.color, fighter.isPlayer ? 'player' : 'enemy', 'beam_small', fighter.direction));
                fighter.recoilFrames = 30;
            } else if (level === 3) {
                // Mega Beam (Reduced to 1 Bar / 20 Energy)
                fighter.energy -= 20;
                playSound('beam_fire', 1.0);
                camera.shake = 30;
                spawnParticles(particles, handX, handY, '#fff', 20, 'gather');
                projectiles.push(new Projectile(handX, handY, { x: 0, y: 0 }, fighter.color, fighter.isPlayer ? 'player' : 'enemy', 'beam_mega', fighter.direction));
                fighter.recoilFrames = 210;
            }
        }
    }
}