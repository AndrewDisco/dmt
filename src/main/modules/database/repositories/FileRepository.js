/**
 * Repository for file-related database operations
 */

class FileRepository {
  constructor(db) {
    this.db = db;
  }

  addFile(filePath) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        INSERT OR IGNORE INTO files
        (filepath, parent_folder_id, annotation, sha3_hash, file_size, processing_status, quality_score, summary, file_type, processing_method, text_length, chunk_count, page_count, source_modified_at, processed_at, last_seen_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now'))
      `);

      stmt.run([
        filePath,
        null, null, null, null, null, null, null, null, null, null, null, null, null, null
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });

      stmt.finalize();
    });
  }

  updateHashAndMetadata(fileId, sha3Hash, fileSize) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        UPDATE files
        SET sha3_hash = ?, file_size = ?, updated_at = datetime('now')
        WHERE id = ?
      `);

      stmt.run([sha3Hash, fileSize, fileId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes);
        }
      });

      stmt.finalize();
    });
  }

  getByPath(filePath) {
    return new Promise((resolve, reject) => {
      this.db.get(`SELECT * FROM files WHERE filepath = ?`, [filePath], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  saveProcessingRecord(filePath, data) {
    return new Promise((resolve, reject) => {
      const nowIso = new Date().toISOString();
      const processedAt = data.processedAt || nowIso;
      const lastSeenAt = data.lastSeenAt || nowIso;

      const updateSql = `
        UPDATE files
        SET sha3_hash = ?,
            file_size = ?,
            processing_status = ?,
            quality_score = ?,
            summary = ?,
            file_type = ?,
            processing_method = ?,
            text_length = ?,
            chunk_count = ?,
            page_count = ?,
            source_modified_at = ?,
            processed_at = ?,
            last_seen_at = ?,
            updated_at = datetime('now')
        WHERE filepath = ?
      `;

      const params = [
        data.hash || null,
        data.size || null,
        data.processingStatus || 'completed',
        typeof data.qualityScore === 'number' ? data.qualityScore : null,
        data.summary || null,
        data.fileType || null,
        data.processingMethod || null,
        data.textLength || null,
        data.chunkCount || null,
        data.pageCount || null,
        data.sourceModifiedAt || null,
        processedAt,
        lastSeenAt,
        filePath
      ];

      this.db.run(updateSql, params, function(updateErr) {
        if (updateErr) {
          return reject(updateErr);
        }

        if (this.changes && this.changes > 0) {
          return resolve(this.changes);
        }

        const insertSql = `
          INSERT INTO files
          (filepath, parent_folder_id, annotation, sha3_hash, file_size, processing_status, quality_score, summary, file_type, processing_method, text_length, chunk_count, page_count, source_modified_at, processed_at, last_seen_at, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `;

        const annotation = Object.prototype.hasOwnProperty.call(data, 'annotation') ? data.annotation : null;

        this.db.run(
          insertSql,
          [
            filePath,
            null,
            annotation,
            data.hash || null,
            data.size || null,
            data.processingStatus || 'completed',
            typeof data.qualityScore === 'number' ? data.qualityScore : null,
            data.summary || null,
            data.fileType || null,
            data.processingMethod || null,
            data.textLength || null,
            data.chunkCount || null,
            data.pageCount || null,
            data.sourceModifiedAt || null,
            processedAt,
            lastSeenAt
          ],
          function(insertErr) {
            if (insertErr) {
              reject(insertErr);
            } else {
              resolve(this.lastID);
            }
          }
        );
      }.bind(this));
    });
  }

  updateRecord(fileId, data) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        UPDATE files
        SET annotation = ?, sha3_hash = ?, file_size = ?, processing_status = ?, quality_score = ?, summary = ?, file_type = ?, processing_method = ?, text_length = ?, chunk_count = ?, page_count = ?, updated_at = datetime('now')
        WHERE id = ?
      `);

      stmt.run([
        data.annotation || null,
        data.hash || null,
        data.size || null,
        data.processingStatus || null,
        data.qualityScore || null,
        data.summary || null,
        data.fileType || null,
        data.processingMethod || null,
        data.textLength || null,
        data.chunkCount || null,
        data.pageCount || null,
        fileId
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes);
        }
      });

      stmt.finalize();
    });
  }

  setAnnotation(filePath, annotation) {
    return this.addFile(filePath).then(() => {
      return new Promise((resolve, reject) => {
        this.db.run(
          `UPDATE files SET annotation = ?, updated_at = datetime('now') WHERE filepath = ?`,
          [annotation, filePath],
          function(err) {
            if (err) {
              reject(err);
            } else {
              resolve(this.changes);
            }
          }
        );
      });
    });
  }

  getAnnotation(filePath) {
    return new Promise((resolve, reject) => {
      this.db.get(`SELECT annotation FROM files WHERE filepath = ?`, [filePath], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row ? row.annotation : null);
        }
      });
    });
  }

  markSeen(filePath, seenAt = new Date().toISOString()) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `UPDATE files SET last_seen_at = ?, updated_at = datetime('now') WHERE filepath = ?`,
        [seenAt, filePath],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        }
      );
    });
  }

  updateProcessingStatus(filePath, status) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `UPDATE files SET processing_status = ?, updated_at = datetime('now') WHERE filepath = ?`,
        [status, filePath],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        }
      );
    });
  }
}

module.exports = FileRepository;
