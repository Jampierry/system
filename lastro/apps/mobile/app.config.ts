import type { ExpoConfig } from 'expo/config';

// Nome provisório do app: mude só aqui e em packages/ui/src/brand.ts.
const config: ExpoConfig = {
  name: 'Lastro',
  slug: 'lastro',
  scheme: 'lastro',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  plugins: ['expo-router'],
  experiments: { typedRoutes: true },
};

export default config;
