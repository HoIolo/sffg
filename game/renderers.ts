import { CityBuilding, BeamClashState, GameStage, FighterState } from "../types";
import { CANVAS_WIDTH, CANVAS_HEIGHT, SCENE_WIDTH } from "./constants";

export const drawBackground = (
    ctx: CanvasRenderingContext2D, 
    stage: GameStage, 
    GROUND_Y: number,
    isDarkened: boolean,
    cameraX: number = 0
) => {
    // Background depends on stage
    if (stage === GameStage.CYBER_CITY) {
       // SKY
       const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
       grad.addColorStop(0, '#0f172a');
       grad.addColorStop(1, '#312e81');
       ctx.fillStyle = grad;
       // Draw sky relative to camera (static) is handled by filling the viewport rect 
       // BEFORE camera transform. But here we assume this function is called 
       // before camera transform in GameCanvas.
       ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    } else {
        // DOJO BACKGROUND - "Cyber Void"
        
        // 1. Sky Gradient
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        grad.addColorStop(0, '#020617'); // Black/Navy
        grad.addColorStop(1, '#2e1065'); // Deep Purple
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // 2. Stars
        ctx.fillStyle = '#ffffff';
        for(let i=0; i<60; i++) {
            // Pseudo-random star positions based on index
            const x = ((i * 12398 + 923) % (CANVAS_WIDTH * 1.5)) - (cameraX * 0.02) % CANVAS_WIDTH;
            const finalX = (x + CANVAS_WIDTH * 1.5) % (CANVAS_WIDTH * 1.5) - 200; // Wrap logic
            const y = (i * 9821) % (CANVAS_HEIGHT * 0.6);
            const size = (i % 3 === 0) ? 2 : 1;
            
            // Blink effect
            const alpha = 0.3 + Math.abs(Math.sin((Date.now() * 0.001) + i));
            ctx.globalAlpha = alpha;
            
            if (finalX > -10 && finalX < CANVAS_WIDTH + 10) {
                 ctx.fillRect(finalX, y, size, size);
            }
        }
        ctx.globalAlpha = 1.0;

        // 3. Synthwave Sun
        const sunX = CANVAS_WIDTH / 2 - (cameraX * 0.015); // Very slow parallax
        const sunY = CANVAS_HEIGHT / 2;
        const sunRadius = 180;
        
        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
        const sunGrad = ctx.createLinearGradient(sunX, sunY - sunRadius, sunX, sunY + sunRadius);
        sunGrad.addColorStop(0, '#f59e0b'); // Amber
        sunGrad.addColorStop(1, '#be185d'); // Pink/Red
        ctx.fillStyle = sunGrad;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 60;
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Sun Stripes (Retro Masking)
        ctx.fillStyle = '#2e1065'; // Match sky bottomish color to "cut" the sun
        for(let i=0; i<10; i++) {
            const h = 4 + i * 2; // Lines get thicker
            const y = sunY + 20 + (i * 18);
            if (y < sunY + sunRadius) {
                 const chordWidth = Math.sqrt(sunRadius*sunRadius - (y-sunY)*(y-sunY)) * 2;
                 ctx.fillRect(sunX - chordWidth/2, y, chordWidth, h);
            }
        }
        ctx.restore();

        // 4. Parallax Mountains
        const drawMtn = (color: string, parallax: number, heightMod: number, yOffset: number, detail: number) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(0, CANVAS_HEIGHT);
            
            // Draw segments across screen
            const step = 10;
            for(let x=0; x<=CANVAS_WIDTH + step; x+=step) {
                const wx = x + (cameraX * parallax);
                // Combine sine waves for jagged mountain look
                const n = Math.sin(wx * 0.003 * detail) * 100 + Math.sin(wx * 0.01 * detail) * 50 + Math.sin(wx * 0.05) * 10;
                const h = 100 + n * heightMod;
                ctx.lineTo(x, CANVAS_HEIGHT - yOffset - h);
            }
            ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.fill();
            
            // Neon Edge
            ctx.strokeStyle = color === '#1e1b4b' ? '#4338ca' : '#a855f7';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Layer 1 (Far, Darker, Slow)
        drawMtn('#1e1b4b', 0.1, 0.8, 50, 1.0); 
        // Layer 2 (Mid, Lighter, Faster)
        drawMtn('#4c1d95', 0.2, 0.5, 0, 1.5);  
        
        // Atmosphere Fog at bottom
        const fogGrad = ctx.createLinearGradient(0, CANVAS_HEIGHT - 200, 0, CANVAS_HEIGHT);
        fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
        fogGrad.addColorStop(1, 'rgba(34, 211, 238, 0.2)'); // Cyan fog
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, CANVAS_HEIGHT - 200, CANVAS_WIDTH, 200);
    }
    
    // Darken world during Super Ultimate Charge OR BEAM CLASH
    if (isDarkened) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
};

