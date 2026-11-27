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
  // Identificadores provisórios: troque quando o nome final do app for escolhido.
  ios: { bundleIdentifier: 'app.lastro.mobile', supportsTablet: false },
  android: { package: 'app.lastro.mobile' },
  experiments: { typedRoutes: true },
};

export default config;
