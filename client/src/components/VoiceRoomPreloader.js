import React from 'react';
import { View } from 'react-native';

// مؤقتاً: روم الصوت مؤجل.
// وجود هذا الملف يمنع كسر Metro إذا RoleSelectionScreen ما زال يستورده.
export default function VoiceRoomPreloader() {
  return <View style={{ display: 'none' }} />;
}
