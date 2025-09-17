const fs = require('fs');
const path = require('path');
const { getModelsPath } = require('../../utils');
const { downloadToFile } = require('../network/DownloadManager');

function modelDir(type) {
  return path.join(getModelsPath(), type);
}

function fileNameFromUrl(url) {
  try {
    const u = new URL(url);
    return path.basename(u.pathname);
  } catch {
    // Fallback if URL parsing fails
    return path.basename(url);
  }
}

function modelExists(type, url) {
  const name = fileNameFromUrl(url);
  const p = path.join(modelDir(type), name);
  return fs.existsSync(p);
}

async function ensureModel(type, url, onProgress) {
  const name = fileNameFromUrl(url);
  const destPath = path.join(modelDir(type), name);
  if (fs.existsSync(destPath)) return { downloaded: false, path: destPath };
  await downloadToFile(url, destPath, onProgress);
  return { downloaded: true, path: destPath };
}

async function ensureModels(models, sendUpdate) {
  const results = {};
  for (const [type, url] of Object.entries(models || {})) {
    try {
      sendUpdate && sendUpdate('model-download-started', { type, url });
      const res = await ensureModel(type, url, (p) =>
        sendUpdate && sendUpdate('model-download-progress', { type, url, ...p })
      );
      results[type] = res;
      sendUpdate && sendUpdate('model-download-completed', { type, url, path: res.path });
    } catch (error) {
      results[type] = { error: error.message };
      sendUpdate && sendUpdate('model-download-error', { type, url, error: error.message });
    }
  }
  return results;
}

module.exports = { ensureModels, ensureModel, modelExists, fileNameFromUrl };

