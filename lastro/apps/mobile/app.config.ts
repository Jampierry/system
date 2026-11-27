import type { ExpoConfig } from 'expo/config';

// Nome provisório do app: mude só aqui e em packages/ui/src/brand.ts.
const config: ExpoConfig = {
  name: 'Lastro',
  slug: 'lastro',
  scheme: 'lastro',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  plugins: [
    'expo-router',
    'expo-notifications',
    ['expo-image-picker', { photosPermission: 'O Lastro usa suas fotos só para anexar recibos aos lançamentos.' }],
  ],
  experiments: { typedRoutes: true },
};

export default config;
