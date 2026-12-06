import * as Speech from 'expo-speech';

// 用系统 TTS 朗读西语（西班牙口音）。设备没有西语语音时，系统会用默认语音，不会报错。
export const speakSpanish = (text: string) => {
  try {
    Speech.stop();
    Speech.speak(text, { language: 'es-ES', rate: 0.9 });
  } catch (e) {
    console.warn('Speech failed:', e);
  }
};
