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

// Dummy bootstrap fetch; swap with real network call later
async function fetchBootstrapInfo(currentVersion) {
  // Pretend to call a remote unauthenticated API and return bootstrap info
  // Provide latest app version and model URLs
  return {
    ok: true,
    currentVersion,
    latestVersion: '1.1.0',
    // Where to download the new version (release page or direct link)
    downloadUrl: 'https://example.com/dmt/releases/1.1.0',
    models: {
      // Use dummy scheme to simulate downloads during development
      llm: 'dummy://models/llm/LFM2-350M-UD-Q2_K_XL.gguf',
      vlm: 'dummy://models/vlm/LFM2-VL-450M.Q2_K.gguf'
    },
    modelChecksums: {
      // Not used for dummy scheme; present for shape
      llm: '0000000000000000000000000000000000000000000000000000000000000000',
      vlm: '0000000000000000000000000000000000000000000000000000000000000000'
    }
  };
}

function isUpdateAvailable(current, latest) {
  return semverCompare(latest, current) > 0;
}

module.exports = {
  fetchBootstrapInfo,
  isUpdateAvailable,
  semverCompare
};
