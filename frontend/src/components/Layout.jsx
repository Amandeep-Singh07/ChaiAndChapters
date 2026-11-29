import { Footer } from "./Footer";
import { Header } from "./Header";
import { ToastContainer } from "./ToastContainer";

export function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col chai-paper-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-chai)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--accent-chai-contrast)]"
      >
        Skip to content
      </a>
      <Header />
      <main
        id="main-content"
        className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
      >
        {children}
      </main>
      <Footer />
      <ToastContainer />
    </div>
  );
}
