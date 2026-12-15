export type MusicScene = "menu" | "playing" | "paused" | "floorclear" | "gameover";
type Instrument = "mallet" | "bass" | "chord" | "hat" | "snare" | "kick";

const MELODY = [
  [76, -1, 79, 81, 79, 76, 74, -1],
  [72, 76, -1, 79, 76, 74, 72, -1],
  [72, -1, 76, 79, 81, 79, 76, -1],
  [74, 72, -1, 71, 72, -1, 76, -1],
  [77, -1, 81, 79, 77, 76, 74, -1],
  [72, 74, 77, -1, 76, 74, 72, -1],
  [74, -1, 79, 77, 74, 71, 69, -1],
  [71, 74, 79, -1, 76, 74, 72, -1],
];
const CHORDS = [[60, 64, 67, 69], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]];
const ROOTS = [36, 33, 29, 31];
const SIXTEENTH = 60 / 112 / 4;

/** Original "Turno de Momo": a lightly swung mallet-and-bass arcade loop. */
export class MusicTransport {
  private output: GainNode;
  private filter: BiquadFilterNode;
  private samples = new Map<string, AudioBuffer>();
  private voices = new Set<AudioBufferSourceNode>();
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private enabled = true;
  private foreground = true;
  private volume = 0.45;
  private scene: MusicScene = "menu";
  private intensity = 0;

  constructor(private context: AudioContext, destination: AudioNode) {
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.filter = context.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 5200;
    this.filter.connect(this.output).connect(destination);
  }

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.sync();
  }

  setScene(scene: MusicScene) {
    this.scene = scene;
    this.sync();
  }

  setForeground(visible: boolean) {
    this.foreground = visible;
    this.sync();
  }

  setIntensity(value: number) {
    this.intensity = Math.max(0, Math.min(1, value));
  }

  private sync() {
    const active = this.enabled && this.foreground && this.volume > 0 && this.scene !== "gameover";
    const t = this.context.currentTime;
    const mix = this.scene === "paused" ? 0.27 : this.scene === "menu" ? 0.58 : 0.85;
    this.output.gain.setTargetAtTime(active ? this.volume * mix : 0, t, 0.08);
    this.filter.frequency.setTargetAtTime(this.scene === "paused" ? 1200 : 5200, t, 0.2);
    if (active && this.timer === null) {
      this.nextTime = t + 0.06;
      this.schedule();
      this.timer = window.setInterval(this.schedule, 25);
    } else if (!active) {
      this.stop();
    }
  }

  private stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    for (const voice of this.voices) {
      try { voice.stop(this.context.currentTime + 0.02); } catch { /* already ended */ }
    }
    this.voices.clear();
  }

  private schedule = () => {
    if (this.context.state !== "running") return;
    const now = this.context.currentTime;
    // Skip stale beats instead of emitting a burst after a busy frame or tab restore.
    if (this.nextTime < now - 0.15) this.nextTime = now + 0.025;
    while (this.nextTime < now + 0.14) {
      this.playStep(this.step, this.nextTime);
      this.step = (this.step + 1) % 256;
      this.nextTime += SIXTEENTH;
    }
  };

  private playStep(step: number, time: number) {
    const bar = Math.floor(step / 16);
    const beat = step % 16;
    const chordIndex = Math.floor((bar % 8) / 2);
    const chord = CHORDS[chordIndex];
    const calm = this.scene === "menu" || this.scene === "paused";
    const swingTime = time + (beat % 4 === 2 ? 0.018 : 0);

    if (beat % 2 === 0) {
      const note = MELODY[bar % 8][beat / 2];
      if (note > 0 && !(calm && beat % 4 === 2)) {
        const variation = bar >= 8 && beat === 12 ? 12 : 0;
        this.play("mallet", note + variation, swingTime, 0.29, -0.13);
      }
    }
    if (beat === 0 || beat === 6 || beat === 8 || beat === 14) {
      const interval = beat === 6 ? 7 : beat === 14 ? 12 : 0;
      this.play("bass", ROOTS[chordIndex] + interval, time, 0.48, 0);
    }
    if (beat === 2 || beat === 10) {
      chord.slice(0, 3).forEach((note, i) => this.play("chord", note, swingTime + i * 0.009, 0.09, 0.2));
    }
    if (!calm) {
      if (beat === 0 || beat === 8) this.play("kick", 0, time, 0.46, 0);
      if (beat === 4 || beat === 12) this.play("snare", 0, time, 0.2, -0.1);
      if (beat % 2 === 0 || (this.intensity > 0.55 && beat % 4 === 3)) {
        this.play("hat", 0, swingTime, beat % 4 === 2 ? 0.12 : 0.06, 0.3);
      }
    }
  }

  private sample(instrument: Instrument, midi: number) {
    const key = `${instrument}:${midi}`;
    const cached = this.samples.get(key);
    if (cached) return cached;
    const rate = 22050;
    const duration = instrument === "mallet" ? 0.85 : instrument === "bass" ? 0.38 : 0.24;
    const buffer = this.context.createBuffer(1, Math.floor(rate * duration), rate);
    const data = buffer.getChannelData(0);
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    let lowNoise = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const phase = t * frequency * Math.PI * 2;
      const attack = Math.min(1, t / 0.004);
      let value = 0;
      if (instrument === "mallet") {
        value = (Math.sin(phase) * Math.exp(-t * 7) + 0.28 * Math.sin(phase * 3) * Math.exp(-t * 23) + 0.1 * Math.sin(phase * 6) * Math.exp(-t * 40)) * 0.55;
      } else if (instrument === "bass") {
        value = (Math.sin(phase) + Math.sin(phase * 2) * 0.16) * Math.exp(-t * 8) * 0.65;
      } else if (instrument === "chord") {
        value = (Math.sin(phase) + 0.2 * Math.sin(phase * 2) + 0.13 * Math.sin(phase * 3)) * Math.exp(-t * 19) * 0.6;
      } else if (instrument === "kick") {
        value = Math.sin(2 * Math.PI * (47 * t + 0.9 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 22) * 0.75;
      } else {
        const noise = Math.random() * 2 - 1;
        lowNoise += (noise - lowNoise) * 0.2;
        value = (noise - lowNoise) * Math.exp(-t * (instrument === "hat" ? 65 : 30)) * 0.55;
        if (instrument === "snare") value += Math.sin(t * 2 * Math.PI * 175) * Math.exp(-t * 32) * 0.15;
      }
      data[i] = value * attack * Math.min(1, (duration - t) / 0.025);
    }
    this.samples.set(key, buffer);
    return buffer;
  }

  private play(instrument: Instrument, midi: number, time: number, volume: number, pan: number) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const stereo = this.context.createStereoPanner();
    source.buffer = this.sample(instrument, midi);
    gain.gain.value = volume;
    stereo.pan.value = pan;
    source.connect(gain).connect(stereo).connect(this.filter);
    this.voices.add(source);
    source.onended = () => {
      this.voices.delete(source);
      source.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    source.start(Math.max(time, this.context.currentTime));
  }
}