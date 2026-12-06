const { createProxyMiddleware } = require('http-proxy-middleware');
module.exports = app => {
  app.use(createProxyMiddleware(['/api/city-outline', '/api/city-search', '/api/invitations'], { target: 'http://127.0.0.1:3001', changeOrigin: false }));
};