const drawWorldBorder = (ctx: CanvasRenderingContext2D, x: number, GROUND_Y: number) => {
    ctx.save();
    const time = Date.now();
    
    // Barrier Gradient
    const grad = ctx.createLinearGradient(x, 0, x, GROUND_Y);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.1)');
    grad.addColorStop(1, 'rgba(34, 211, 238, 0.3)');
    
    // Draw tall rectangle
    ctx.fillStyle = grad;
    ctx.fillRect(x - 5, 0, 10, GROUND_Y);
    
    // Glowing Line
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
    
    // Digital Hexagon Pattern near border
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
    ctx.lineWidth = 1;
    ctx.shadowBlur = 0;
    const hexSize = 30;
    for(let i=0; i<10; i++) {
        const yPos = (time * 0.05 + i * 60) % GROUND_Y;
        ctx.beginPath();
        for(let j=0; j<7; j++) {
            const angle = j * Math.PI / 3;
            const hx = x + Math.cos(angle) * hexSize;
            const hy = yPos + Math.sin(angle) * hexSize;
            if (j===0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
    }
    
    ctx.restore();
}

export const drawDojoFloor = (ctx: CanvasRenderingContext2D, GROUND_Y: number, cameraX: number) => {
    const padding = 200;
    const width = SCENE_WIDTH + (padding * 2);
    const startX = -padding;
    const time = Date.now();
    const FLOOR_DEPTH = 1000; // Draw deep enough to cover zoom out
    
    // 1. Floor Gradient (Glossy Neon Surface)
    const floorGradient = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + FLOOR_DEPTH);
    floorGradient.addColorStop(0, '#312e81'); // Indigo-900 (Top - Lighter)
    floorGradient.addColorStop(0.5, '#1e1b4b'); // Indigo-950 (Mid)
    floorGradient.addColorStop(1, '#020617');   // Black (Bottom)
    
    ctx.fillStyle = floorGradient;
    ctx.fillRect(startX, GROUND_Y, width, FLOOR_DEPTH);

    // 2. Neon Grid
    ctx.save();
    ctx.lineWidth = 2;
    
    // Vertical Lines (Perspective/Depth)
    const gridSize = 150;
    for (let x = -padding; x <= SCENE_WIDTH + padding; x += gridSize) {
        ctx.beginPath();
        // Faint Violet for vertical lines
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.2)'; 
        ctx.moveTo(x, GROUND_Y);
        ctx.lineTo(x, GROUND_Y + FLOOR_DEPTH);
        ctx.stroke();
        
        // Node dots at intersections
        for (let y = GROUND_Y; y < GROUND_Y + FLOOR_DEPTH; y += 50) {
             ctx.fillStyle = 'rgba(56, 189, 248, 0.4)'; // Cyan dots
             ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        }
    }
    
    // Horizontal Lines (Rows)
    for (let y = GROUND_Y; y < GROUND_Y + FLOOR_DEPTH; y += 50) {
        ctx.beginPath();
        // Faint Cyan for horizontal lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)'; 
        ctx.moveTo(startX, y);
        ctx.lineTo(SCENE_WIDTH + padding, y);
        ctx.stroke();
    }
    
    // 3. Dynamic "Active Panels" (Digital floor effect)
    // Randomly highlight grid cells
    ctx.fillStyle = 'rgba(167, 139, 250, 0.1)'; // Low opacity Purple
    ctx.shadowColor = '#a78bfa';
    ctx.shadowBlur = 10;
    
    for (let x = -padding; x <= SCENE_WIDTH + padding; x += gridSize) {
         // Create a deterministic but changing noise value
         const noise = Math.sin(x * 0.02 + time * 0.001);
         if (noise > 0.8) {
             // Light up a column strip or cell
             ctx.fillRect(x, GROUND_Y, gridSize, FLOOR_DEPTH);
         }
    }
    ctx.shadowBlur = 0;
    ctx.restore();

    // 4. Horizon Glow Line (Separates floor from background)
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 20;
    ctx.strokeStyle = '#67e8f9'; // Bright Cyan
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, GROUND_Y);
    ctx.lineTo(SCENE_WIDTH + padding, GROUND_Y);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Borders
    drawWorldBorder(ctx, 0, GROUND_Y);
    drawWorldBorder(ctx, SCENE_WIDTH, GROUND_Y);
};

