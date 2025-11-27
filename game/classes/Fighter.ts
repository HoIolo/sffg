
import { FighterState } from "../../types";
import { GRAVITY, GROUND_Y, FRICTION, SCENE_WIDTH } from "../constants";
import { playSound } from "../SoundManager";

export class Fighter {
  position: { x: number; y: number };
  velocity: { x: number; y: number };
  height: number = 150;
  width: number = 50; 
  color: string;
  isPlayer: boolean;
  health: number = 300; 
  energy: number = 100; 
  state: FighterState = FighterState.IDLE;
  direction: number = 1; 
  attackBox: { position: { x: number; y: number }, width: number, height: number } = {
    position: { x: 0, y: 0 }, width: 100, height: 50
  };
  isAttacking: boolean = false;
  frames: number = 0;
  
  comboStep: number = 0;
  lastAttackTime: number = 0;
  hasHit: boolean = false;
  currentDamage: number = 0;
  currentKnockback: {x: number, y: number} = {x: 0, y: 0};
  
  skillStep: number = 0; 
  chargeFrames: number = 0; 
  chargeLevel: number = 0; // 1, 2, or 3
  
  hitType: number = 0; 
  hitStun: number = 0; 
  recoilFrames: number = 0; 

  isGrounded: boolean = true; 

  canJump: boolean = true;
  jumpCount: number = 0; // Tracks number of jumps (0 = grounded, 1 = first jump, 2 = double jump)
  jumpLock: boolean = false; // Prevents holding key from triggering rapid jumps
  
  skill1Cooldown: number = 0;
  skill2Cooldown: number = 0;
  ultimateCooldown: number = 0;
  dodgeCooldown: number = 0;
  
  // New property for external aura control (e.g. Beam Clash Burst)
  forceAura: boolean = false;

  // New property for smooth rotation
  rotation: number = 0;

  constructor(x: number, y: number, color: string, isPlayer: boolean) {
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.color = color;
    this.isPlayer = isPlayer;
    this.direction = isPlayer ? 1 : -1;
  }

  // Helper to draw the fighter as a "Clone" at a specific position
  // Used for Afterimage effects during Phantom Ultimate
  drawPhantomClone(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number) {
      ctx.save();
      ctx.translate(x, y); // Translate to clone position
      
      const drawColor = 'rgba(100, 200, 255, 0.5)'; // Ghostly blue
      ctx.fillStyle = drawColor;
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      const cx = this.width / 2;
      const cy = 0;
      
      // Attack Pose (Punching)
      const shoulderX = cx;
      const shoulderY = cy + 25;
      const hipX = cx;
      const hipY = cy + 75;
      
      // Head
      ctx.beginPath();
      ctx.arc(cx, cy + 20, 12, 0, Math.PI * 2); 
      ctx.fill();
      
      // Body
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY + 12); 
      ctx.lineTo(hipX, hipY); 
      
