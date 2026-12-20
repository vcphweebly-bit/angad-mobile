import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thecodewright.angadai',
  appName: 'AngadAI',
  webDir: 'dist',
  backgroundColor: '#0e0906',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0e0906',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
