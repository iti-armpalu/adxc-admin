import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // Realms hidden for launch: the page's code stays, but /realms goes to the overview for now.
    return [{ source: "/realms", destination: "/", permanent: false }];
  },
};

export default nextConfig;
