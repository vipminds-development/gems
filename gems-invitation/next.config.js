/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Hostinger caps processes per account (threads count too), and all three
  // GEMS apps share that cap. A Next build otherwise forks one worker per CPU
  // core of the shared server, which is enough on its own to hit the limit.
  experimental: {
    cpus: 1,
    workerThreads: false,
    webpackBuildWorker: false,
  },
};

module.exports = nextConfig;
