import type { NextConfig } from "next";

/**
 * Worker が返すページと API に付けるセキュリティヘッダ。
 * 静的ファイル（Workers の静的アセット）には Worker を通らないので public/_headers で付ける。
 * HSTS はサブドメインの使い方を確かめていないので includeSubDomains を付けない
 */
export const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
