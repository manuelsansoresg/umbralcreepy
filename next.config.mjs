export default {
  devIndicators: false,
  serverExternalPackages: ["mysql2"],
  // Mantener el mismo origen que APP_URL para el acceso y las invitaciones.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www\\.umbralcreepy\\.com" }],
        destination: "https://umbralcreepy.com/:path*",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};
