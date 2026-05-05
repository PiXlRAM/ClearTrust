/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // pdfjs-dist optionally references `canvas` (Node-only); not used in browser bundle
    config.resolve.alias = { ...config.resolve.alias, canvas: false }
    return config
  },
}

module.exports = nextConfig
