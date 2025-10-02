// Bootstrap Service - Enhanced with real API calls for updates and models
const { getApiClient } = require('../api/ApiClient');

// Semantic version comparison
const semverCompare = (a, b) => {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
};

// Fetch bootstrap info from API (enhanced with real API call)
async function fetchBootstrapInfo(currentVersion) {
  try {
    const apiClient = getApiClient();

    console.log(`Checking for updates (current version: ${currentVersion})`);

    // Call real API endpoint
    const response = await apiClient.get('/api/v1/updates/check', {
      params: {
        current_version: currentVersion,
        platform: process.platform,
        arch: process.arch
      }
    });

    if (response.success) {
      return {
        ok: true,
        currentVersion: response.current_version,
        latestVersion: response.latest_version,
        updateAvailable: response.update_available,
        downloadUrl: response.download_url,
        releaseNotes: response.release_notes,
        models: response.models || {},
        modelChecksums: response.model_checksums || {}
      };
    }

    // If API call failed but didn't throw, return current version info
    return {
      ok: true,
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      models: {},
      modelChecksums: {}
    };
  } catch (error) {
    console.error('Error fetching bootstrap info:', error);

    // Return offline fallback - don't block app startup
    return {
      ok: false,
      error: error.message,
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      offline: true,
      models: {
        // Fallback to local dummy scheme for development
        llm: 'dummy://models/llm/LFM2-350M-UD-Q2_K_XL.gguf',
        vlm: 'dummy://models/vlm/LFM2-VL-450M.Q2_K.gguf'
      },
      modelChecksums: {
        llm: '0000000000000000000000000000000000000000000000000000000000000000',
        vlm: '0000000000000000000000000000000000000000000000000000000000000000'
      }
    };
  }
}

// Check if update is available
function isUpdateAvailable(current, latest) {
  return semverCompare(latest, current) > 0;
}

module.exports = {
  fetchBootstrapInfo,
  isUpdateAvailable,
  semverCompare
};
