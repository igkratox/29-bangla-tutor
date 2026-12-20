class VoiceController {
  constructor() {
    this.scripts = {};
    this.muted = false;
    this.currentAudio = new Audio();
    this.isPlaying = false;
    this.lastVoiceId = null;
    this.idleCallbacks = [];
    this.onStateChange = null;
    this.safetyTimer = null;

    this.currentAudio.onended = () => this._finish();
    this.currentAudio.onerror = () => this._finish();
  }

  async loadScripts() {
    try {
      const r = await fetch('data/voice_scripts.json?v=' + Date.now());
      if (r.ok) this.scripts = await r.json();
    } catch (e) {
      console.warn('Could not load voice_scripts.json', e);
    }
  }

  _finish() {
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.onStateChange) this.onStateChange(false);
    const cbs = this.idleCallbacks.splice(0);
    cbs.forEach(cb => cb());
  }

  stop() {
    this.currentAudio.pause();
    this.currentAudio.currentTime = 0;
    this._finish();
  }

  skip() {
    this.stop();
  }

  whenIdle(cb) {
    if (!this.isPlaying) {
      cb();
    } else {
      this.idleCallbacks.push(cb);
    }
  }

  play(voiceId) {
    this.lastVoiceId = voiceId;
    if (this.muted || !voiceId) {
      this._finish();
      return;
    }

    this.stop();
    this.isPlaying = true;
    if (this.onStateChange) this.onStateChange(true);

    this.safetyTimer = setTimeout(() => this._finish(), 25000);

    this.currentAudio.src = `audio/bn/${voiceId}.mp3`;
    this.currentAudio.play().catch(() => {
      this._finish();
    });
  }

  replay() {
    if (this.lastVoiceId) this.play(this.lastVoiceId);
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.muted) this.stop();
  }
}

export const voice = new VoiceController();
