import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Home, Search } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-dark px-6">
      <div className="text-center max-w-md">
        <p className="font-serif text-7xl sm:text-8xl font-bold tracking-tight text-crimson">
          404
        </p>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">
          Page not found
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-sm bg-crimson px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-300 hover:bg-crimson-dark"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Return home
          </Link>
          <Link
            to="/store"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-sm border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors duration-300 hover:bg-accent"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Browse the store
          </Link>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
