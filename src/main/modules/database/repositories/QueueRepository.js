/**
 * Repository for processing queue database operations
 */

class QueueRepository {
  constructor(db) {
    this.db = db;
  }

  addToQueue(fileId, metadata = null) {
    return new Promise((resolve, reject) => {
      this.db.get(
        `SELECT id FROM processing_queue WHERE file_id = ? AND status IN ('pending','processing')`,
        [fileId],
        (selectErr, row) => {
          if (selectErr) {
            return reject(selectErr);
          }
          if (row) {
            return resolve(row.id);
          }

          const stmt = this.db.prepare(`
            INSERT INTO processing_queue
            (file_id, status, metadata, queued_at)
            VALUES (?, 'pending', ?, datetime('now'))
          `);

          stmt.run([fileId, metadata], function(err) {
            if (err) {
              reject(err);
            } else {
              resolve(this.lastID);
            }
          });

          stmt.finalize();
        }
      );
    });
  }

  getPending(limit = null) {
    return new Promise((resolve, reject) => {
      const limitClause = typeof limit === 'number' ? ' LIMIT ?' : '';
      const sql = `
        SELECT pq.id, pq.file_id, pq.status, pq.quality_score, pq.metadata, pq.queued_at, pq.processed_at,
               f.filepath, f.annotation, f.sha3_hash, f.file_size, f.created_at, f.updated_at,
               f.processing_status, f.quality_score as file_quality_score, f.summary, f.file_type,
               f.processing_method, f.text_length, f.chunk_count, f.page_count,
               f.source_modified_at, f.processed_at as file_processed_at, f.last_seen_at
        FROM processing_queue pq
        JOIN files f ON pq.file_id = f.id
        WHERE pq.status = 'pending'
        ORDER BY pq.queued_at ASC${limitClause}
      `;
      const params = typeof limit === 'number' ? [limit] : [];
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  updateStatus(queueId, status, qualityScore = null, metadata = null) {
    return new Promise((resolve, reject) => {
      let stmt;

      if (qualityScore !== null || metadata !== null) {
        stmt = this.db.prepare(`
          UPDATE processing_queue
          SET status = ?, quality_score = ?, metadata = ?, processed_at = datetime('now')
          WHERE id = ?
        `);
        stmt.run([status, qualityScore, metadata, queueId], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        });
      } else {
        stmt = this.db.prepare(`
          UPDATE processing_queue
          SET status = ?, processed_at = datetime('now')
          WHERE id = ?
        `);
        stmt.run([status, queueId], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        });
      }

      stmt.finalize();
    });
  }

  logError(filePath, errorMessage) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        INSERT INTO processing_errors
        (file_path, error_message, created_at)
        VALUES (?, ?, datetime('now'))
      `);

      stmt.run([filePath, errorMessage], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });

      stmt.finalize();
    });
  }
}

module.exports = QueueRepository;