export const drawCity = (
    ctx: CanvasRenderingContext2D, 
    buildings: CityBuilding[], 
    cameraX: number, 
    GROUND_Y: number
) => {
    // === CYBER CITY RENDER ===
    const camX = cameraX;
    
    buildings.forEach(b => {
        let parallax = 0;
        if (b.layer === 0) parallax = 0.8; // Far moves with cam mostly
        if (b.layer === 1) parallax = 0.5;
        if (b.layer === 2) parallax = 0.2;
        
        const drawX = b.x - (camX * parallax);
        const drawY = GROUND_Y - b.h;
        
        // Draw across expanded range
        if (drawX > -1000 && drawX < SCENE_WIDTH + 1000) {
            ctx.fillStyle = b.color;
            ctx.fillRect(drawX, drawY, b.w, b.h);
            
            // Windows
            if (b.lights.length > 0) {
                 const timeCycle = Math.floor(Date.now() / 500);
                 b.lights.forEach((l, i) => {
                     if ((i + timeCycle) % 5 !== 0) { // Random flickering
                         ctx.fillStyle = (i % 3 === 0) ? '#a855f7' : (i % 3 === 1 ? '#0ea5e9' : '#f43f5e'); // Purple, Blue, Red Neon
                         ctx.shadowBlur = 5;
                         ctx.shadowColor = ctx.fillStyle;
                         ctx.fillRect(drawX + l.x, drawY + l.y, l.w, l.h);
                         ctx.shadowBlur = 0;
                     }
                 });
            }
        }
    });
    
    // Floor (Concrete/Street)
    const padding = 200;
    const FLOOR_DEPTH = 1000;
    const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + FLOOR_DEPTH);
    floorGrad.addColorStop(0, '#1e293b');
    floorGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-padding, GROUND_Y, SCENE_WIDTH + (padding*2), FLOOR_DEPTH);
    
    // Street Perspective Lines
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    // Horizon point roughly center of viewport (adjusted by camX)
    const horizonX = CANVAS_WIDTH/2 + (camX * 0.8);
    
    // Draw lines relative to world X
    // We iterate enough to cover the scene width
    for(let x=-padding; x<SCENE_WIDTH + padding; x+=300) {
        ctx.moveTo(x - camX, GROUND_Y + FLOOR_DEPTH);
        ctx.lineTo(horizonX + (x/5), GROUND_Y);
    }
    ctx.stroke();
    
    // Neon Ground Strip
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#d946ef';
    ctx.strokeStyle = '#f0abfc';
    ctx.beginPath();
    ctx.moveTo(-padding, GROUND_Y);
    ctx.lineTo(SCENE_WIDTH + padding, GROUND_Y);
    ctx.stroke();
    ctx.restore();
    
    // Draw World Borders for City
    drawWorldBorder(ctx, 0, GROUND_Y);
    drawWorldBorder(ctx, SCENE_WIDTH, GROUND_Y);
};

