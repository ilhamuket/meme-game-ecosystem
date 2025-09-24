const webpack = require('webpack');

module.exports = function override(config, env) {
  // Tambahkan fallback untuk modul Node.js
  config.resolve.fallback = {
    ...config.resolve.fallback,
    assert: require.resolve('assert/'),
    buffer: require.resolve('buffer/'),
    crypto: require.resolve('crypto-browserify'),
    stream: require.resolve('stream-browserify'),
    zlib: require.resolve('browserify-zlib'),
    http: require.resolve('stream-http'),
    https: require.resolve('https-browserify'),
    url: require.resolve('url/'),
    vm: require.resolve('vm-browserify'),
    os: require.resolve('os-browserify/browser'),
    path: require.resolve('path-browserify'),
    fs: false, // Modul fs tidak bisa di-polyfill di browser
    async_hooks: false,
    child_process: false,
    net: false,
    tls: false,
  };

  // Tambahkan plugin untuk menyediakan variabel global
  config.plugins = [
    ...config.plugins,
    new webpack.ProvidePlugin({
      Buffer: ['buffer', 'Buffer'],
      process: 'process/browser',
    }),
  ];

  // Abaikan peringatan source map dari modul pihak ketiga
  config.ignoreWarnings = [
    (warning) => warning.message.includes('Failed to parse source map'),
  ];

  // Konfigurasi untuk resolusi modul yang lebih fleksibel
  config.resolve.extensions = [...config.resolve.extensions, '.ts', '.js'];
  config.module.rules.push({
    test: /\.m?js/,
    resolve: {
      fullySpecified: false,
    },
  });

  return config;
};
