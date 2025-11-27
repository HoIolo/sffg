

let audioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let clashOscillator: OscillatorNode | null = null;
let clashGain: GainNode | null = null;
let clashLfo: OscillatorNode | null = null;

// BGM State
let bgmInterval: number | null = null;
let bgmStep = 0;
let bgmActive = false;

const getAudioContext = () => {
    if (!audioCtx) {
        const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextCtor) {
            audioCtx = new AudioContextCtor();
        }
    }
    return audioCtx;
};

const getNoiseBuffer = (ctx: AudioContext) => {
    if (cachedNoiseBuffer) return cachedNoiseBuffer;
    const bufferSize = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    cachedNoiseBuffer = buffer;
    return buffer;
}

// --- PROCEDURAL BGM ENGINE ---
const BASS_SEQUENCE = [
    73.42, 0, 73.42, 73.42, 
    87.31, 0, 65.41, 0,
    73.42, 0, 73.42, 0,
    98.00, 87.31, 73.42, 65.41
]; // D2, F2, C2 scale

const ARP_SEQUENCE = [
    293.66, 0, 349.23, 0, 
    440.00, 0, 349.23, 0,
    587.33, 0, 523.25, 0,
    440.00, 0, 349.23, 0
]; // D4 scale arp

export const startBGM = () => {
    if (bgmActive) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    
    if (ctx.state === 'suspended') {
        ctx.resume();
    }

    bgmActive = true;
    bgmStep = 0;
    const tempo = 110; // BPM
    const stepTime = (60 / tempo) / 4 * 1000; // 16th notes

    bgmInterval = window.setInterval(() => {
        if (!bgmActive) return;
        playBGMStep(bgmStep);
        bgmStep = (bgmStep + 1) % 16;
    }, stepTime);
};

export const stopBGM = () => {
    bgmActive = false;
    if (bgmInterval) {
        clearInterval(bgmInterval);
        bgmInterval = null;
    }
};

const playBGMStep = (step: number) => {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Kick Drum (Every 4 steps: 0, 4, 8, 12)
    if (step % 4 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.5);
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        
        osc.start(now);
        osc.stop(now + 0.5);
    }

    // 2. Hi-Hat (Every off-beat step: 2, 6, 10, 14)
    if (step % 4 === 2) {
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 5000;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.1);
    }

    // 3. Bass Synth (Sawtooth with Lowpass)
    const freq = BASS_SEQUENCE[step];
    if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, now);
        filter.frequency.linearRampToValueAtTime(100, now + 0.2); // Plucky filter
        
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.3);
    }

    // 4. Arpeggio (Sine with delay feel)
    const arpFreq = ARP_SEQUENCE[step];
    if (arpFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.value = arpFreq;
        
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.1);
    }
};

export const stopSound = (type: 'beam_clash') => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (type === 'beam_clash') {
        if (clashOscillator) {
            try {
                clashGain?.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
                clashOscillator.stop(ctx.currentTime + 0.2);
                clashLfo?.stop(ctx.currentTime + 0.2);
            } catch(e) {}
            clashOscillator = null;
            clashGain = null;
            clashLfo = null;
        }
    }
}

