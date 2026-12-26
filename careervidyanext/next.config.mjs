/** @type {import('next').NextConfig} */
// One policy for the whole site. frame-ancestors differs only for /preview/* (admin preview
// frames, allowed inside our own admin panel). frame-src allows blob: for the in-page
// resume / PDF viewer.
const csp = (frameAncestors) =>
  [
              "default-src 'self'",

              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://www.googletagmanager.com https://*.googletagmanager.com https://tagmanager.google.com https://www.google-analytics.com",

              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://tagmanager.google.com",

              "font-src 'self' https://fonts.gstatic.com data:",

              "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com https://upload.wikimedia.org https://www.google-analytics.com https://www.googletagmanager.com https://*.googletagmanager.com https://*.google-analytics.com https://ssl.gstatic.com https://www.gstatic.com https://www.google.com https://www.google.co.in",

              "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://stats.g.doubleclick.net",

              "frame-src 'self' blob: https://www.googletagmanager.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",

              `frame-ancestors ${frameAncestors}`,

              "base-uri 'self'",

              "object-src 'none'",
            ].join("; ");

const nextConfig = {
  
  poweredByHeader: false,

  compress: true,

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },

  experimental: {
    staleTimes: {
      dynamic: 300,
      static: 3600,
    },
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value:
              "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Content-Security-Policy", value: csp("'none'") },
        ],
      },
      {
        // Admin page preview: may be shown inside our own admin panel only.
        source: "/preview/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: csp("'self'") },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.careervidya.in",
          },
        ],
        destination: "https://careervidya.in/:path*",
        permanent: true,
      },
      {
        source: "/Home",
        destination: "/",
        permanent: true,
      },
      {
        source: "/home",
        destination: "/",
        permanent: true,
      },
    ];
  },

  async rewrites() {
    // Backend address only from the environment (careervidyanext/.env.local, docker, CI).
    // It is used here on the server side and never sent to the browser.
    const apiUrl = process.env.API_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:8080");
    if (!apiUrl) throw new Error("API_URL is not set — put it in the environment (e.g. http://api:8080 in docker).");

    // Everything the browser needs from the backend goes through this site's
    // own domain, so the backend address is never visible in the browser.
    // (In production nginx serves these paths directly; see deploy/nginx/host/careervidya.conf.)
    return [
      { source: "/api/v1/:path*", destination: `${apiUrl}/api/v1/:path*` },
      { source: "/uploads/:path*", destination: `${apiUrl}/uploads/:path*` },
      // Next strips the trailing slash; Socket.IO needs it back.
      { source: "/socket.io", destination: `${apiUrl}/socket.io/` },
      { source: "/socket.io/:path*", destination: `${apiUrl}/socket.io/:path*` },
    ];
  },
};

export default nextConfig;
