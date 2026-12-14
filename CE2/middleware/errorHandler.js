/**
 * Centralized Error Handling Middleware
 */
export const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Internal Server Error';

  // Handle Mongoose Bad ObjectId / Cast Error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid format for field: ${err.path}`;
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(val => val.message).join(', ');
  }

  // Handle MongoDB Duplicate Key Error (E11000)
  if (err.code === 11000) {
    statusCode = 400;
    const bulkErr = err.writeErrors?.[0]?.err || err.writeErrors?.[0];
    const keySource =
      err.keyValue ||
      err.keyPattern ||
      bulkErr?.keyValue ||
      bulkErr?.keyPattern ||
      {};
    let field = Object.keys(keySource)[0];
    if (!field && typeof err.message === 'string') {
      const indexMatch = err.message.match(/index:\s+([^\s]+)/);
      if (indexMatch) {
        field = indexMatch[1].replace(/_\d+$/, '');
      }
    }
    message = `Duplicate value entered for ${field || 'field'}. It must be unique.`;
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Error] ${statusCode} - ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