export const playSound = (type: 'swing' | 'hit_light' | 'hit_heavy' | 'energy' | 'dash' | 'ult' | 'teleport' | 'slam' | 'charge' | 'charge_ready' | 'beam_fire' | 'dodge' | 'block' | 'ult_time_stop' | 'ult_charge' | 'ult_boom' | 'glass_break' | 'super_kame_charge' | 'super_kame_fire' | 'phantom_slash' | 'sheath' | 'final_cut' | 'beam_clash', volume: number = 1.0) => {
    const ctx = getAudioContext();
    if (!ctx) return;
    
    // Resume context if suspended (browser policy)
    if (ctx.state === 'suspended') {
        ctx.resume();
    }

    const now = ctx.currentTime;

    // Special handling for looping clash sound
    if (type === 'beam_clash') {
        if (clashOscillator) return; // Already playing

        clashOscillator = ctx.createOscillator();
        clashGain = ctx.createGain();
        clashLfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();

        // Use a smoother waveform for high-energy throbbing (Triangle)
        // Avoid raw Sawtooth at low freq as it sounds like a crash
        clashOscillator.type = 'triangle';
        clashOscillator.frequency.value = 150; // Mid-range hum
        
        // Rapid frequency modulation for the "jiu jiu" effect
        clashLfo.type = 'sawtooth';
        clashLfo.frequency.value = 12; // Fast pulsation
        lfoGain.gain.value = 50; // Modulate frequency by +/- 50Hz

        clashLfo.connect(lfoGain);
        lfoGain.connect(clashOscillator.frequency);

        // Lowpass filter to keep it deep but not harsh
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 600;

        clashOscillator.connect(filter);
        filter.connect(clashGain);
        clashGain.connect(ctx.destination);
        
        clashGain.gain.setValueAtTime(0, now);
        clashGain.gain.linearRampToValueAtTime(0.4 * volume, now + 0.5);

        clashOscillator.start(now);
        clashLfo.start(now);
        return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'swing') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'hit_light') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'hit_heavy') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.3);
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'energy') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.linearRampToValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'dash') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'ult') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(50, now);
        osc.frequency.linearRampToValueAtTime(20, now + 1.5);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.linearRampToValueAtTime(0, now + 1.5);
        osc.start(now);
        osc.stop(now + 1.5);
    } else if (type === 'teleport') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'slam') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(50, now);
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.5);
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    } else if (type === 'dodge') {
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.setValueAtTime(400, now);
        noiseFilter.frequency.linearRampToValueAtTime(1200, now + 0.15);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.3, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
    } else if (type === 'block') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.1);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'charge') {
        osc.type = 'sawtooth'; 
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.3);
        const oscFilter = ctx.createBiquadFilter();
        oscFilter.type = "lowpass";
        oscFilter.frequency.setValueAtTime(400, now);
        oscFilter.frequency.linearRampToValueAtTime(1200, now + 0.3);
        osc.disconnect(gain);
        osc.connect(oscFilter);
        oscFilter.connect(gain);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0.1, now + 0.2);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(100, now);
        noiseFilter.frequency.linearRampToValueAtTime(1500, now + 0.3); 
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.1, now);
        noiseGain.gain.linearRampToValueAtTime(0.2, now + 0.2);
        noiseGain.gain.linearRampToValueAtTime(0, now + 0.3);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.3);

    } else if (type === 'charge_ready') {
        // High pitched ping/power surge
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
        
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(400, now);
        osc2.frequency.linearRampToValueAtTime(800, now + 0.3);
        g2.gain.setValueAtTime(0.1, now);
        g2.gain.linearRampToValueAtTime(0, now + 0.3);
        osc2.start(now);
        osc2.stop(now + 0.3);

    } else if (type === 'beam_fire') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 1.5);
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const noiseGain = ctx.createGain();
        noise.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noiseGain.gain.setValueAtTime(0.2, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
        noise.start(now);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
        osc.start(now);
        osc.stop(now + 1.5);

    } else if (type === 'ult_time_stop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(0.001, now + 1.0); 
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.linearRampToValueAtTime(0, now + 1.0);
        osc.start(now);
        osc.stop(now + 1.2);
        
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const nf = ctx.createBiquadFilter();
        nf.type = 'lowpass';
        nf.frequency.setValueAtTime(1000, now);
        nf.frequency.exponentialRampToValueAtTime(10, now + 0.5);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.5, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        noise.connect(nf);
        nf.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);

    } else if (type === 'ult_charge') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(50, now);
        osc.frequency.linearRampToValueAtTime(800, now + 3.0); 
        
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 15; 
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 50;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(now);
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.6, now + 2.5);
        
        osc.start(now);
        osc.stop(now + 3.0);
        lfo.stop(now + 3.0);

    } else if (type === 'ult_boom') {
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(1.0, now);
        ng.gain.exponentialRampToValueAtTime(0.01, now + 3.0);
        noise.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(0.01, now + 2.5);
        gain.gain.setValueAtTime(1.0, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 2.5);
        osc.start(now);
        osc.stop(now + 2.5);

    } else if (type === 'glass_break') {
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 2000;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.8, now);
        ng.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.5);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        
    } else if (type === 'super_kame_charge') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(1500, now + 2.5);
        const lfo = ctx.createOscillator();
        lfo.type = 'triangle';
        lfo.frequency.value = 20;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 100;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.5, now + 2.0);
        gain.gain.linearRampToValueAtTime(0, now + 2.5);
        osc.start(now);
        osc.stop(now + 2.5);
        lfo.stop(now + 2.5);

    } else if (type === 'super_kame_fire') {
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.8, now);
        ng.gain.exponentialRampToValueAtTime(0.01, now + 4.0);
        const nf = ctx.createBiquadFilter();
        nf.type = 'lowpass';
        nf.frequency.setValueAtTime(500, now);
        nf.frequency.linearRampToValueAtTime(5000, now + 0.5);
        noise.connect(nf);
        nf.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 3.0);
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 3.0);
        osc.start(now);
        osc.stop(now + 3.0);
        
    } else if (type === 'phantom_slash') {
        // Fast, sharp noise burst
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 3000;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.5, now);
        ng.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.1);

    } else if (type === 'sheath') {
        // Metallic click
        osc.type = 'square';
        osc.frequency.setValueAtTime(2000, now);
        osc.frequency.exponentialRampToValueAtTime(4000, now + 0.05);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        
        // Lower clunk
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(300, now);
        osc2.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        g2.gain.setValueAtTime(0.3, now);
        g2.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc2.start(now);
        osc2.stop(now + 0.1);

    } else if (type === 'final_cut') {
        // Distorted heavy impact
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(500, now);
        filter.frequency.linearRampToValueAtTime(100, now + 0.5);
        
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(1.0, now);
        ng.gain.exponentialRampToValueAtTime(0.01, now + 1.0);
        
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 1.0);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(50, now);
        osc.frequency.linearRampToValueAtTime(20, now + 1.0);
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.0);
        osc.start(now);
        osc.stop(now + 1.0);
    }
};
