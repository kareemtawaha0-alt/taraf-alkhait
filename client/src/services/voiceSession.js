import { Platform } from 'react-native';
import DailyIframe from '@daily-co/daily-js';
import { getVoiceToken } from './voiceApi';

let call = null;
let joinPromise = null;
let preloadPromise = null;

let cachedVoiceData = null;
let activeLobbyCode = null;
let activeNickname = 'Player';

const listeners = new Set();

let voiceState = {
  status: 'idle',
  micOn: false,
  participantsCount: 0,
  message: 'غير متصل',
  prepared: false
};

function getErrorMessage(error) {
  if (!error) return 'تعذر الدخول للصوت';
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  if (error.errorMsg) return error.errorMsg;
  if (error.error) return String(error.error);
  return 'تعذر الدخول للصوت';
}

export function getVoiceSessionSnapshot() {
  return { ...voiceState };
}

function notify() {
  const snapshot = getVoiceSessionSnapshot();
  listeners.forEach((listener) => listener(snapshot));
}

function setVoiceState(nextState) {
  voiceState = {
    ...voiceState,
    ...nextState
  };

  notify();
}

export function subscribeVoiceSession(listener) {
  listeners.add(listener);
  listener(getVoiceSessionSnapshot());

  return () => {
    listeners.delete(listener);
  };
}

function updateParticipantsCount() {
  if (!call || typeof call.participants !== 'function') return;

  const participants = call.participants();
  setVoiceState({
    participantsCount: Object.keys(participants || {}).length
  });
}

async function warmupMicrophonePermission() {
  if (Platform.OS !== 'web') return false;

  try {
    if (!navigator?.mediaDevices?.getUserMedia) return false;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false
    });

    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch (_) {
    return false;
  }
}

async function destroyCurrentCall({ clearCache = false } = {}) {
  let existingCall = null;

  try {
    existingCall = DailyIframe.getCallInstance?.();
  } catch (_) {}

  const callToDestroy = call || existingCall;

  if (callToDestroy) {
    try {
      await callToDestroy.leave();
    } catch (_) {}

    try {
      callToDestroy.destroy();
    } catch (_) {}
  }

  call = null;
  joinPromise = null;

  if (clearCache) {
    cachedVoiceData = null;
    preloadPromise = null;
    activeLobbyCode = null;
    activeNickname = 'Player';

    setVoiceState({
      status: 'idle',
      micOn: false,
      participantsCount: 0,
      message: 'غير متصل',
      prepared: false
    });

    return;
  }

  setVoiceState({
    status: cachedVoiceData ? 'idle' : 'idle',
    micOn: false,
    participantsCount: 0,
    message: cachedVoiceData ? 'جاهز للدخول' : 'غير متصل',
    prepared: Boolean(cachedVoiceData)
  });
}

function attachCallEvents(nextCall) {
  nextCall.on('joined-meeting', () => {
    call = nextCall;

    try {
      nextCall.setLocalVideo(false);
      nextCall.setLocalAudio(true);
    } catch (_) {}

    setVoiceState({
      status: 'connected',
      micOn: true,
      prepared: true,
      message: 'متصل'
    });

    updateParticipantsCount();
  });

  nextCall.on('left-meeting', () => {
    if (call === nextCall) {
      call = null;

      setVoiceState({
        status: 'idle',
        micOn: false,
        participantsCount: 0,
        prepared: Boolean(cachedVoiceData),
        message: cachedVoiceData ? 'جاهز للدخول' : 'غير متصل'
      });
    }
  });

  nextCall.on('participant-joined', updateParticipantsCount);
  nextCall.on('participant-left', updateParticipantsCount);
  nextCall.on('participant-updated', updateParticipantsCount);

  nextCall.on('error', (event) => {
    setVoiceState({
      status: 'error',
      micOn: false,
      message: getErrorMessage(event)
    });
  });

  nextCall.on('camera-error', () => {
    setVoiceState({
      status: 'error',
      micOn: false,
      message: 'اسمح للمايك'
    });
  });
}

/**
 * تجهيز فقط:
 * - يجيب roomUrl/token
 * - يطلب إذن المايك إذا بدك
 * - لا يعمل Daily join
 * - لا يدخل اللاعب روم الصوت
 */
