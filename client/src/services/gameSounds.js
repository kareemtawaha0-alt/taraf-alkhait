import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOUND_KEY = 'almokhber.sound.enabled.v1';

let enabled = true;
let loaded = false;
let audioContext = null;
let cleanupGlobalClick = null;

const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener(enabled));
}

export function subscribeSoundEnabled(listener) {
  listeners.add(listener);
  listener(enabled);

  return () => {
    listeners.delete(listener);
  };
}

export async function loadSoundSettings() {
  if (loaded) return enabled;

  loaded = true;

  try {
    const value = await AsyncStorage.getItem(SOUND_KEY);

    if (value === 'false') {
      enabled = false;
    }
  } catch (_) {}

  notify();
  return enabled;
}

export async function setSoundEnabled(nextValue) {
  enabled = Boolean(nextValue);

  try {
    await AsyncStorage.setItem(SOUND_KEY, enabled ? 'true' : 'false');
  } catch (_) {}

  notify();
}

export function isSoundEnabled() {
  return enabled;
}

function getAudioContext() {
  if (Platform.OS !== 'web') return null;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }

  return audioContext;
}

function tone({
  frequency = 440,
  duration = 0.12,
  type = 'sine',
  volume = 0.06,
  delay = 0
}) {
  if (!enabled || Platform.OS !== 'web') return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const startAt = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.03);
}

function chord(notes) {
  notes.forEach((note) => tone(note));
}

export function playSound(name) {
  if (!enabled) return;

  switch (name) {
    case 'click':
      tone({
        frequency: 620,
        duration: 0.055,
        type: 'triangle',
        volume: 0.035
      });
      break;

    case 'start':
      chord([
        { frequency: 330, duration: 0.10, type: 'triangle', volume: 0.045 },
        { frequency: 494, duration: 0.12, type: 'triangle', volume: 0.045, delay: 0.07 },
        { frequency: 659, duration: 0.14, type: 'triangle', volume: 0.045, delay: 0.14 }
      ]);
      break;

    case 'clue':
      chord([
        { frequency: 740, duration: 0.10, type: 'sine', volume: 0.055 },
        { frequency: 990, duration: 0.16, type: 'sine', volume: 0.05, delay: 0.09 }
      ]);
      break;

    case 'reveal':
      chord([
        { frequency: 420, duration: 0.08, type: 'triangle', volume: 0.045 },
        { frequency: 620, duration: 0.10, type: 'triangle', volume: 0.04, delay: 0.06 }
      ]);
      break;

    case 'turn':
      chord([
        { frequency: 300, duration: 0.09, type: 'sine', volume: 0.04 },
        { frequency: 520, duration: 0.12, type: 'sine', volume: 0.04, delay: 0.07 }
      ]);
      break;

    case 'assassin':
      chord([
        { frequency: 170, duration: 0.22, type: 'sawtooth', volume: 0.06 },
        { frequency: 110, duration: 0.28, type: 'sawtooth', volume: 0.055, delay: 0.08 }
      ]);
      break;

    case 'win':
      chord([
        { frequency: 523, duration: 0.12, type: 'triangle', volume: 0.05 },
        { frequency: 659, duration: 0.12, type: 'triangle', volume: 0.05, delay: 0.08 },
        { frequency: 784, duration: 0.18, type: 'triangle', volume: 0.055, delay: 0.16 }
      ]);
      break;

    default:
      break;
  }
}

export async function initGameSounds() {
  await loadSoundSettings();

  if (Platform.OS !== 'web') {
    return () => {};
  }

  if (cleanupGlobalClick) {
    return cleanupGlobalClick;
  }

  const handlePointerDown = () => {
    if (!enabled) return;

    const ctx = getAudioContext();

    if (ctx?.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    playSound('click');
  };

  document.addEventListener('pointerdown', handlePointerDown, true);

  cleanupGlobalClick = () => {
    document.removeEventListener('pointerdown', handlePointerDown, true);
    cleanupGlobalClick = null;
  };

  return cleanupGlobalClick;
}