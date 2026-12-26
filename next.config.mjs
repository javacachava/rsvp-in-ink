/** @type {import('next').NextConfig} */
const demo = process.env.DEMO_BASE ? {output:'export',basePath:process.env.DEMO_BASE.replace(/\/$/,''),distDir:'.next-demo',images:{unoptimized:true},env:{NEXT_PUBLIC_DEMO_BASE:process.env.DEMO_BASE.replace(/\/$/,'')}} : {};
const config = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  ...demo,
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: true,
  devIndicators: false,
  turbopack: {root: process.cwd()},
};
export default config;
