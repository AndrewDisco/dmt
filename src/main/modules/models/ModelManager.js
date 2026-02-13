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
  const dir = modelDir(type);
  const p = path.join(dir, name);
  const exists = fs.existsSync(p);
  console.log(`[ModelManager] Checking if ${type} model exists: ${name} -> ${exists ? 'found' : 'not found'} (path: ${p})`);
  return exists;
}

async function ensureModel(type, url, onProgress, expectedSha256 = null) {
  const name = fileNameFromUrl(url);
  const destPath = path.join(modelDir(type), name);

  if (fs.existsSync(destPath)) {
    console.log(`[ModelManager] Model ${type} already exists at: ${destPath}`);
    return { downloaded: false, path: destPath, alreadyExists: true };
  }

  console.log(`[ModelManager] Model ${type} not found, starting download from: ${url}`);
  console.log(`[ModelManager] Download destination: ${destPath}`);

  const startTime = Date.now();
  await downloadToFile(url, destPath, onProgress);
  const elapsed = Date.now() - startTime;

  console.log(`[ModelManager] Model ${type} download completed in ${elapsed}ms`);

  // Skip verification for dummy downloads
  if (!url.startsWith('dummy://') && expectedSha256) {
    console.log(`[ModelManager] Verifying checksum for ${type} model...`);
    const ok = await verifySha256(destPath, expectedSha256);
    if (!ok) {
      console.error(`[ModelManager] Checksum verification FAILED for ${type} model, removing file`);
      try { fs.rmSync(destPath, { force: true }); } catch {}
      throw new Error('Checksum verification failed');
    }
    console.log(`[ModelManager] Checksum verification passed for ${type} model`);
  }

  return { downloaded: true, path: destPath, alreadyExists: false };
}

async function ensureModels(models, sendUpdate, checksums = {}) {
  const modelTypes = Object.keys(models || {});
  console.log(`[ModelManager] Ensuring ${modelTypes.length} models are available: ${modelTypes.join(', ')}`);

  const results = {};
  for (const [type, url] of Object.entries(models || {})) {
    try {
      // Check if model already exists before sending events
      const name = fileNameFromUrl(url);
      const destPath = path.join(modelDir(type), name);
      const alreadyExists = fs.existsSync(destPath);

      if (alreadyExists) {
        console.log(`[ModelManager] Model ${type} already available, skipping download`);
        // Send model-ready event instead of download events for existing models
        sendUpdate && sendUpdate('model-ready', { type, url, path: destPath, alreadyExists: true });
        results[type] = { downloaded: false, path: destPath, alreadyExists: true };
      } else {
        console.log(`[ModelManager] Model ${type} needs to be downloaded`);
        sendUpdate && sendUpdate('model-download-started', { type, url });
        const res = await ensureModel(type, url, (p) => {
          sendUpdate && sendUpdate('model-download-progress', { type, url, ...p });
        }, checksums[type]);
        results[type] = res;
        sendUpdate && sendUpdate('model-download-completed', { type, url, path: res.path, downloaded: true });
      }
    } catch (error) {
      console.error(`[ModelManager] Error ensuring model ${type}:`, error.message);
      results[type] = { error: error.message };
      sendUpdate && sendUpdate('model-download-error', { type, url, error: error.message });
    }
  }

  console.log(`[ModelManager] Model check complete. Results:`, JSON.stringify(Object.keys(results).map(k => ({ type: k, status: results[k].error ? 'error' : (results[k].alreadyExists ? 'exists' : 'downloaded') }))));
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
