// logger.js — Simple structured logger.
// Replaces all console.log usage in production paths.
// Every log includes timestamp + calling context for traceability.

function formatTimestamp() {
  return new Date().toISOString();
}

function formatMessage(level, context, message) {
  return `[${formatTimestamp()}] [${level}] [${context}] ${message}`;
}

const logger = {
  info(context, message) {
    process.stdout.write(formatMessage('INFO', context, message) + '\n');
  },

  warn(context, message) {
    process.stdout.write(formatMessage('WARN', context, message) + '\n');
  },

  error(context, message, errorObject = null) {
    const baseMessage = formatMessage('ERROR', context, message);
    const errorDetail = errorObject ? ` | ${errorObject.message || errorObject}` : '';
    process.stderr.write(baseMessage + errorDetail + '\n');
  },
};

module.exports = logger;
