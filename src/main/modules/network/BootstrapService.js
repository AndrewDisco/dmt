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
  const startTime = Date.now();
  console.log(`[BootstrapService] Starting update check (current version: ${currentVersion}, platform: ${process.platform}, arch: ${process.arch})`);

  try {
    const apiClient = getApiClient();
    const endpoint = '/api/v1/updates/check';
    const params = {
      current_version: currentVersion,
      platform: process.platform,
      arch: process.arch
    };

    console.log(`[BootstrapService] Calling API: ${endpoint} with params:`, JSON.stringify(params));

    // Call real API endpoint
    const response = await apiClient.get(endpoint, { params });
    const elapsed = Date.now() - startTime;

    if (response.success) {
      const updateAvailable = response.update_available;
      console.log(`[BootstrapService] API response received in ${elapsed}ms - success: true, latestVersion: ${response.latest_version}, updateAvailable: ${updateAvailable}`);

      if (updateAvailable) {
        console.log(`[BootstrapService] Update available: ${currentVersion} -> ${response.latest_version}`);
        console.log(`[BootstrapService] Download URL: ${response.download_url}`);
      } else {
        console.log(`[BootstrapService] Application is up to date`);
      }

      const modelTypes = Object.keys(response.models || {});
      console.log(`[BootstrapService] Models info received: ${modelTypes.length > 0 ? modelTypes.join(', ') : 'none'}`);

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
    console.log(`[BootstrapService] API returned non-success response in ${elapsed}ms, using current version`);
    return {
      ok: true,
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      models: {},
      modelChecksums: {}
    };
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[BootstrapService] Error fetching bootstrap info after ${elapsed}ms:`, error.message);
    console.log(`[BootstrapService] Falling back to offline mode with dummy models`);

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
