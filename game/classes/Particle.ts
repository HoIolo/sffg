
import { CANVAS_HEIGHT } from "../constants";

export class Particle {
  x: number;
  y: number;
  velocity: { x: number; y: number };
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  type: 'circle' | 'spark' | 'beam' | 'gather' | 'dust' | 'shockwave' | 'rock' | 'void' | 'shard';
  
  // New properties for rotation
  angle: number = 0;
  rotationSpeed: number = 0;

  constructor(x: number, y: number, velocity: { x: number; y: number }, color: string, radius: number = 3, type: 'circle' | 'spark' | 'beam' | 'gather' | 'dust' | 'shockwave' | 'rock' | 'void' | 'shard' = 'circle') {
    this.x = x;
    this.y = y;
    this.velocity = velocity;
    this.color = color;
    this.radius = radius;
    this.alpha = 1;
    this.decay = Math.random() * 0.03 + 0.01;
    this.type = type;

    if (type === 'shard') {
        this.angle = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.2;
        this.decay = Math.random() * 0.01 + 0.005; // Shards last longer
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    
    if (this.type === 'circle' || this.type === 'gather') {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    } else if (this.type === 'spark') {
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.fillRect(this.x, this.y, this.radius * 2, this.radius * 0.5);
    } else if (this.type === 'beam') {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 30;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, 0, this.radius, CANVAS_HEIGHT); 
    } else if (this.type === 'dust') {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    } else if (this.type === 'shockwave') {
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.radius * 2, this.radius * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
    } else if (this.type === 'rock') {
        ctx.fillStyle = '#4b5563'; 
        ctx.strokeStyle = '#1f2937'; 
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.radius, this.y - this.radius/2);
        ctx.lineTo(this.x + this.radius * 1.2, this.y + this.radius);
        ctx.lineTo(this.x - this.radius/2, this.y + this.radius * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (this.type === 'void') {
        ctx.fillStyle = '#000';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
    } else if (this.type === 'shard') {
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        
        // Draw jagged triangle
        ctx.beginPath();
        ctx.moveTo(0, -this.radius);
        ctx.lineTo(this.radius * 0.8, this.radius);
        ctx.lineTo(-this.radius * 0.8, this.radius);
        ctx.closePath();
        ctx.fill();
        
        // Shiny edge
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    
    ctx.restore();
  }

  update() {
    this.x += this.velocity.x;
    this.y += this.velocity.y;
    
    if (this.type === 'dust') {
        this.radius *= 1.05; 
        this.alpha -= 0.02; 
    } else if (this.type === 'shockwave') {
        this.radius += 5; 
        this.alpha -= 0.05;
    } else if (this.type === 'rock') {
        this.velocity.y *= 0.98; // slight drag
        this.alpha -= 0.015;
    } else if (this.type === 'void') {
        // Spiral inwards visual if we wanted, but basic movement for now
        this.radius *= 0.95;
        this.alpha -= 0.02;
    } else if (this.type === 'shard') {
        this.angle += this.rotationSpeed;
        this.alpha -= this.decay;
        this.velocity.x *= 0.98;
        this.velocity.y *= 0.98;
    } else {
        this.alpha -= this.decay;
    }
  }
}
