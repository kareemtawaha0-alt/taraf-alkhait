import { getServerUrl } from '../config/server';

export async function getVoiceToken({ lobbyCode, nickname }) {
  const serverUrl = getServerUrl();

  const params = new URLSearchParams({
    room: lobbyCode,
    name: nickname || 'Player'
  });

  const response = await fetch(`${serverUrl}/voice/token?${params.toString()}`);
  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.message || 'تعذر تجهيز غرفة الصوت.');
  }

  return data;
}