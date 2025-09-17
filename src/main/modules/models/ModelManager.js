const fs = require('fs');
const path = require('path');
const { getModelsPath } = require('../../utils');
const { downloadToFile } = require('../network/DownloadManager');
const { createHash } = require('crypto');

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

async function ensureModel(type, url, onProgress, expectedSha256 = null) {
  const name = fileNameFromUrl(url);
  const destPath = path.join(modelDir(type), name);
  if (fs.existsSync(destPath)) return { downloaded: false, path: destPath };
  await downloadToFile(url, destPath, onProgress);
  // Skip verification for dummy downloads
  if (!url.startsWith('dummy://') && expectedSha256) {
    const ok = await verifySha256(destPath, expectedSha256);
    if (!ok) {
      try { fs.rmSync(destPath, { force: true }); } catch {}
      throw new Error('Checksum verification failed');
    }
  }
  return { downloaded: true, path: destPath };
}

async function ensureModels(models, sendUpdate, checksums = {}) {
  const results = {};
  for (const [type, url] of Object.entries(models || {})) {
    try {
      sendUpdate && sendUpdate('model-download-started', { type, url });
      const res = await ensureModel(type, url, (p) =>
        sendUpdate && sendUpdate('model-download-progress', { type, url, ...p })
      , checksums[type]);
      results[type] = res;
      sendUpdate && sendUpdate('model-download-completed', { type, url, path: res.path });
    } catch (error) {
      results[type] = { error: error.message };
      sendUpdate && sendUpdate('model-download-error', { type, url, error: error.message });
    }
  }
  return results;
}

function fileSha256(filePath) {
  return new Promise((resolve, reject) => {
    try {
      const hash = createHash('sha256');
      const stream = fs.createReadStream(filePath);
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', (err) => reject(err));
    } catch (err) {
      reject(err);
    }
  });
}

async function verifySha256(filePath, expected) {
  const hex = await fileSha256(filePath);
  return String(hex).toLowerCase() === String(expected).toLowerCase();
}

module.exports = { ensureModels, ensureModel, modelExists, fileNameFromUrl, verifySha256 };
