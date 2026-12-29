let audio: AudioContext | null = null;

/** The signal from the north: three 880 Hz beeps, half a second apart. */
export function playPing(): void {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    for (const offset of [0, 0.5, 1]) {
      const at = audio.currentTime + offset;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.15, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.35);
    }
  } catch {
    // No audio available: the ping rings still show.
  }
}
