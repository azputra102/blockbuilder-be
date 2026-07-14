// components/EnvironmentBanner.tsx - Show environment info
import React from "react";
import config from "@/lib/config";

const EnvironmentBanner: React.FC = () => {
  if (config.environment === "staging") {
    return (
      <div className="bg-orange-500 text-white text-center py-2 text-sm font-bold">
        🧪 STAGING ENVIRONMENT - Connected to: {config.apiUrl}
        {config.buildNumber && (
          <span className="ml-2 opacity-75">Build #{config.buildNumber}</span>
        )}
      </div>
    );
  }

  if (config.environment === "development") {
    return (
      <div className="bg-blue-500 text-white text-center py-2 text-sm font-bold">
        🔧 DEVELOPMENT - API: {config.apiUrl}
      </div>
    );
  }

  return null;
};

export default EnvironmentBanner;