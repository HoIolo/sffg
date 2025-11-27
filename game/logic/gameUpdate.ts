
import { UpdateContext } from './types';
import { handleClash } from './clashLogic';
import { handleFighters } from './fighterSystem';
import { handleCinematics } from './cinematicUpdate';
import { CANVAS_WIDTH, CANVAS_HEIGHT, SCENE_WIDTH, GROUND_Y } from '../constants';

export const updateGame = (ctx: UpdateContext) => {
    const { player, enemy, camera, clash, cinematic, frameCount, setPlayerStats, setEnemyStats } = ctx;

    // --- GAME LOGIC ORCHESTRATOR ---

    // 1. Cinematic Updates (Overrides everything else)
    if (cinematic.active) {
        handleCinematics(ctx);
    } else {
        // Camera Tracking Logic (X-Axis and Zoom)
        if (!clash.active) {
            // Find midpoint between players
            const p1x = player.position.x + player.width / 2;
            const p2x = enemy.position.x + enemy.width / 2;

            // Calculate distance and required zoom
            const dist = Math.abs(p1x - p2x);
            const padding = 250; // Reduced padding to keep action tighter
            const requiredWidth = dist + padding * 2;

            // Target Zoom: Clamp between 0.2 (closer view) and 1.3 (very close up)
            // Zoom = CanvasWidth / VisibleWorldWidth
            // Decreased min zoom from 0.55 to 0.2 to ensure characters stay in frame at max distance
            let targetZoom = CANVAS_WIDTH / requiredWidth;
            targetZoom = Math.min(1.3, Math.max(0.2, targetZoom));

            // Smooth Zoom Transition
            camera.zoom += (targetZoom - camera.zoom) * 0.05;

            // Calculate Viewport constraints
            const viewWidthInWorld = CANVAS_WIDTH / camera.zoom;
            const halfView = viewWidthInWorld / 2;

            // Calculate target midpoint
            let midX = (p1x + p2x) / 2;

            // If the view is wider than the scene, center the camera on the scene
            // Otherwise, clamp so we don't show the void
            if (viewWidthInWorld >= SCENE_WIDTH) {
                midX = SCENE_WIDTH / 2;
            } else {
                midX = Math.max(halfView, Math.min(midX, SCENE_WIDTH - halfView));
            }

            // Camera X is offset from center
            // In GameCanvas transform: translate(-centerX - camera.x)
            // This means camera.x represents the offset of the world center from the screen center.
            // Effectively: camera.x = WorldCenterX - ScreenCenterX
            const targetCamX = midX - (CANVAS_WIDTH / 2);

            // Smoothly interpolate current camera position
            camera.x += (targetCamX - camera.x) * 0.1;
        }

        // --- GROUND ANCHORING LOGIC (Y-Axis) ---
        // Instead of centering Y (which makes ground float when zoomed out), 
        // we calculate the Y offset needed to keep the ground at a fixed screen position.
        const worldCenterY = CANVAS_HEIGHT / 2;
        const groundScreenY = CANVAS_HEIGHT - 40; // Aim to keep ground 40px from bottom of screen

        // Formula derived from Camera Transform:
        // ScreenY = worldCenterY + zoom * (WorldY - worldCenterY - camY)
        // camY = WorldY - worldCenterY - (ScreenY - worldCenterY) / zoom
        const targetCamY = GROUND_Y - worldCenterY - (groundScreenY - worldCenterY) / camera.zoom;

        // Smooth adjust Y
        camera.y += (targetCamY - camera.y) * 0.1;

        camera.glitch = 0;

        // --- HEALTH & REGEN ---
        if (!ctx.isMultiplayer) {
            if (player.health < 300) player.health = Math.min(300, Math.max(0, player.health) + 0.15);
            if (enemy.health < 300) enemy.health = Math.min(300, Math.max(0, enemy.health) + 0.15);
        }

        // Enemy Energy Regen (Always active if below 100 AND (NOT BURSTING OR NOT CLASHING))
        if (!clash.active || !clash.p2BurstActive) {
            if (enemy.energy < 100) enemy.energy = Math.min(100, Math.max(0, enemy.energy) + 0.2);
        }

        // Player Energy Regen (Only if NOT Bursting in a clash)
        if (!clash.active || !clash.p1BurstActive) {
            if (player.energy < 100) player.energy = Math.min(100, Math.max(0, player.energy) + 0.2);
        }

        // Check Game Over
        if (player.health <= 0 || enemy.health <= 0) {
            return 'game_over';
        }

        // Sync Stats
        if (frameCount % 4 === 0) {
            setPlayerStats({ health: Math.max(0, player.health), energy: Math.max(0, player.energy) });
            setEnemyStats({ health: Math.max(0, enemy.health), energy: Math.max(0, enemy.energy) });
        }

        // 2. Clash Logic
        // Returns true if clash is active, which should prevent normal fighter updates
        const isClashing = handleClash(ctx);

        // 3. Fighter System (Movement, Combat, AI)
        if (!isClashing) {
            handleFighters(ctx);
        }
    }

    return 'continue';
};
