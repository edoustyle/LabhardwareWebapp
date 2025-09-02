import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'tcc-webapp-ionic',
  webDir: 'dist',
  plugins: {
    Camera: {
      // Configurações específicas do plugin Camera
      // Por exemplo, você pode definir a qualidade da imagem
      quality: 90,
    },
  },
};

export default config;
