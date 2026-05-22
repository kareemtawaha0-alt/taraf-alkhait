import * as Haptics from 'expo-haptics';

export async function tap() {
  try {
    await Haptics.selectionAsync();
  } catch (_) {}
}

export async function success() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (_) {}
}

export async function warning() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch (_) {}
}
