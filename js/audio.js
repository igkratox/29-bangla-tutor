class VoiceController {
  constructor() {
    this.scripts = {};
    this.muted = false;
    this.currentAudio = null;
    this.lastVoiceId = null;
    this.lastFallbackText = '';
  }

  async loadScripts() {
    try {
      const r = await fetch('data/voice_scripts.json?v=' + Date.now());
      if (r.ok) this.scripts = await r.json();
    } catch (e) {
      console.warn('Could not load voice_scripts.json', e);
    }
  }

  stop() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  speakWeb(text) {
    if (!text || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'bn-BD';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  play(voiceId, fallbackText = '') {
    this.lastVoiceId = voiceId;
    this.lastFallbackText = fallbackText || this.scripts[voiceId] || '';
    if (this.muted || !voiceId) return;

    this.stop();
    const audio = new Audio(`audio/bn/${voiceId}.mp3`);
    this.currentAudio = audio;
    audio.onerror = () => {
      if (this.currentAudio === audio) {
        this.speakWeb(this.scripts[voiceId] || fallbackText);
      }
    };
    audio.play().catch(() => {
      this.speakWeb(this.scripts[voiceId] || fallbackText);
    });
  }

  replay() {
    if (this.lastVoiceId) this.play(this.lastVoiceId, this.lastFallbackText);
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.muted) this.stop();
  }
}

export const voice = new VoiceController();
