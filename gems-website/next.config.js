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

  // The home page moved from /home to /. The old address is kept as a
  // permanent redirect so existing links, bookmarks and search results still
  // land in the right place — browsers preserve the fragment across a
  // redirect, so /home#panels still reaches the panels section.
  async redirects() {
    return [{ source: '/home', destination: '/', permanent: true }];
  },
};

module.exports = nextConfig;
