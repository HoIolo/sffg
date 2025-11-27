
// Helper to convert hex to rgba
const hexToRgba = (hex: string, alpha: number) => {
    let c: any;
    if(/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)){
        c= hex.substring(1).split('');
        if(c.length== 3){
            c= [c[0], c[0], c[1], c[1], c[2], c[2]];
        }
        c= '0x'+c.join('');
        return 'rgba('+[(c>>16)&255, (c>>8)&255, c&255].join(',')+','+alpha+')';
    }
    return `rgba(255,255,255,${alpha})`;
}

export const drawBeam = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    direction: number,
    currentWidth: number,
    life: number,
    maxLife: number,
    isSuper: boolean,
    burstActive: boolean,
    burstTimer: number,
    overrideWidth: number | null
) => {
    const time = Date.now();

    // Fade Out Scaling Logic
    const fadeStart = 60; 
    let scale = 1;
    if (life < fadeStart) {
        scale = Math.max(0, life / fadeStart);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(direction === 1 ? 0 : Math.PI);
    ctx.globalCompositeOperation = 'lighter';

    const pulse = 1 + Math.sin(time / 50) * 0.05;

    // BURST MODE SCALING (HEAD)
    let burstHeadScale = 1;
    let flowDistance = 0;
    const BURST_MAX_BODY_MULT = 3.0; // How much the beam widens (3x)
    
    if (burstActive) {
        // Head grows over 10 frames
        const headGrowProgress = Math.min(1, burstTimer / 10);
        burstHeadScale = 1 + (headGrowProgress * 0.6); // 1.6x head size

        // Flow travels 100 pixels per frame (Faster flow)
        flowDistance = burstTimer * 100;
    }
    
    if (scale > 0.01) {
        // Core Sphere (Charge Point / Source at Hand)
        const totalHeadScale = scale * burstHeadScale;

        ctx.shadowBlur = (isSuper ? 60 : 40) * totalHeadScale;
        ctx.shadowColor = color;
        ctx.fillStyle = hexToRgba(color, isSuper ? 0.9 : 0.8); 
        ctx.beginPath();
        ctx.arc(0, 0, (isSuper? 90 : 70) * pulse * totalHeadScale, 0, Math.PI * 2);
        ctx.fill();

        // Inner Sphere (Brighter variant of color)
        ctx.shadowBlur = 20 * totalHeadScale;
        ctx.shadowColor = '#ffffff';
        ctx.fillStyle = hexToRgba(color, 0.5); // Semi-transparent colored center
        ctx.beginPath();
        ctx.arc(0, 0, (isSuper? 60 : 50) * pulse * totalHeadScale, 0, Math.PI * 2);
        ctx.fill();

        // White Core Sphere
        ctx.shadowBlur = 10 * totalHeadScale;
        ctx.shadowColor = 'white';
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, (isSuper? 35 : 35) * pulse * totalHeadScale, 0, Math.PI * 2);
        ctx.fill();
    }

    // --- BEAM BODY CALCULATION ---
    // Pre-calculate noise so all layers move together (Sync Jitter)
    const steps = 30; 
    // Use the actual current width (length of beam)
    const segmentLen = currentWidth / steps;
    const noiseData: number[] = [];
    
    // Base jitter intensity
    const baseJitter = isSuper ? 15 : 10;

    for(let i=0; i<=steps; i++) {
        const px = i * segmentLen + 30; 
        // Shared noise function
        const n = Math.sin((px * 0.05) - (time * 0.02)) * baseJitter * scale;
        noiseData.push(n);
    }

    // Helper to draw a blended beam layer
    const drawBeamLayer = (layerColor: string, thickness: number, blur: number, isCore: boolean) => {
        const scaledThickness = thickness * scale;
        if (scaledThickness < 1) return;

        ctx.shadowBlur = blur * scale;
        ctx.shadowColor = layerColor;
        
        if (isCore) {
            ctx.fillStyle = '#ffffff';
        } else {
            // Vertical Gradient for smooth blending
            // Scale gradient height if burst is active to fill the expanded geometry
            const gradHeight = scaledThickness * (burstActive ? BURST_MAX_BODY_MULT : 1.0);
            
            const grad = ctx.createLinearGradient(0, -gradHeight/2, 0, gradHeight/2);
            grad.addColorStop(0, 'rgba(0,0,0,0)'); // Fade edge
            grad.addColorStop(0.2, layerColor); // Color start
            grad.addColorStop(0.5, isCore ? '#ffffff' : hexToRgba(color, 0.2)); // Brighter center
            grad.addColorStop(0.8, layerColor); // Color end
            grad.addColorStop(1, 'rgba(0,0,0,0)'); // Fade edge
            ctx.fillStyle = grad;
        }
        
        ctx.beginPath();
        
        // Move start slightly forward (local X=30)
        ctx.moveTo(30, -scaledThickness/2 * burstHeadScale); // Start fits the head size

        // Top Edge
        for(let i=1; i<=steps; i++) {
            const px = i * segmentLen + 30;
            const noise = noiseData[i]; 
            const taper = (i === steps) ? 0 : 1;
            
            // BURST FLOW LOGIC
            let localBurstMult = 1;
            if (burstActive) {
                if (px < flowDistance) {
                    localBurstMult = BURST_MAX_BODY_MULT;
                } else if (px < flowDistance + 200) {
                    // Transition zone (bulge)
                    const t = (px - flowDistance) / 200;
                    localBurstMult = BURST_MAX_BODY_MULT - (t * (BURST_MAX_BODY_MULT - 1));
                }
            }

            // Add noise to y position
            ctx.lineTo(px, (-scaledThickness/2 * localBurstMult + noise) * taper);
        }

        // Bottom Edge
        for(let i=steps; i>=0; i--) {
            const px = i * segmentLen + 30;
            const noise = noiseData[i]; 
            const taper = (i === steps) ? 0 : 1;
            const widthPulse = Math.cos((px * 0.1) - (time * 0.05)) * (isSuper ? 10 : 5);
            
            // Recalculate burst mult for bottom edge
            let localBurstMult = 1;
            if (burstActive) {
                if (px < flowDistance) {
                    localBurstMult = BURST_MAX_BODY_MULT;
                } else if (px < flowDistance + 200) {
                    const t = (px - flowDistance) / 200;
                    localBurstMult = BURST_MAX_BODY_MULT - (t * (BURST_MAX_BODY_MULT - 1));
                }
            }

            ctx.lineTo(px, (scaledThickness/2 * localBurstMult + noise + widthPulse) * taper);
        }
        ctx.closePath();
        ctx.fill();
    };

    if (isSuper) {
            // Super Beam Layers (Synchronized & Blended)
            drawBeamLayer(hexToRgba(color, 0.4), 260, 40, false); 
            drawBeamLayer(hexToRgba(color, 0.6), 160, 30, false); 
            drawBeamLayer(hexToRgba(color, 0.8), 100, 20, false);
            drawBeamLayer('#ffffff', 50, 10, true);  
    } else {
            drawBeamLayer(hexToRgba(color, 0.5), 100, 20, false);
            drawBeamLayer(hexToRgba(color, 0.8), 60, 15, false);
            drawBeamLayer('#ffffff', 20, 10, true);
    }

    // Beam Head (At the tip)
    // ONLY DRAW HEAD IF NOT IN A CLASH (overrideWidth is null)
    if (currentWidth > 50 && scale > 0.1 && overrideWidth === null) {
        ctx.save();
        ctx.translate(currentWidth + 30, 0); 
        
        // Big Halo
        ctx.fillStyle = hexToRgba(color, 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, (isSuper? 150 : 90) * pulse * scale, 0, Math.PI * 2);
        ctx.fill();

        // White Center
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 30 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, (isSuper? 80 : 40) * scale, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    // Electrical Spirals
    if (scale > 0.1) {
        ctx.shadowBlur = (isSuper? 20 : 10) * scale;
        ctx.shadowColor = color; 
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (isSuper? 8 : 4) * scale;
        ctx.globalAlpha = 0.8 * scale;
        
        ctx.beginPath();
        const spiralFreq = 0.015;
        const spiralSpeed = time * 0.05;
        const spiralWidth = (isSuper? 140 : 80) * scale;
        
        // Calculate Multiplier to make spiral HUG the beam.
        const spiralMaxMult = isSuper ? 2.8 : 1.9;

        for (let x = 30; x < currentWidth + 30; x += 20) {
            // Taper spiral at end
            let taper = 1;
            if (x > currentWidth - 100) taper = (currentWidth + 30 - x) / 130;
            
            let localBurstMult = 1;
            if (burstActive) {
                if (x < flowDistance) {
                    localBurstMult = spiralMaxMult;
                } else if (x < flowDistance + 200) {
                    // Transition
                    const t = (x - flowDistance) / 200;
                    localBurstMult = spiralMaxMult - (t * (spiralMaxMult - 1));
                }
            }

            const yOffset = Math.sin(x * spiralFreq - spiralSpeed) * spiralWidth * taper * localBurstMult;
            if (x===30) ctx.moveTo(x, yOffset);
            else ctx.lineTo(x, yOffset);
        }
        ctx.stroke();

        ctx.beginPath();
        for (let x = 30; x < currentWidth + 30; x += 20) {
                let taper = 1;
            if (x > currentWidth - 100) taper = (currentWidth + 30 - x) / 130;
            
            let localBurstMult = 1;
            if (burstActive) {
                if (x < flowDistance) {
                    localBurstMult = spiralMaxMult;
                } else if (x < flowDistance + 200) {
                    const t = (x - flowDistance) / 200;
                    localBurstMult = spiralMaxMult - (t * (spiralMaxMult - 1));
                }
            }

            const yOffset = Math.sin(x * spiralFreq - spiralSpeed + Math.PI) * spiralWidth * taper * localBurstMult;
            if (x===30) ctx.moveTo(x, yOffset);
            else ctx.lineTo(x, yOffset);
        }
        ctx.stroke();
        
        if (isSuper) {
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 3 * scale;
                ctx.beginPath();
                for (let x = 30; x < currentWidth + 30; x += 30) {
                    const j = (Math.random()-0.5) * 100 * scale;
                    if (x===30) ctx.moveTo(x, j);
                    else ctx.lineTo(x, j);
                }
                ctx.stroke();
        }
    }

    ctx.restore();
};
