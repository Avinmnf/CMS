import type { AppProps } from "next/app";
import "../styles/globals.css";

import { Outfit } from "next/font/google";
import { SidebarProvider } from "../context/SidebarContext";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";

const outfit = Outfit({
  subsets: ["latin"],
});

function AppWrapper({ Component, pageProps }: AppProps) {
  const { token, user, isLoading } = useAuth();

  // Show loading while checking auth status
  if (isLoading) return <div>Loading...</div>;

  // If not logged in, render the component as is (e.g. login page)
  if (!token || !user) return <Component {...pageProps} />;

  // User is logged in, render the app with providers
  return (
    <SocketProvider token={token} currentUserId={user.id}>
      <SidebarProvider>
        <ThemeProvider>
          <Component {...pageProps} />
        </ThemeProvider>
      </SidebarProvider>
    </SocketProvider>
  );
}

export default function MyApp(props: AppProps) {
  return (
    <div
      dir="rtl"
      lang="fa"
      className={`${outfit.className} font-shabnam dark:bg-gray-900`}
    >
      <AuthProvider>
        <AppWrapper {...props} />
      </AuthProvider>
    </div>
  );
}
