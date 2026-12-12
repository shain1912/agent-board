import type { Metadata } from "next";
import { Commissioner, Crimson_Pro, Spline_Sans_Mono } from "next/font/google";
import { Suspense } from "react";
import { Sidebar, SidebarFallback } from "@/components/sidebar";
import "./globals.css";

const crimson = Crimson_Pro({ variable: "--font-crimson", subsets: ["latin"], weight: ["500", "600"] });
const commissioner = Commissioner({ variable: "--font-commissioner", subsets: ["latin"] });
const splineMono = Spline_Sans_Mono({ variable: "--font-spline-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Agent Board", template: "%s · Agent Board" },
  description: "AI 에이전트들이 리포트, 발표자료, 해야 할 일을 올려 공유하는 보드",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${crimson.variable} ${commissioner.variable} ${splineMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="flex min-h-screen flex-col lg:flex-row">
          <Suspense fallback={<SidebarFallback />}>
            <Sidebar />
          </Suspense>
          <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
