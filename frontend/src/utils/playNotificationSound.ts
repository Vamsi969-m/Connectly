export function playNotificationSound() {
  try {
    const audioContext = new AudioContext();

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.25
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.25);

    oscillator.onended = () => {
      void audioContext.close();
    };
  } catch (error) {
    console.error("Unable to play notification sound:", error);
  }
}
