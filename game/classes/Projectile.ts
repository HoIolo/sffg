
import { CANVAS_HEIGHT, CANVAS_WIDTH, SCENE_WIDTH } from "../constants";
import { drawBeam } from "../renderers/BeamRenderer";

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
    return `rgba(255,255,255,${alpha})`; // Fallback
}

export class Projectile {
  x: number;
  y: number;
  velocity: { x: number; y: number };
  radius: number;
  width: number; 
  color: string;
  active: boolean = true;
  owner: 'player' | 'enemy';
  projType: 'ball' | 'beam_small' | 'beam_mega' | 'beam_super';
  damage: number;
  knockback: { x: number, y: number };
  life: number;
  maxLife: number;
  direction: number;
  maxWidth: number = 3000; // For growing beams
  
  // New property for Beam Struggles
  overrideWidth: number | null = null;
  
  // New properties for Burst Mode
  burstActive: boolean = false;
  burstTimer: number = 0;

  constructor(x: number, y: number, velocity: { x: number; y: number }, color: string, owner: 'player' | 'enemy', type: 'ball' | 'beam_small' | 'beam_mega' | 'beam_super' = 'ball', direction: number = 1) {
    this.x = x;
    this.y = y;
    this.velocity = velocity;
    this.color = color;
    this.owner = owner;
    this.projType = type;
    this.direction = direction;
    
    if (type === 'beam_mega') {
        this.radius = 150; 
        this.width = 0; // Starts at hands
        this.damage = 0.4; // Reduced from 1.5 to 0.4 (approx 72 damage total over 3s)
        this.knockback = { x: 15, y: 0 };
        this.maxLife = 180; // Matches typical recoil duration
        this.life = this.maxLife; 
    } else if (type === 'beam_super') {
        this.radius = 300; // Massive radius
        this.width = 0; // Starts at hands
        this.maxWidth = 4000;
        this.damage = 0.6; // Reduced from 2.5 to 0.6 (approx 108 damage total over 3s)
        this.knockback = { x: 25, y: 0 };
        this.maxLife = 180; // 3 seconds
        this.life = this.maxLife; 
    } else if (type === 'beam_small') {
        this.radius = 60;
        this.width = 300;
        this.damage = 25;
        this.knockback = { x: 20, y: -10 };
        this.life = 60;
        this.maxLife = 60;
    } else {
        this.radius = 20;
        this.width = 20;
        this.damage = 8;
        this.knockback = { x: 5, y: -2 };
        this.life = 100;
        this.maxLife = 100;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.active) return;
    if ((this.projType === 'beam_mega' || this.projType === 'beam_super') && this.life <= 0) return;

    if (this.projType === 'beam_mega' || this.projType === 'beam_super') {
        const isSuper = this.projType === 'beam_super';
        const currentLength = this.overrideWidth !== null ? this.overrideWidth : this.width;
        
        drawBeam(
            ctx,
            this.x,
            this.y,
            this.color,
            this.direction,
            currentLength,
            this.life,
            this.maxLife,
            isSuper,
            this.burstActive,
            this.burstTimer,
            this.overrideWidth
        );
        return;
    }

    ctx.save();
    
    if (this.projType === 'ball') {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 3;
        ctx.stroke();
    } else if (this.projType === 'beam_small') {
        ctx.translate(this.x, this.y);
        ctx.rotate(this.direction === 1 ? 0 : Math.PI);
        
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 20;
        ctx.fillStyle = hexToRgba(this.color, 0.2); 
        
        ctx.beginPath();
        ctx.ellipse(0, 0, this.width/2, this.radius/2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4;
        ctx.stroke();
    }

    ctx.restore();
  }

  update() {
    this.x += this.velocity.x;
    this.y += this.velocity.y;
    this.life--;
    
    // Burst Timer update
    if (this.burstActive) {
        this.burstTimer++;
    }

    if (this.projType === 'beam_mega' || this.projType === 'beam_super') {
        const isSuper = this.projType === 'beam_super';
        const fadeStart = 60;
        
        // Growth Logic
        // IF overrideWidth is set, do not auto-grow width based on age
        if (this.overrideWidth === null) {
            const age = this.maxLife - this.life;
            const maxExtendSpeed = isSuper ? 300 : 45; 
            this.width = Math.min(this.maxWidth, age * maxExtendSpeed);
        } else {
             this.width = this.overrideWidth; // Sync for logic
        }

        if (this.life < fadeStart) {
             const scale = this.life / fadeStart;
             this.radius = (this.projType === 'beam_super' ? 300 : 150) * scale; 
        }

        if (this.life <= 0) this.active = false;
    } else {
        // Updated boundary check to allow projectiles to travel further for larger maps
        if (this.x < -3000 || this.x > SCENE_WIDTH + 3000) this.active = false;
        if (this.life <= 0 && this.projType !== 'ball') this.active = false; 
    }
  }
}
