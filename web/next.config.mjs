export default {
  async rewrites() {
    return [{ source: '/api/:path*', destination: (process.env.IINICIA_API_URL || 'http://127.0.0.1:3001') + '/:path*' }];
  },
};
