import { Rect, CityBuilding } from "../types";
import { Particle } from "./classes/Particle";

export const getRect = (obj: any): Rect => {
    return {
        x: obj.position ? obj.position.x : obj.x,
        y: obj.position ? obj.position.y : obj.y,
        width: obj.width,
        height: obj.height
    }
}

export const checkCollision = (obj1: any, obj2: any): boolean => {
  const r1 = getRect(obj1);
  const r2 = getRect(obj2);
  return (
      r1.x < r2.x + r2.width &&
      r1.x + r1.width > r2.x &&
      r1.y < r2.y + r2.height &&
      r1.y + r1.height > r2.y
  );
};

export const spawnParticles = (
    particles: Particle[], 
    x: number, 
    y: number, 
    color: string, 
    count: number = 5, 
    type: 'circle'|'spark'|'beam'|'gather'|'dust'|'shockwave'|'rock'|'void'|'shard' = 'circle'
) => {
    for (let i = 0; i < count; i++) {
        let vx = (Math.random() - 0.5) * 5;
        let vy = (Math.random() - 0.5) * 5;
        if (type === 'spark') { vy = Math.random() * -10; vx *= 2; }
        if (type === 'gather' || type === 'void') { vx = (Math.random() - 0.5) * 15; vy = (Math.random() - 0.5) * 15; }
        if (type === 'dust') { vy = Math.random() * -2; vx *= 0.5; }
        if (type === 'rock') { vx = (Math.random()-0.5) * 1; vy = -(Math.random() * 3 + 1); }
        if (type === 'shard') { vx = (Math.random() - 0.5) * 20; vy = (Math.random() - 0.5) * 20; }
        particles.push(new Particle(x, y, { x: vx, y: vy }, color, Math.random() * 3 + 2, type));
    }
};

export const generateCity = (): CityBuilding[] => {
    const buildings: CityBuilding[] = [];
    const colors = ['#0f172a', '#1e1b4b', '#172554']; // Dark blues/slates
    
    // Far Layer
    for(let i=-20; i<40; i++) {
        buildings.push({
            x: i * 150 + Math.random() * 50,
            w: 100 + Math.random() * 100,
            h: 300 + Math.random() * 300,
            color: '#020617', // almost black
            layer: 0,
            lights: []
        });
    }

    // Mid/Near Layer
    for(let i=-20; i<30; i++) {
        const w = 120 + Math.random() * 80;
        const h = 200 + Math.random() * 300;
        const layer = Math.random() > 0.5 ? 1 : 2;
        const b: CityBuilding = {
            x: i * 180 + Math.random() * 50,
            w: w,
            h: h,
            color: colors[Math.floor(Math.random() * colors.length)],
            layer: layer,
            lights: []
        };
        
        // Generate windows
        if (layer > 0) {
            const rows = Math.floor(h / 30);
            const cols = Math.floor(w / 20);
            for(let r=0; r<rows; r++) {
                for(let c=0; c<cols; c++) {
                    if (Math.random() > 0.6) {
                        b.lights.push({
                            x: 5 + c * 15,
                            y: 10 + r * 25,
                            w: 8,
                            h: 15,
                            on: Math.random() > 0.1
                        });
                    }
                }
            }
        }
        buildings.push(b);
    }
    return buildings.sort((a,b) => a.layer - b.layer);
};
