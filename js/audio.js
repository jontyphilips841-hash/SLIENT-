/**
 * Silent Courier - Phase 18 Audio Manager (Web Audio API)
 * Synthesizes atmospheric stealth background music and SFX with zero external
 * assets so the game works both over HTTP and directly via file://.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicPlaying = false;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.03);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _tone(freq, duration, type, volume, delay, endFreq) {
      if (!this.ctx || !this.master || this.muted) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.18, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    startMusic() {
      this.unlock();
      if (this.musicPlaying || !this.ctx) return;
      this.musicPlaying = true;
      // Subtle stealth minor-key bass ostinato (A1 - A1 - C2 - G1)
      const bass = [55, 55, 65.4, 49, 55, 55, 73.4, 65.4];
      const playStep = () => {
        if (!this.musicPlaying) return;
        const note = bass[this.musicStep % bass.length];
        this._tone(note, 0.42, "triangle", 0.09, 0, note * 0.99);
        if (this.musicStep % 4 === 0) {
          this._tone(note * 4, 0.9, "sine", 0.035, 0.02);
        }
        this.musicStep += 1;
      };
      playStep();
      this.musicTimer = setInterval(playStep, 520);
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playPickup() {
      this.unlock();
      this._tone(587.3, 0.11, "triangle", 0.22, 0);
      this._tone(880, 0.18, "sine", 0.24, 0.075);
    }

    playDelivery() {
      this.unlock();
      this._tone(440, 0.22, "triangle", 0.2, 0);
      this._tone(554.4, 0.25, "triangle", 0.2, 0.1);
      this._tone(659.3, 0.38, "sine", 0.24, 0.2);
      this._tone(880, 0.48, "sine", 0.18, 0.3);
    }

    playAlert() {
      this.unlock();
      this._tone(620, 0.16, "sawtooth", 0.2, 0, 320);
      this._tone(540, 0.24, "sawtooth", 0.22, 0.18, 220);
    }

    playWarning() {
      this.unlock();
      this._tone(460, 0.06, "square", 0.055, 0);
    }

    playLocked() {
      this.unlock();
      this._tone(180, 0.09, "square", 0.1, 0, 140);
    }
  }

  SC.AudioManager = AudioManager;
})(window);
