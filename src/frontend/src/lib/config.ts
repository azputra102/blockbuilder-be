// lib/config.ts - Centralized configuration
interface Config {
  apiUrl: string;
  environment: 'development' | 'staging' | 'production';
  enableDebug: boolean;
  buildId?: string;
  buildNumber?: string;
}

const getConfig = (): Config => {
  const environment = (process.env.NEXT_PUBLIC_ENVIRONMENT as Config['environment']) || 'development';

  const configs: Record<Config['environment'], Config> = {
    development: {
      apiUrl: process.env.NEXT_PUBLIC_API_URL  || '',
      environment: 'development',
      enableDebug: true,
    },
    staging: {
      apiUrl: process.env.NEXT_PUBLIC_API_URL  || '',
      environment: 'staging',
      enableDebug: true,
      buildId: process.env.NEXT_PUBLIC_BUILD_ID,
      buildNumber: process.env.NEXT_PUBLIC_BUILD_NUMBER,
    },
    production: {
      apiUrl: process.env.NEXT_PUBLIC_API_URL || '',
      environment: 'production',
      enableDebug: false,
      buildId: process.env.NEXT_PUBLIC_BUILD_ID,
      buildNumber: process.env.NEXT_PUBLIC_BUILD_NUMBER,
    }
  };

  return configs[environment] || configs.development;
};

export default getConfig();