      // Legs (Lunging)
      const drawLimb = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
      };
      drawLimb(hipX, hipY, hipX - (dir*20), hipY + 30, hipX - (dir*40), hipY + 60);
      drawLimb(hipX, hipY, hipX + (dir*30), hipY + 30, hipX + (dir*50), hipY + 60);
      
      // Arms (Punch)
      drawLimb(shoulderX, shoulderY, shoulderX - (dir*10), shoulderY + 20, shoulderX - (dir*20), shoulderY + 40); // Back arm
      drawLimb(shoulderX, shoulderY, shoulderX + (dir*30), shoulderY, shoulderX + (dir*60), shoulderY + 5); // Punch arm

      ctx.stroke();
      ctx.restore();
  }

  draw(ctx: CanvasRenderingContext2D) {
    let drawColor = this.color;
    if (this.state === FighterState.HIT) drawColor = '#ffffff'; 
    if (this.state === FighterState.ULTIMATE) drawColor = '#fbbf24'; 
    if (this.state === FighterState.SUPER_ULTIMATE) drawColor = '#3b82f6'; 
    if (this.state === FighterState.SKILL_2) drawColor = '#3b82f6'; 
    if (this.state === FighterState.SKILL_1_CHARGE || this.state === FighterState.SKILL_1) drawColor = '#60a5fa';
    if (this.state === FighterState.PHANTOM_ULTIMATE) drawColor = '#a855f7'; // Purple
    
    // Dodge visual
    if (this.state === FighterState.DODGE) {
        ctx.globalAlpha = 0.5;
        drawColor = '#94a3b8'; 
    }
    
    // Block visual
    if (this.state === FighterState.BLOCK) {
        drawColor = '#475569'; 
    }

    // PHANTOM ULTIMATE VISUALS
    if (this.state === FighterState.PHANTOM_ULTIMATE && this.frames < 20) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = drawColor;
        ctx.translate(this.position.x - (this.direction * 30), this.position.y);
        ctx.fillRect(0, 0, this.width, this.height); 
        ctx.restore();
    }
    
    ctx.save();
    ctx.fillStyle = drawColor;
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = 10; 
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (this.state === FighterState.ULTIMATE || this.state === FighterState.SUPER_ULTIMATE || (this.state === FighterState.SKILL_2 && this.skillStep > 0) || this.state === FighterState.SKILL_1_CHARGE || this.state === FighterState.PHANTOM_ULTIMATE) {
        ctx.shadowColor = (this.state === FighterState.ULTIMATE) ? '#fbbf24' : '#22d3ee'; 
        if (this.state === FighterState.PHANTOM_ULTIMATE) ctx.shadowColor = '#d8b4fe';
        ctx.shadowBlur = (this.state === FighterState.SUPER_ULTIMATE || this.state === FighterState.PHANTOM_ULTIMATE) ? 50 : 30;
    }
    
    if (this.state === FighterState.BLOCK) {
        ctx.shadowColor = '#60a5fa'; 
        ctx.shadowBlur = 10;
    }

    const cx = this.position.x + this.width / 2;
    const cy = this.position.y;

    // --- AURA RENDERING ---
    const showAura = (this.state === FighterState.SKILL_1_CHARGE && this.chargeFrames > 30) || 
                     (this.state === FighterState.SUPER_ULTIMATE && this.frames > 60 && this.frames < 180) ||
                     this.forceAura;

    if (showAura) {
        const isSuper = this.state === FighterState.SUPER_ULTIMATE || this.forceAura;
        let intensity = 0;
        let alphaFade = 0;
        let offsetFrame = 0;

        if (this.forceAura) {
             intensity = 3.0;
             alphaFade = 1.0;
             offsetFrame = 0;
        } else {
             const currentFrame = isSuper ? this.frames : this.chargeFrames;
             offsetFrame = isSuper ? 60 : 30; 
             intensity = Math.min(isSuper ? 3.0 : 1.5, (currentFrame - offsetFrame) / 40);
             alphaFade = Math.min(1, (currentFrame - offsetFrame) / 10);
        }

        const time = Date.now();
        
        ctx.save();
        ctx.translate(cx, this.position.y + this.height); 
        ctx.globalCompositeOperation = 'lighter';

        const layers = [
            { color: '#cffafe', width: 6, alpha: 0.8, offset: 0 }, 
            { color: '#22d3ee', width: 4, alpha: 0.8, offset: 10 }, 
            { color: isSuper ? '#2563eb' : '#1d4ed8', width: isSuper ? 6 : 2, alpha: 0.6, offset: 20 }  
        ];

        layers.forEach((layer, l) => {
            ctx.strokeStyle = layer.color;
            ctx.lineWidth = layer.width;
            ctx.globalAlpha = layer.alpha * alphaFade; 
            ctx.beginPath();
            const auraW = (isSuper ? 80 : 50) + layer.offset + (intensity * 10);
            const auraH = (isSuper ? 180 : 140) + layer.offset + (intensity * 20); 
            const verticalH = auraH * 0.4; 
            const domeH = auraH * 0.6;     
            ctx.moveTo(-auraW, 0); 
            ctx.lineTo(-auraW, -verticalH);
            const points = 16;
            for (let j = 0; j <= points; j++) {
                const t = j / points; 
                const angle = Math.PI + (t * Math.PI); 
                const isTip = j % 2 === 0;
                const spikeLen = isTip ? (isSuper? 25: 15) : (isSuper? -10: -5);
                const noise = Math.sin((time / 40) + j) * 5; 
                const rOffset = spikeLen + noise;
                const px = Math.cos(angle) * (auraW + rOffset);
                const py = -verticalH + Math.sin(angle) * (domeH + rOffset);
                ctx.lineTo(px, py);
            }
            ctx.lineTo(auraW, 0); 
            ctx.stroke(); 
        });
        ctx.restore();
    }

    let bounceY = 0;
    let breathe = 0;
    let bodyTilt = 0;
    let yOffset = 0; 
    
    // Determine if we should be rendering the rotating rolling animation
    // Using the same logic as Update to ensure sync
    const isRolling = (this.state === FighterState.JUMP || this.state === FighterState.FALL) && 
                      this.jumpCount >= 2;

    if (isRolling) {
        ctx.save(); 
        const centerX = this.position.x + this.width / 2;
        const centerY = this.position.y + this.height / 2;
        ctx.translate(centerX, centerY);
        
        // Use physics-based rotation accumulator
        // direction decides spin direction (1 = clockwise for right facing, -1 = counter-clockwise for left facing)
        ctx.rotate(this.rotation * this.direction);
        
        // Draw Motion Trail (Spin Blur)
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, 0.15)`;
        ctx.lineWidth = 4;
        ctx.stroke();
        
        // Speed lines
        const time = Date.now();
        ctx.beginPath();
        const startAng = (time / 100) % (Math.PI*2);
        ctx.arc(0, 0, 60, startAng, startAng + 1.0);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.translate(-centerX, -centerY);
    }

    if (this.state === FighterState.IDLE) {
        bounceY = Math.sin(Date.now() / 150) * 2; 
        breathe = Math.sin(Date.now() / 300) * 1.5;
    } else if (this.state === FighterState.RUN) {
        bodyTilt = this.direction * 15;
        bounceY = Math.abs(Math.sin(Date.now() / 70)) * 5; 
    } else if (this.state === FighterState.ATTACK) {
        const currentAnim = (this.comboStep + 3) % 4;
        if (currentAnim === 1) { 
             yOffset = 35; 
             bodyTilt = this.direction * 10;
        }
    } else if (this.state === FighterState.SKILL_1_CHARGE) {
        yOffset = 20; 
        bodyTilt = -this.direction * 10;
        const intensity = Math.min(5, this.chargeFrames / 60);
        bounceY = (Math.random() - 0.5) * intensity; 
    } else if (this.state === FighterState.SUPER_ULTIMATE) {
        yOffset = 30; 
        if (this.frames > 60 && this.frames < 180) {
            bounceY = (Math.random() - 0.5) * 5;
        }
    } else if (this.state === FighterState.BLOCK) {
        bodyTilt = 0; 
        yOffset = 0; 
    } else if (this.state === FighterState.DODGE) {
        bodyTilt = this.direction * 30; 
        yOffset = 10;
    }

    if (this.state === FighterState.HIT) {
        if (this.hitType === 0) { 
            bodyTilt = -this.direction * 10;
        } else if (this.hitType === 1) { 
            bodyTilt = -this.direction * 45; 
            bounceY = 20; 
        } else if (this.hitType === 2) { 
            bodyTilt = this.direction * 30; 
        } else if (this.hitType === 4) { 
             bodyTilt = -90 * this.direction; 
             yOffset = 60;
        }
    }
    
    // PHANTOM ULTIMATE DASH LEAN
    if (this.state === FighterState.PHANTOM_ULTIMATE && this.frames < 20) {
        bodyTilt = this.direction * 45;
        yOffset = 10;
    }
    
    // Override tilt/offset if rolling to keep spine centered
    if (isRolling) {
        bodyTilt = 0;
        yOffset = 0;
        bounceY = 0;
    }

    const headY = cy + 20 + bounceY + yOffset; 
    const headX = cx + (bodyTilt * 0.5); 

    ctx.beginPath();
    ctx.arc(headX, headY, 12, 0, Math.PI * 2); 
    ctx.fill();

    const neckY = headY + 12; 
    const shoulderY = neckY + 5;
    const shoulderX = cx + (bodyTilt * 0.3); 
    const hipY = shoulderY + 50; 
    const hipX = cx; 

    ctx.beginPath();
    ctx.moveTo(shoulderX, neckY); 
    ctx.lineTo(hipX, hipY); 
    ctx.stroke();

    ctx.beginPath();

    const drawLimb = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
    };

    const dir = this.direction;

    // --- DRAW LIMBS BASED ON STATE ---

    if (this.state === FighterState.PHANTOM_ULTIMATE && this.frames >= 140) {
         if (this.frames < 20) {
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY + 20, shoulderX - (dir*40), shoulderY + 10);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir*20), shoulderY + 20, shoulderX + (dir*40), shoulderY + 10);
            drawLimb(hipX, hipY, hipX - (dir*20), hipY + 30, hipX - (dir*40), hipY + 50);
            drawLimb(hipX, hipY, hipX + (dir*20), hipY + 30, hipX + (dir*40), hipY + 50);
         } else {
            drawLimb(hipX, hipY, hipX - (dir*10), hipY + 30, hipX - (dir*15), hipY + 60); 
            drawLimb(hipX, hipY, hipX + (dir*10), hipY + 30, hipX + (dir*15), hipY + 60);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir*15), shoulderY + 20, shoulderX + (dir*20), shoulderY + 45);
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY + 20, hipX + (dir*10), hipY - 5);
         }
    } 
    else if (this.state === FighterState.SKILL_1_CHARGE) {
        let handX, handY, elbowX, elbowY;
        const startHandX = shoulderX + (dir * 40);
        const startHandY = shoulderY - 10;
        const startElbowX = shoulderX + (dir * 20);
        const startElbowY = shoulderY;
        const endHandX = hipX - (dir * 35);
        const endHandY = hipY;
        const endElbowX = shoulderX - (dir * 15);
        const endElbowY = shoulderY + 10;
        const lerp = (start: number, end: number, amt: number) => (1 - amt) * start + amt * end;

        if (this.chargeFrames < 20) {
             handX = startHandX; handY = startHandY; elbowX = startElbowX; elbowY = startElbowY;
        } else if (this.chargeFrames >= 20 && this.chargeFrames < 40) {
             const t = (this.chargeFrames - 20) / 20; 
             handX = lerp(startHandX, endHandX, t); handY = lerp(startHandY, endHandY, t);
             elbowX = lerp(startElbowX, endElbowX, t); elbowY = lerp(startElbowY, endElbowY, t);
        } else {
             handX = endHandX; handY = endHandY; elbowX = endElbowX; elbowY = endElbowY;
        }

        drawLimb(hipX, hipY, hipX - (dir * 35), hipY + 20, hipX - (dir * 50), hipY + 40); 
        drawLimb(hipX, hipY, hipX + (dir * 35), hipY + 20, hipX + (dir * 50), hipY + 40); 
        drawLimb(shoulderX, shoulderY, elbowX, elbowY, handX, handY); 
        drawLimb(shoulderX, shoulderY, elbowX + (dir*5), elbowY + 5, handX, handY + 5); 
        ctx.stroke(); 

        const maxCharge = 300;
        const progress = Math.min(this.chargeFrames, maxCharge) / maxCharge; 
        const baseRadius = 10 + (progress * 50); 
        const pulse = 1 + Math.sin(Date.now() / 50) * 0.1;
        const jitter = (this.chargeFrames > 40 && progress > 0.6) ? (Math.random() - 0.5) * 4 : 0;
        const centerX = handX + jitter;
        const centerY = handY + jitter;

        if (this.chargeFrames > 30) {
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(Date.now() / 400); 
            const rayCount = 8 + Math.floor(progress * 8); 
            for (let i = 0; i < rayCount; i++) {
                ctx.save();
                ctx.rotate((Math.PI * 2 / rayCount) * i);
                const rayLen = baseRadius * (1.5 + Math.random() * 0.5 + progress); 
                const rayWidth = baseRadius * 0.4 * (1 - progress * 0.3); 
                ctx.fillStyle = `rgba(34, 211, 238, ${0.4 + progress * 0.6})`;
                ctx.shadowColor = '#06b6d4';
                ctx.shadowBlur = 10 * progress;
                ctx.beginPath();
                ctx.moveTo(0, -rayWidth / 2);
                ctx.lineTo(rayLen, 0);       
                ctx.lineTo(0, rayWidth / 2);  
                ctx.fill();
                ctx.restore();
            }
            ctx.restore();
        }

        ctx.fillStyle = '#0ea5e9';
        ctx.shadowColor = '#3b82f6'; 
        ctx.shadowBlur = 20 + (progress * 50); 
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 1.1 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath(); 
        ctx.shadowBlur = 0;
        ctx.strokeStyle = drawColor;

    } else if (this.state === FighterState.SUPER_ULTIMATE) {
        drawLimb(hipX, hipY, hipX - (dir * 30), hipY + 10, hipX - (dir * 45), hipY + 50); 
        drawLimb(hipX, hipY, hipX + (dir * 30), hipY + 10, hipX + (dir * 45), hipY + 50); 

        if (this.frames < 30) {
            const handX = shoulderX + (dir * 40);
            const handY = shoulderY - 10;
            drawLimb(shoulderX, shoulderY, shoulderX + (dir * 20), shoulderY, handX, handY - 10);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir * 20), shoulderY + 5, handX, handY + 10);

        } else if (this.frames >= 30 && this.frames < 60) {
            const t = (this.frames - 30) / 30; 
            const startElbowX = shoulderX + (dir * 20); const startElbowY = shoulderY;
            const startHandX = shoulderX + (dir * 40); const startHandY = shoulderY - 10;
            const endElbowX = shoulderX - (dir * 15); const endElbowY = shoulderY + 10;
            const endHandX = hipX - (dir * 30); const endHandY = hipY - 10;
            const lerp = (start: number, end: number, amt: number) => (1 - amt) * start + amt * end;
            const currentElbowX = lerp(startElbowX, endElbowX, t); const currentElbowY = lerp(startElbowY, endElbowY, t);
            const currentHandX = lerp(startHandX, endHandX, t); const currentHandY = lerp(startHandY, endHandY, t);
            drawLimb(shoulderX, shoulderY, currentElbowX, currentElbowY, currentHandX, currentHandY);
            drawLimb(shoulderX, shoulderY, currentElbowX + (dir*5), currentElbowY + 5, currentHandX, currentHandY + 10);

        } else if (this.frames >= 60 && this.frames < 180) {
            const handX = hipX - (dir * 30); const handY = hipY - 10;
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*15), shoulderY + 10, handX, handY); 
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*10), shoulderY + 15, handX, handY + 10); 
            ctx.stroke(); 

            const progress = (this.frames - 60) / 120; 
            const baseRadius = 10 + (progress * 40); 
            const pulse = 1 + Math.sin(Date.now() / 30) * 0.1;
            const jitter = (Math.random() - 0.5) * 5;
            const centerX = handX + jitter;
            const centerY = handY + jitter;

            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(Date.now() / 200); 
            const rayCount = 16; 
            for (let i = 0; i < rayCount; i++) {
                ctx.save();
                ctx.rotate((Math.PI * 2 / rayCount) * i);
                const rayLen = baseRadius * (2.0 + Math.random()); 
                ctx.fillStyle = `rgba(147, 197, 253, ${0.6 + Math.random()*0.4})`;
                ctx.shadowColor = '#2563eb';
                ctx.shadowBlur = 20;
                ctx.beginPath();
                ctx.moveTo(0, -8);
                ctx.lineTo(rayLen, 0);       
                ctx.lineTo(0, 8);
                ctx.fill();
                ctx.restore();
            }
            ctx.restore();
            ctx.fillStyle = '#3b82f6';
            ctx.shadowColor = '#1d4ed8'; 
            ctx.shadowBlur = 30 * pulse; 
            ctx.beginPath();
            ctx.arc(centerX, centerY, baseRadius * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(centerX, centerY, baseRadius * 0.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath(); 
            ctx.strokeStyle = drawColor;

        } else {
            const handX = shoulderX + (dir * 60); const handY = shoulderY;
            drawLimb(shoulderX, shoulderY, shoulderX + (dir * 30), shoulderY - 5, handX, handY - 5);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir * 30), shoulderY + 5, handX, handY + 5);
        }

    } else if (this.state === FighterState.BLOCK) {
        drawLimb(hipX, hipY, hipX - (dir*10), hipY + 30, hipX - (dir*20), hipY + 60);
        drawLimb(hipX, hipY, hipX + (dir*15), hipY + 30, hipX + (dir*25), hipY + 60);
        drawLimb(shoulderX, shoulderY, shoulderX - (dir * 15), shoulderY + 22, shoulderX + (dir * 12), shoulderY + 12);
        drawLimb(shoulderX, shoulderY, shoulderX + (dir * 15), shoulderY + 22, shoulderX - (dir * 12), shoulderY + 12);
        
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = '#38bdf8'; 
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0ea5e9';
        ctx.beginPath();
        const shieldX = shoulderX; 
        const shieldY = shoulderY + 15;
        const size = 35;
        for (let i = 0; i < 6; i++) {
            const angle = i * Math.PI / 3;
            const px = shieldX + size * Math.cos(angle);
            const py = shieldY + size * 0.8 * Math.sin(angle); 
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
        ctx.fill();
        ctx.restore();
        
        ctx.beginPath();

    } else if (this.state === FighterState.DODGE) {
        drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY, shoulderX - (dir*40), shoulderY - 10); 
        drawLimb(shoulderX, shoulderY, shoulderX - (dir*15), shoulderY + 5, shoulderX - (dir*30), shoulderY + 10); 
        drawLimb(hipX, hipY, hipX - (dir*10), hipY + 20, hipX - (dir*30), hipY + 50); 
        drawLimb(hipX, hipY, hipX + (dir*10), hipY + 20, hipX + (dir*20), hipY + 40); 

    } else if (isRolling) {
        // TIGHT TUCKED POSE for rolling
        // Knees brought high to chest
        drawLimb(hipX, hipY, hipX + (dir*20), hipY - 15, hipX + (dir*10), hipY + 5); // Leg 1
        drawLimb(hipX, hipY, hipX + (dir*25), hipY - 20, hipX + (dir*15), hipY + 0); // Leg 2
        
        // Arms tight around knees
        drawLimb(shoulderX, shoulderY, shoulderX + (dir*15), shoulderY + 10, shoulderX + (dir*25), shoulderY + 5); // Arm 1
        drawLimb(shoulderX, shoulderY, shoulderX + (dir*10), shoulderY + 15, shoulderX + (dir*20), shoulderY + 10); // Arm 2
    
    } else if (this.state === FighterState.IDLE) {
        drawLimb(shoulderX, shoulderY, shoulderX - (dir*15), shoulderY + 25 + breathe, shoulderX + (dir*5), shoulderY + 15 + breathe); 
        drawLimb(shoulderX, shoulderY, shoulderX + (dir*15), shoulderY + 25 - breathe, shoulderX + (dir*25), shoulderY + 15 - breathe); 
        drawLimb(hipX, hipY, hipX - (dir*10), hipY + 30, hipX - (dir*20), hipY + 60);
        drawLimb(hipX, hipY, hipX + (dir*15), hipY + 30, hipX + (dir*25), hipY + 60);
    
    } else if (this.state === FighterState.RUN) {
        const time = Date.now() / 70; 
        const leg1X = Math.sin(time) * 25 * dir;
        const leg1Y = Math.cos(time) * 10;
        const leg1Lift = Math.sin(time) > 0 ? 20 : 0;
        const leg2X = Math.sin(time + Math.PI) * 25 * dir;
        const leg2Y = Math.cos(time + Math.PI) * 10;
        const leg2Lift = Math.sin(time + Math.PI) > 0 ? 20 : 0;
        const arm1X = Math.sin(time + Math.PI) * 20 * dir;
        const arm2X = Math.sin(time) * 20 * dir;
        drawLimb(shoulderX, shoulderY, shoulderX + arm1X, shoulderY + 15, shoulderX + arm1X + (10*dir), shoulderY + 35);
        drawLimb(shoulderX, shoulderY, shoulderX + arm2X, shoulderY + 15, shoulderX + arm2X + (10*dir), shoulderY + 35);
        drawLimb(hipX, hipY, hipX + leg1X*0.5, hipY + 30 - leg1Lift, hipX + leg1X, hipY + 60 + leg1Y);
        drawLimb(hipX, hipY, hipX + leg2X*0.5, hipY + 30 - leg2Lift, hipX + leg2X, hipY + 60 + leg2Y);

    } else if (this.state === FighterState.ATTACK) {
        const currentAnim = (this.comboStep + 3) % 4;
        if (currentAnim === 0) { 
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*10), shoulderY + 10, shoulderX + (dir*40), shoulderY + 5); 
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY + 20, shoulderX - (dir*10), shoulderY + 40);
            drawLimb(hipX, hipY, hipX - (dir*30), hipY + 30, hipX - (dir*40), hipY + 60);
            drawLimb(hipX, hipY, hipX + (dir*30), hipY + 30, hipX + (dir*40), hipY + 60);
        } else if (currentAnim === 1) {
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*30), shoulderY, shoulderX - (dir*40), shoulderY + 20);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir*10), shoulderY + 10, shoulderX + (dir*20), shoulderY + 30);
            drawLimb(hipX, hipY, hipX - (dir*10), hipY + 10, hipX - (dir*10), hipY + 20); 
            ctx.moveTo(hipX, hipY); ctx.lineTo(hipX + (dir*35), hipY + 5); ctx.lineTo(hipX + (dir*70), hipY + 5); 
        } else if (currentAnim === 2) {
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY + 20, shoulderX - (dir*30), shoulderY + 40);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir*20), shoulderY + 20, shoulderX + (dir*30), shoulderY + 40);
            drawLimb(hipX, hipY, hipX - (dir*10), hipY + 30, hipX - (dir*15), hipY + 60);
            drawLimb(hipX, hipY, hipX + (dir*10), hipY - 20, hipX + (dir*40), hipY + 10); 
        } else {
            drawLimb(shoulderX, shoulderY, shoulderX + (dir*40), shoulderY, shoulderX + (dir*80), shoulderY); 
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*30), shoulderY - 10, shoulderX - (dir*50), shoulderY - 20);
            drawLimb(hipX, hipY, hipX - (dir*50), hipY + 20, hipX - (dir*70), hipY + 40);
            drawLimb(hipX, hipY, hipX + (dir*30), hipY + 10, hipX + (dir*50), hipY + 50);
        }

    } else if (this.state === FighterState.SKILL_2) {
        if (this.skillStep === 0) {
            const kickHipX = hipX - (dir * 10); const kickHipY = hipY - 20;
            drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY + 10, shoulderX - (dir*30), shoulderY + 30);
            drawLimb(shoulderX, shoulderY, shoulderX + (dir*10), shoulderY + 20, shoulderX + (dir*20), shoulderY + 40);
            drawLimb(hipX, hipY, hipX - (dir*10), hipY + 20, hipX - (dir*10), hipY + 40);
            drawLimb(kickHipX, kickHipY, kickHipX + (dir*10), kickHipY - 40, kickHipX + (dir*15), kickHipY - 90); 
        } else if (this.skillStep === 4) {
             const slamShoulderY = shoulderY + 20; const slamHipY = hipY - 10;
             drawLimb(shoulderX, slamShoulderY, shoulderX - (dir*20), slamShoulderY - 20, shoulderX - (dir*40), slamShoulderY - 40); 
             drawLimb(shoulderX, slamShoulderY, shoulderX + (dir*20), slamShoulderY - 20, shoulderX + (dir*40), slamShoulderY - 40);
             drawLimb(hipX, slamHipY, hipX - (dir*20), slamHipY + 10, hipX - (dir*20), slamHipY + 30); 
             drawLimb(hipX, slamHipY, hipX + (dir*10), slamHipY + 10, hipX + (dir*10), slamHipY + 80); 
        } else {
             const rnd = Math.sin(Date.now());
             drawLimb(shoulderX, shoulderY, shoulderX + (rnd*40), shoulderY + (rnd*10), shoulderX + (dir*50), shoulderY + 30);
             drawLimb(shoulderX, shoulderY, shoulderX - (rnd*30), shoulderY - 10, shoulderX - (dir*40), shoulderY + 20);
             drawLimb(hipX, hipY, hipX - (dir*30), hipY - 10, hipX - (dir*20), hipY + 20); 
             drawLimb(hipX, hipY, hipX + (dir*20), hipY + 10, hipX + (dir*40), hipY + 20); 
        }

    } else if (this.state === FighterState.ULTIMATE) {
        drawLimb(shoulderX, shoulderY, shoulderX - (dir*20), shoulderY - 40, shoulderX - (dir*10), shoulderY - 80); 
        drawLimb(shoulderX, shoulderY, shoulderX + (dir*20), shoulderY - 40, shoulderX + (dir*10), shoulderY - 80);
        drawLimb(hipX, hipY, hipX - (dir*20), hipY + 30, hipX - (dir*30), hipY + 60); 
        drawLimb(hipX, hipY, hipX + (dir*20), hipY + 30, hipX + (dir*30), hipY + 60); 

    } else if (this.state === FighterState.SKILL_1) {
        // Firing pose (Forward thrust)
        const handX = shoulderX + (dir * 60); 
        const handY = shoulderY;
        drawLimb(shoulderX, shoulderY, shoulderX + (dir * 30), shoulderY - 5, handX, handY - 5);
        drawLimb(shoulderX, shoulderY, shoulderX + (dir * 30), shoulderY + 5, handX, handY + 5);
        drawLimb(hipX, hipY, hipX - (dir*30), hipY + 30, hipX - (dir*40), hipY + 60); 
        drawLimb(hipX, hipY, hipX + (dir*30), hipY + 30, hipX + (dir*40), hipY + 60); 

    } else {
        // Default jump/fall pose if not rolling
        drawLimb(shoulderX, shoulderY, shoulderX - (dir*15), shoulderY + 25, shoulderX + (dir*5), shoulderY + 15); 
        drawLimb(shoulderX, shoulderY, shoulderX + (dir*15), shoulderY + 25, shoulderX + (dir*25), shoulderY + 15); 
        drawLimb(hipX, hipY, hipX - (dir*10), hipY + 30, hipX - (dir*20), hipY + 60);
        drawLimb(hipX, hipY, hipX + (dir*15), hipY + 30, hipX + (dir*25), hipY + 60);
    }
    
    ctx.stroke();
    
    if (this.state === FighterState.DODGE) {
        ctx.globalAlpha = 1.0;
    }
    
    // Restore rotation context for Rolling
    if (isRolling) {
        ctx.restore();
    }

    ctx.restore();
  }

  update(): string | null {
    this.frames++;
    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;
    
    // Check if we should be rolling
    const isRolling = (this.state === FighterState.JUMP || this.state === FighterState.FALL) && 
                      this.jumpCount >= 2;
    
    if (isRolling) {
        this.rotation += 0.35; // Accumulate rotation
    } else {
        this.rotation = 0; // Reset
    }

    // Use SCENE_WIDTH for boundaries
    if (this.position.x < 0) { this.position.x = 0; this.velocity.x = 0; } 
    else if (this.position.x + this.width > SCENE_WIDTH) { this.position.x = SCENE_WIDTH - this.width; this.velocity.x = 0; }

    let landEvent = null;
    if (this.position.y + this.height + this.velocity.y >= GROUND_Y) {
      this.velocity.y = 0;
      this.position.y = GROUND_Y - this.height;
      if (!this.isGrounded) { landEvent = 'land'; }
      this.isGrounded = true;
      this.jumpCount = 0; // Reset jumps on landing
    } else {
      this.velocity.y += GRAVITY;
      this.isGrounded = false;
    }

    if (this.isGrounded && this.state !== FighterState.RUN && this.state !== FighterState.SKILL_2 && this.state !== FighterState.DODGE && this.state !== FighterState.BLOCK && this.state !== FighterState.PHANTOM_ULTIMATE) {
       this.velocity.x *= FRICTION;
       if (Math.abs(this.velocity.x) < 0.1) this.velocity.x = 0;
    }

    if (this.skill1Cooldown > 0) this.skill1Cooldown--;
    if (this.skill2Cooldown > 0) this.skill2Cooldown--;
    if (this.ultimateCooldown > 0) this.ultimateCooldown--;
    if (this.dodgeCooldown > 0) this.dodgeCooldown--;
    if (this.recoilFrames > 0) this.recoilFrames--;
    if (this.hitStun > 0) this.hitStun--;
    
    // CRITICAL FIX: Ensure isAttacking is false if not in ATTACK state
    // This prevents being locked out of attacks if a skill interrupts an attack
    if (this.state !== FighterState.ATTACK) {
        this.isAttacking = false;
    }

    if (this.state === FighterState.ATTACK) {
         // Extended Recovery for 4th Combo Hit (comboStep 3)
         const duration = (this.comboStep === 3) ? 60 : 20;
         if (this.frames >= duration) { this.state = FighterState.IDLE; this.isAttacking = false; }
    } else if (this.state === FighterState.HIT) {
         this.isAttacking = false; // Reset attack if interrupted
         if (this.hitStun <= 0) { this.state = FighterState.IDLE; }
    } else if (this.state === FighterState.DODGE) {
         if (this.dodgeCooldown <= 45) { this.state = FighterState.IDLE; this.velocity.x = 0; }
    } else if (this.state === FighterState.SKILL_1) {
         if (this.recoilFrames <= 0) { this.state = FighterState.IDLE; }
    }
    
    return landEvent;
  }

  attack() {
    this.state = FighterState.ATTACK;
    this.frames = 0;
    this.isAttacking = true;
    this.lastAttackTime = Date.now();

    if (this.comboStep === 0) {
      this.currentDamage = 10; this.currentKnockback = { x: 5, y: -2 }; playSound('swing');
    } else if (this.comboStep === 1) {
      this.currentDamage = 12; this.currentKnockback = { x: 5, y: -2 }; playSound('swing');
    } else if (this.comboStep === 2) {
      this.currentDamage = 15; this.currentKnockback = { x: 8, y: -5 }; playSound('swing');
    } else if (this.comboStep === 3) {
      this.currentDamage = 25; this.currentKnockback = { x: 15, y: -8 }; playSound('swing');
    }
  }
}
