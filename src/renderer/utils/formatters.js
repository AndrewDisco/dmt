/**
<<<<<<< HEAD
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
=======
 * Shared utility functions for the renderer
 * Loaded globally as window.formatters
 */

(function(global) {
  'use strict';

  /**
   * Format bytes into human-readable file size
   * @param {number} bytes - Size in bytes
   * @returns {string} Formatted size string (e.g., "1.5 MB")
   */
  function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    const value = bytes / Math.pow(k, i);
    return `${value.toFixed(value >= 100 || i === 0 ? 0 : 2)} ${sizes[i]}`;
  }

  /**
   * Format a date string or Date object into a localized string
   * @param {string|Date} dateString - Date to format
   * @returns {string} Localized date string
   */
  function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleString();
  }

  /**
   * Format a date as relative time (e.g., "2 hours ago")
   * @param {string|Date} dateString - Date to format
   * @returns {string} Relative time string
   */
  function formatRelativeTime(dateString) {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';

    const now = new Date();
    const diffMs = now - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;

    return date.toLocaleDateString();
  }

  /**
   * Get the folder name from a full path
   * @param {string} folderPath - Full folder path
   * @returns {string} Folder name
   */
  function getFolderName(folderPath) {
    if (!folderPath) return '';
    const parts = folderPath.split(/[/\\]/);
    return parts[parts.length - 1] || folderPath;
  }

  /**
   * Get file extension from filename
   * @param {string} fileName - File name
   * @returns {string} File extension (lowercase, with dot)
   */
  function getFileExtension(fileName) {
    if (!fileName) return '';
    const lastDot = fileName.lastIndexOf('.');
    if (lastDot === -1) return '';
    return fileName.substring(lastDot).toLowerCase();
  }

  /**
   * Check if a file is a document type
   * @param {string} fileName - File name
   * @returns {boolean} True if document type
   */
  function isDocument(fileName) {
    const documentExtensions = [
      '.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm',
      '.css', '.js', '.ts', '.py', '.java', '.c', '.cpp', '.h',
      '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt',
      '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml',
      '.tex', '.rtf', '.doc', '.docx', '.pdf', '.odt', '.ott',
      '.ods', '.ots', '.odp', '.otp'
    ];
    return documentExtensions.includes(getFileExtension(fileName));
  }

  /**
   * Check if a file is an image type
   * @param {string} fileName - File name
   * @returns {boolean} True if image type
   */
  function isImage(fileName) {
    const imageExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif',
      '.svg', '.webp', '.ico', '.psd', '.ai', '.eps', '.raw',
      '.cr2', '.nef', '.orf', '.sr2'
    ];
    return imageExtensions.includes(getFileExtension(fileName));
  }

  /**
   * Check if a file is a document or image (processable by AI)
   * @param {string} fileName - File name
   * @returns {boolean} True if document or image
   */
  function isDocumentOrImage(fileName) {
    return isDocument(fileName) || isImage(fileName);
  }

  /**
   * Truncate text with ellipsis
   * @param {string} text - Text to truncate
   * @param {number} maxLength - Maximum length
   * @returns {string} Truncated text
   */
  function truncate(text, maxLength = 50) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Format a percentage value
   * @param {number} value - Value between 0 and 1
   * @param {number} decimals - Number of decimal places
   * @returns {string} Formatted percentage string
   */
  function formatPercent(value, decimals = 1) {
    if (value === null || value === undefined) return '0%';
    return `${(value * 100).toFixed(decimals)}%`;
  }

  /**
   * Format a number with locale-specific separators
   * @param {number} value - Number to format
   * @returns {string} Formatted number
   */
  function formatNumber(value) {
    if (value === null || value === undefined) return '0';
    return value.toLocaleString();
  }

  /**
   * Get CSS class for log accent based on type
   * @param {string} type - Log type (success, warning, error, info)
   * @returns {string} CSS class name
   */
  function getLogAccentClass(type) {
    const classes = {
      success: 'bg-emerald-500',
      warning: 'bg-amber-500',
      error: 'bg-rose-500',
      info: 'bg-slate-400'
    };
    return classes[type] || classes.info;
  }

  /**
   * Get CSS class for log text tone based on type
   * @param {string} type - Log type (success, warning, error, info)
   * @returns {string} CSS class name
   */
  function getLogToneClass(type) {
    const classes = {
      success: 'text-emerald-600',
      warning: 'text-amber-600',
      error: 'text-rose-600',
      info: 'text-slate-500'
    };
    return classes[type] || classes.info;
  }

  // Expose utilities globally
  global.formatters = {
    formatFileSize,
    formatBytes: formatFileSize, // Alias
    formatDate,
    formatRelativeTime,
    getFolderName,
    getFileExtension,
    isDocument,
    isImage,
    isDocumentOrImage,
    truncate,
    formatPercent,
    formatNumber,
    getLogAccentClass,
    getLogToneClass
  };

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
