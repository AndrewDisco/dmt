const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

function ensureDirSync(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function selectClient(url) {
  return url.startsWith('https') ? https : http;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Download a file to destPath. Reports progress via onProgress({received, total, percent})
async function downloadToFile(url, destPath, onProgress = () => {}) {
  const fileName = path.basename(destPath);
  console.log(`[DownloadManager] Starting download: ${fileName}`);
  console.log(`[DownloadManager] URL: ${url}`);
  console.log(`[DownloadManager] Destination: ${destPath}`);

  // Support a dummy scheme for development that simulates progress quickly
  if (url.startsWith('dummy://')) {
    console.log(`[DownloadManager] Using dummy download mode for development`);
    ensureDirSync(path.dirname(destPath));
    await new Promise((resolve) => setTimeout(resolve, 200));
    const total = 5 * 1024 * 1024; // 5MB fake
    let received = 0;
    const chunk = Buffer.alloc(256 * 1024, 0); // 256KB
    const fd = fs.openSync(destPath + '.partial', 'w');
    let lastLogPercent = 0;
    const interval = setInterval(() => {
      if (received >= total) {
        clearInterval(interval);
        fs.closeSync(fd);
        fs.renameSync(destPath + '.partial', destPath);
        onProgress({ received: total, total, percent: 100 });
        console.log(`[DownloadManager] Dummy download completed: ${fileName}`);
        return;
      }
      fs.writeSync(fd, chunk);
      received += chunk.length;
      const percent = Math.min(100, Math.round((received / total) * 100));
      onProgress({ received, total, percent });
      // Log at 25%, 50%, 75% milestones
      if (percent >= lastLogPercent + 25) {
        lastLogPercent = Math.floor(percent / 25) * 25;
        console.log(`[DownloadManager] Download progress: ${percent}% (${formatBytes(received)}/${formatBytes(total)})`);
      }
    }, 50);
    return;
  }

  const startTime = Date.now();
  return new Promise((resolve, reject) => {
    try {
      ensureDirSync(path.dirname(destPath));
      const fileTmp = destPath + '.partial';
      const file = fs.createWriteStream(fileTmp);
      const client = selectClient(url);
      let lastLogPercent = 0;

      console.log(`[DownloadManager] Initiating HTTP request...`);

      const req = client.get(url, (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          console.error(`[DownloadManager] HTTP error ${res.statusCode} for ${url}`);
          file.close();
          fs.rmSync(fileTmp, { force: true });
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }

        const total = Number(res.headers['content-length']) || 0;
        console.log(`[DownloadManager] Response received - Status: ${res.statusCode}, Size: ${formatBytes(total)}`);

        let received = 0;
        res.on('data', (chunk) => {
          file.write(chunk);
          received += chunk.length;
          const percent = total ? Math.round((received / total) * 100) : 0;
          onProgress({ received, total, percent });
          // Log at 25%, 50%, 75% milestones
          if (percent >= lastLogPercent + 25) {
            lastLogPercent = Math.floor(percent / 25) * 25;
            console.log(`[DownloadManager] Download progress: ${percent}% (${formatBytes(received)}/${formatBytes(total)})`);
          }
        });
        res.on('end', () => {
          file.end(() => {
            fs.rename(fileTmp, destPath, (err) => {
              if (err) {
                console.error(`[DownloadManager] Error renaming temp file:`, err.message);
                return reject(err);
              }
              const elapsed = Date.now() - startTime;
              const speed = received / (elapsed / 1000);
              console.log(`[DownloadManager] Download completed: ${fileName} (${formatBytes(received)} in ${(elapsed / 1000).toFixed(1)}s, ${formatBytes(speed)}/s)`);
              resolve();
            });
          });
        });
      });
      req.on('error', (err) => {
        console.error(`[DownloadManager] Download failed:`, err.message);
        try { file.close(); } catch {}
        try { fs.rmSync(fileTmp, { force: true }); } catch {}
        reject(err);
      });
    } catch (err) {
      console.error(`[DownloadManager] Exception during download:`, err.message);
      reject(err);
    }
  });
}

module.exports = { downloadToFile };