export const drawBeamClash = (ctx: CanvasRenderingContext2D, clash: BeamClashState) => {
    const cx = clash.clashX;
    const cy = clash.clashY;
    const size = 60 + Math.sin(clash.timer * 0.3) * 10;
    
    ctx.save();
    ctx.translate(cx, cy);
    
    // 1. Core Energy (White hot center)
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // 2. Opposing Arcs (Visualizing the struggle)
    // P1 Side (Left/Cyan)
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.5, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineWidth = 15;
    ctx.strokeStyle = '#22d3ee'; // Cyan
    ctx.shadowColor = '#22d3ee';
    ctx.stroke();

    // P2 Side (Right/Red)
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.5, Math.PI * 1.5, Math.PI * 2.5);
    ctx.strokeStyle = '#ef4444'; // Red
    ctx.shadowColor = '#ef4444';
    ctx.stroke();

    // 3. Unstable Lightning/Jagged lines spinning
    const numBolts = 5;
    for (let i = 0; i < numBolts; i++) {
        ctx.save();
        ctx.rotate((Date.now() / 100) + (i * (Math.PI * 2 / numBolts)));
        ctx.beginPath();
        ctx.strokeStyle = Math.random() > 0.5 ? '#fff' : '#fbbf24'; // White or Electric Gold
        ctx.lineWidth = 3;
        ctx.shadowBlur = 10;
        ctx.moveTo(0, 0);
        
        // Draw a jagged line outward
        let lx = 0, ly = 0;
        for(let j=0; j<3; j++) {
            lx += Math.random() * 40 + 20;
            ly += (Math.random() - 0.5) * 40;
            ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        ctx.restore();
    }
    
    ctx.restore();

    // Render UI hint for mashing (SCREEN SPACE OVERLAY)
    // We reset the transform to draw relative to the viewport, ensuring visibility
    // irrespective of zoom or camera position.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); 

    const time = Date.now();
    // Intense pulse based on timer
    const pulse = 1 + Math.sin(time / 40) * 0.15; 
    
    // Random shake for tension
    const shakeX = (Math.random() - 0.5) * 4;
    const shakeY = (Math.random() - 0.5) * 4;

    ctx.font = "italic 900 32px 'Black Ops One', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const screenCX = CANVAS_WIDTH / 2;
    const screenCY = CANVAS_HEIGHT / 2;
    const textY = screenCY - 150; // Place above the center/action

    // P1 Hint (Left)
    ctx.save();
    ctx.translate(screenCX - 220 + shakeX, textY + shakeY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#22d3ee";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 20;
    ctx.fillText("连按 'U'", 0, 0);
    ctx.restore();

    // VS Indicator
    ctx.save();
    ctx.translate(screenCX, textY);
    ctx.font = "italic 700 16px 'Orbitron', sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.fillText("<<< 能量对冲 >>>", 0, 0);
    ctx.restore();
    
    // P2 Hint (Right)
    ctx.save();
    ctx.translate(screenCX + 220 + shakeX, textY + shakeY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = 20;
    ctx.fillText("连按 '4'", 0, 0);
    ctx.restore();

    ctx.restore();
};

export const drawCinematicVoid = (ctx: CanvasRenderingContext2D, timer: number, playerX: number, playerY: number) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(-CANVAS_WIDTH * 2, -CANVAS_HEIGHT * 2, CANVAS_WIDTH * 6, CANVAS_HEIGHT * 6); // Covers more area
    ctx.save();
    ctx.fillStyle = '#ffffff';
    const seed = Math.floor(Date.now() / 200); 
    for(let i=0; i<100; i++) {
        const rx = (Math.sin(i * seed) * CANVAS_WIDTH * 2) + CANVAS_WIDTH/2;
        const ry = (Math.cos(i * seed) * CANVAS_HEIGHT * 2) + CANVAS_HEIGHT/2;
        ctx.globalAlpha = Math.random();
        ctx.beginPath();
        ctx.arc(rx, ry, Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    const cx = playerX;
    const cy = playerY;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    for(let r=0; r<3; r++) {
        ctx.save();
        ctx.rotate((timer * 0.05) * (r % 2 === 0 ? 1 : -1));
        const size = 150 + (r * 50);
        ctx.beginPath();
        const segments = 3 + r;
        for(let j=0; j<=segments; j++) {
            const ang = (Math.PI * 2 / segments) * j;
            const px = Math.cos(ang) * size;
            const py = Math.sin(ang) * size;
            if (j===0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#8b5cf6'; 
        ctx.stroke();
        ctx.restore();
    }
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
};