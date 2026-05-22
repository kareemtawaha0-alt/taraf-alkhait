import Constants from 'expo-constants';

export function getServerUrl() {
  const envUrl = process.env.EXPO_PUBLIC_SERVER_URL;
  if (envUrl && envUrl.trim()) return envUrl.trim();

  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost || '';
  const host = hostUri.split(':')[0];
  if (host && host !== 'localhost') return `http://${host}:4000`;

  return 'http://localhost:4000';
}
