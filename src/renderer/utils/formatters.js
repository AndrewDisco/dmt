/**
 * Shared formatting utilities for the UI
 */

/**
 * Format bytes to human readable string
 * @param {number} bytes - Number of bytes
 * @returns {string} Formatted string (e.g., "1.5 MB")
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : 2)} ${sizes[i]}`;
}

/**
 * Format date string to locale string
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted date string
 */
export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleString();
}

/**
 * Format date to time only
 * @param {Date} date - Date object
 * @returns {string} Time string (HH:MM:SS)
 */
export function formatTime(date = new Date()) {
  return date.toLocaleTimeString();
}

/**
 * Format percentage
 * @param {number} value - Value between 0 and 1
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted percentage
 */
export function formatPercent(value, decimals = 1) {
  if (typeof value !== 'number') return '0%';
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Get filename from path
 * @param {string} filePath - Full file path
 * @returns {string} Filename
 */
export function getFileName(filePath) {
  if (!filePath) return '';
  return filePath.split('/').pop() || filePath.split('\\').pop() || filePath;
}

/**
 * Get folder name from path
 * @param {string} folderPath - Full folder path
 * @returns {string} Folder name
 */
export function getFolderName(folderPath) {
  if (!folderPath) return '';
  return folderPath.split('/').pop() || folderPath.split('\\').pop() || folderPath;
}

/**
 * Truncate string with ellipsis
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated string
 */
export function truncate(str, maxLength = 50) {
  if (!str || str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
}

// Default export for convenience
export default {
  formatFileSize,
  formatDate,
  formatTime,
  formatPercent,
  getFileName,
  getFolderName,
  truncate
};
