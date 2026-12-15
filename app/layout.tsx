import type { Metadata } from "next";
import "./globals.css";
import "./writing.css";
export const metadata: Metadata = {
  title: "尺素 · 见字如晤",
  description: "写给所爱之人，也写给时光里的自己。读世界的诗，写一封自己的信。",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
