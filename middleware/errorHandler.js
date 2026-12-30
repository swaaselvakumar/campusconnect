export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  console.error('[API Error]', err);

  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: 'A record with that unique value already exists.',
    });
  }

  if (err?.code === 'ECONNREFUSED' || err?.code === 'PROTOCOL_CONNECTION_LOST') {
    return res.status(503).json({
      error:
        'Database connection unavailable. Please make sure MySQL is running and run "npm run db:init".',
    });
  }

  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: err.issues?.[0]?.message || 'Validation failed.',
      details: err.issues,
    });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message || 'Request failed',
  });
}