export async function prepareVoiceSession({
  lobbyCode,
  nickname = 'Player',
  requestMicPermission = true
} = {}) {
  if (Platform.OS !== 'web') {
    setVoiceState({
      status: 'error',
      message: 'يحتاج build',
      prepared: false
    });

    return getVoiceSessionSnapshot();
  }

  const safeLobbyCode = String(lobbyCode || '').trim();

  if (!safeLobbyCode) {
    return getVoiceSessionSnapshot();
  }

  if (
    cachedVoiceData &&
    activeLobbyCode === safeLobbyCode
  ) {
    setVoiceState({
      status: 'idle',
      prepared: true,
      message: 'جاهز للدخول'
    });

    return getVoiceSessionSnapshot();
  }

  if (preloadPromise && activeLobbyCode === safeLobbyCode) {
    return preloadPromise;
  }

  if (call && activeLobbyCode && activeLobbyCode !== safeLobbyCode) {
    await destroyCurrentCall({ clearCache: true });
  }

  activeLobbyCode = safeLobbyCode;
  activeNickname = nickname || 'Player';

  setVoiceState({
    status: 'preparing',
    micOn: false,
    prepared: false,
    message: 'تجهيز الصوت...'
  });

  preloadPromise = (async () => {
    if (requestMicPermission) {
      await warmupMicrophonePermission();
    }

    const voiceData = await getVoiceToken({
      lobbyCode: safeLobbyCode,
      nickname: activeNickname
    });

    if (!voiceData?.roomUrl || !voiceData?.token) {
      throw new Error('بيانات الصوت غير جاهزة');
    }

    cachedVoiceData = voiceData;

    setVoiceState({
      status: 'idle',
      micOn: false,
      prepared: true,
      message: 'جاهز للدخول'
    });

    return getVoiceSessionSnapshot();
  })()
    .catch((error) => {
      cachedVoiceData = null;

      setVoiceState({
        status: 'error',
        micOn: false,
        prepared: false,
        message: getErrorMessage(error)
      });

      throw error;
    })
    .finally(() => {
      preloadPromise = null;
    });

  return preloadPromise;
}

async function joinVoiceNow({
  lobbyCode,
  nickname = 'Player'
} = {}) {
  if (joinPromise) {
    return joinPromise;
  }

  const safeLobbyCode = String(lobbyCode || activeLobbyCode || '').trim();

  if (!safeLobbyCode) {
    throw new Error('كود الغرفة غير موجود');
  }

  joinPromise = (async () => {
    setVoiceState({
      status: 'connecting',
      micOn: false,
      message: 'دخول الصوت...'
    });

    const voiceData =
      cachedVoiceData ||
      await prepareVoiceSession({
        lobbyCode: safeLobbyCode,
        nickname,
        requestMicPermission: true
      }).then(() => cachedVoiceData);

    if (!voiceData?.roomUrl || !voiceData?.token) {
      throw new Error('بيانات الصوت غير جاهزة');
    }

    let existingCall = null;

    try {
      existingCall = DailyIframe.getCallInstance?.();
    } catch (_) {}

    if (existingCall) {
      try {
        await existingCall.leave();
      } catch (_) {}

      try {
        existingCall.destroy();
      } catch (_) {}
    }

    const nextCall = DailyIframe.createCallObject({
      audioSource: true,
      videoSource: false
    });

    attachCallEvents(nextCall);

    await nextCall.join({
      url: voiceData.roomUrl,
      token: voiceData.token,
      userName: nickname || activeNickname || 'Player',
      startAudioOff: false,
      startVideoOff: true
    });

    call = nextCall;

    try {
      nextCall.setLocalVideo(false);
      nextCall.setLocalAudio(true);
    } catch (_) {}

    setVoiceState({
      status: 'connected',
      micOn: true,
      prepared: true,
      message: 'متصل'
    });

    updateParticipantsCount();

    return getVoiceSessionSnapshot();
  })()
    .catch((error) => {
      call = null;

      setVoiceState({
        status: cachedVoiceData ? 'idle' : 'error',
        micOn: false,
        prepared: Boolean(cachedVoiceData),
        message: cachedVoiceData ? 'جاهز للدخول' : getErrorMessage(error)
      });

      throw error;
    })
    .finally(() => {
      joinPromise = null;
    });

  return joinPromise;
}

export async function toggleVoiceMic({
  lobbyCode,
  nickname = 'Player'
} = {}) {
  if (!call || voiceState.status !== 'connected') {
    return joinVoiceNow({
      lobbyCode,
      nickname
    });
  }

  const nextMicState = !voiceState.micOn;

  try {
    call.setLocalAudio(nextMicState);

    setVoiceState({
      status: 'connected',
      micOn: nextMicState,
      prepared: true,
      message: nextMicState ? 'مفتوح' : 'مكتوم'
    });

    updateParticipantsCount();
  } catch (error) {
    setVoiceState({
      message: getErrorMessage(error)
    });
  }

  return getVoiceSessionSnapshot();
}

export async function leaveVoiceSession() {
  await destroyCurrentCall({ clearCache: true });
}