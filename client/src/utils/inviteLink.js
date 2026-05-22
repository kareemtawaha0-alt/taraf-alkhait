import { Linking, Platform, Share } from 'react-native';

const CODE_REGEX = /^[A-Z0-9]{6}$/;

export function normalizeLobbyCode(value) {
  const code = String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

  return CODE_REGEX.test(code) ? code : '';
}

export function parseLobbyCodeFromUrl(url) {
  if (!url) return '';

  try {
    const parsed = new URL(url);
    const room =
      parsed.searchParams.get('room') ||
      parsed.searchParams.get('code') ||
      parsed.searchParams.get('lobby');

    const normalizedRoom = normalizeLobbyCode(room);
    if (normalizedRoom) return normalizedRoom;

    const match = String(url).match(/(?:room|code|lobby|join)[=/:-]([A-Za-z0-9]{6})/);
    return normalizeLobbyCode(match?.[1]);
  } catch (_) {
    const match = String(url).match(/(?:room|code|lobby|join)[=/:-]([A-Za-z0-9]{6})/);
    return normalizeLobbyCode(match?.[1]);
  }
}

export async function getInitialLobbyCodeFromUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return parseLobbyCodeFromUrl(window.location.href);
  }

  try {
    const initialUrl = await Linking.getInitialURL();
    return parseLobbyCodeFromUrl(initialUrl);
  } catch (_) {
    return '';
  }
}

export function buildInviteLink(lobbyCode) {
  const code = normalizeLobbyCode(lobbyCode);

  if (!code) return '';

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    return `${baseUrl}?room=${code}`;
  }

  return `https://taraf-alkhayt.app/?room=${code}`;
}

export async function shareInviteLink(lobbyCode) {
  const link = buildInviteLink(lobbyCode);

  if (!link) {
    return { type: 'invalid', link: '' };
  }

  const message = `انضم لغرفة طرف الخيط:\n${link}`;

  if (Platform.OS === 'web') {
    try {
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        await navigator.share({
          title: 'دعوة للعبة طرف الخيط',
          text: 'انضم لغرفة طرف الخيط',
          url: link
        });

        return { type: 'shared', link };
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(link);
        return { type: 'copied', link };
      }

      return { type: 'manual', link };
    } catch (_) {
      return { type: 'cancelled', link };
    }
  }

  try {
    await Share.share({
      title: 'دعوة للعبة طرف الخيط',
      message
    });

    return { type: 'shared', link };
  } catch (_) {
    return { type: 'cancelled', link };
  }
}