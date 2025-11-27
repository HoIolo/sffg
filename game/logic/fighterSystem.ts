
import { UpdateContext } from './types';
import { FighterState } from './types';
import { resolveBodyCollision, handleMeleeHitDetection } from './fighter/collision';
import { handleAI } from './fighter/ai';
import { handleManualInput } from './fighter/input';
import { handleSkillBuffer, handleSkillCharging } from './fighter/skills';
import { updateFighterState } from './fighter/states';
import { handleProjectiles } from './fighter/projectiles';

export const handleFighters = (ctx: UpdateContext) => {
    const { player, enemy, cinematic, inputBuffer, p2InputBuffer, aiEnabled } = ctx;

    // --- PLAYER 1 LOGIC ---
    if (player.state !== FighterState.DEAD && player.state !== FighterState.HIT && player.state !== FighterState.SKILL_2 && player.state !== FighterState.ULTIMATE && player.state !== FighterState.SUPER_ULTIMATE && player.state !== FighterState.PHANTOM_ULTIMATE) {

        handleManualInput(player, {
            left: 'a', right: 'd', jump: 'k', attack: 'j', block: 'h', dodge: 'l'
        }, ctx);

        handleSkillBuffer(player, inputBuffer, {
            key1: 'i', key2: 'o', key3: 'u',
            bufferType1: 'buffer_i', bufferType2: 'buffer_o', bufferType3: 'buffer_u'
        }, ctx);

        handleSkillCharging(player, 'u', ctx);
    }

    // --- FRAME UPDATES ---
    updateFighterState(player, ctx);
    updateFighterState(enemy, ctx);

    // --- PHYSICS COLLISION (Body Block) ---
    if (!cinematic.active) {
        resolveBodyCollision(player, enemy);
    }

    // --- ENEMY LOGIC (AI OR MANUAL) ---
    if (aiEnabled) {
        handleAI(ctx);
        // Check for AI Charge Release if needed (though AI mostly managed in handleAI)
        if (enemy.state === FighterState.SKILL_1_CHARGE) {
            // Logic placeholder if AI uses charged skills in future
        }

    } else if (enemy.state !== FighterState.DEAD && enemy.state !== FighterState.HIT && enemy.state !== FighterState.SKILL_2 && enemy.state !== FighterState.ULTIMATE && enemy.state !== FighterState.SUPER_ULTIMATE && enemy.state !== FighterState.PHANTOM_ULTIMATE) {

        // P2 Manual Controls
        handleManualInput(enemy, {
            left: 'arrowleft', right: 'arrowright', jump: '2', attack: '1', block: '0', dodge: '3'
        }, ctx, ctx.p2Keys);

        handleSkillBuffer(enemy, p2InputBuffer, {
            key1: '5', key2: '6', key3: '4',
            bufferType1: 'buffer_5', bufferType2: 'buffer_6', bufferType3: 'buffer_4'
        }, ctx, ctx.p2Keys);

        handleSkillCharging(enemy, '4', ctx, ctx.p2Keys);
    }

    // --- HIT DETECTION ---
    handleMeleeHitDetection(player, enemy, ctx);
    handleMeleeHitDetection(enemy, player, ctx);

    // --- PROJECTILES ---
    handleProjectiles(ctx);
}
