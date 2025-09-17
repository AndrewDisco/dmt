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

// Download a file to destPath. Reports progress via onProgress({received, total, percent})
async function downloadToFile(url, destPath, onProgress = () => {}) {
  // Support a dummy scheme for development that simulates progress quickly
  if (url.startsWith('dummy://')) {
    ensureDirSync(path.dirname(destPath));
    await new Promise((resolve) => setTimeout(resolve, 200));
    const total = 5 * 1024 * 1024; // 5MB fake
    let received = 0;
    const chunk = Buffer.alloc(256 * 1024, 0); // 256KB
    const fd = fs.openSync(destPath + '.partial', 'w');
    const interval = setInterval(() => {
      if (received >= total) {
        clearInterval(interval);
        fs.closeSync(fd);
        fs.renameSync(destPath + '.partial', destPath);
        onProgress({ received: total, total, percent: 100 });
        return;
      }
      fs.writeSync(fd, chunk);
      received += chunk.length;
      const percent = Math.min(100, Math.round((received / total) * 100));
      onProgress({ received, total, percent });
    }, 50);
    return;
  }

  return new Promise((resolve, reject) => {
    try {
      ensureDirSync(path.dirname(destPath));
      const fileTmp = destPath + '.partial';
      const file = fs.createWriteStream(fileTmp);
      const client = selectClient(url);
      const req = client.get(url, (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          file.close();
          fs.rmSync(fileTmp, { force: true });
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }
        const total = Number(res.headers['content-length']) || 0;
        let received = 0;
        res.on('data', (chunk) => {
          file.write(chunk);
          received += chunk.length;
          const percent = total ? Math.round((received / total) * 100) : 0;
          onProgress({ received, total, percent });
        });
        res.on('end', () => {
          file.end(() => {
            fs.rename(fileTmp, destPath, (err) => {
              if (err) return reject(err);
              resolve();
            });
          });
        });
      });
      req.on('error', (err) => {
        try { file.close(); } catch {}
        try { fs.rmSync(fileTmp, { force: true }); } catch {}
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { downloadToFile };

