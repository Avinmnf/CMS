import type { AppProps } from "next/app";
import "../styles/globals.css";

import { Outfit } from "next/font/google";
import { SidebarProvider } from "../context/SidebarContext";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";

const outfit = Outfit({
  subsets: ["latin"],
});

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <div
      dir="rtl"
      lang="fa"
      className={`${outfit.className} font-shabnam dark:bg-gray-900`}
    >
      <AuthProvider>
        <ThemeProvider>
          <SidebarProvider>
            <Component {...pageProps} />
          </SidebarProvider>
        </ThemeProvider>
      </AuthProvider>
    </div>
  );
}
