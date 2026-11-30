/* eslint-disable no-unused-vars */
module.exports = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  // Error bisnis (4xx) sudah diharapkan oleh pemanggil — tidak perlu di-log sebagai kegagalan server.
  if (status >= 500) console.error('🔥', err);
  res.status(status).json({
    message: err.message || 'Terjadi kesalahan pada server',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};
