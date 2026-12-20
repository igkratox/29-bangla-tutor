class VoiceController {
  constructor() {
    this.scripts = {};
    this.muted = false;
    this.currentAudio = new Audio();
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
    const audio = this.currentAudio;
    audio.onerror = () => {
      this.speakWeb(this.scripts[voiceId] || fallbackText);
    };
    audio.src = `audio/bn/${voiceId}.mp3`;
    audio.play().catch(() => {
      this.speakWeb(this.scripts[voiceId] || fallbackText);
    });
  }

  speakText(text) {
    this.lastVoiceId = null;
    this.lastFallbackText = text || '';
    if (this.muted || !text) return;
    this.stop();
    this.speakWeb(text);
  }

  replay() {
    if (this.lastVoiceId) this.play(this.lastVoiceId, this.lastFallbackText);
    else if (this.lastFallbackText) this.speakText(this.lastFallbackText);
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.muted) this.stop();
  }
}

export const voice = new VoiceController();
