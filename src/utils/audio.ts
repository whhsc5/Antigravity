class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private preferredVoice: SpeechSynthesisVoice | null = null;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors on restricted browsers
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return this.preferredVoice;

    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const preferredNames = [
      'Samantha',
      'Karen',
      'Moira',
      'Tessa',
      'Google US English',
      'Victoria',
      'Nicky',
    ];

    for (const name of preferredNames) {
      const found = english.find((v) => v.name.includes(name));
      if (found) {
        this.preferredVoice = found;
        return found;
      }
    }

    this.preferredVoice = english[0] ?? voices[0] ?? null;
    return this.preferredVoice;
  }

  /**
   * Call directly inside a user gesture ("Start Game" button) to cleanly unlock
   * Web Audio and Web Speech on iPad Safari.
   */
  public unlock(): void {
    const ctx = this.getContext();
    if (ctx) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      } catch {
        // Ignore unlock errors
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        this.pickVoice();
        window.speechSynthesis.onvoiceschanged = () => {
          this.pickVoice();
        };
      } catch {
        // Ignore
      }
    }
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideToFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** Playful pop + magic sparkle arpeggio when colouring a bingo tile */
  public playMagicColour(isFree = false): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Cheerful bubble pop
    this.playTone(340, now, 0.09, 'sine', 0.22, 760);

    // Sparkle chime notes
    const notes = isFree ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880, 1174.66];
    notes.forEach((n, idx) => {
      this.playTone(n, now + 0.045 + idx * 0.055, 0.22, 'triangle', 0.14);
    });
  }

  /** Soft gentle pop when unmarking a tile */
  public playUnmark(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(460, now, 0.09, 'sine', 0.14, 240);
  }

  /** Playful gentle "boop-boop" when tapping an uncalled picture */
  public playLockedBoop(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(260, now, 0.08, 'triangle', 0.16, 200);
    this.playTone(210, now + 0.09, 0.1, 'triangle', 0.14, 175);
  }

  /** Crisp festive chime when a new item is called */
  public playNewCallChime(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm holiday two-note chime + sparkle overtone
    this.playTone(587.33, now, 0.22, 'triangle', 0.2); // D5
    this.playTone(880.0, now + 0.11, 0.34, 'triangle', 0.22); // A5
    this.playTone(1760.0, now + 0.12, 0.26, 'sine', 0.08); // A6 shimmer
  }

  /** Joyful victory fanfare */
  public playVictoryFanfare(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const melody: Array<{ f: number; t: number; d: number }> = [
      { f: 523.25, t: 0.0, d: 0.14 }, // C5
      { f: 659.25, t: 0.12, d: 0.14 }, // E5
      { f: 783.99, t: 0.24, d: 0.14 }, // G5
      { f: 1046.5, t: 0.38, d: 0.28 }, // C6
      { f: 783.99, t: 0.64, d: 0.14 }, // G5
      { f: 1046.5, t: 0.78, d: 0.55 }, // C6!
    ];

    for (const note of melody) {
      this.playTone(note.f, now + note.t, note.d, 'triangle', 0.22);
      this.playTone(note.f * 2, now + note.t + 0.01, note.d * 0.7, 'sine', 0.07);
    }
  }

  /** Gentle click for buttons */
  public playTap(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(520, now, 0.06, 'sine', 0.12, 620);
  }

  /** Cheerfully announce a called item or celebration via Web Speech API */
  public speak(text: string, options?: { rate?: number; pitch?: number }): void {
    if (this.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = this.pickVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = 'en-US';
      utterance.rate = options?.rate ?? 0.94;
      utterance.pitch = options?.pitch ?? 1.12;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Gracefully ignore speech synthesis failures
    }
  }
}

export const soundEngine = new SoundEngine();
