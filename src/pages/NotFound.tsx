import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative z-0">
      <div className="blur-overlay"></div>
      <div className="text-center blockchain-card glass-morphism p-12 rounded-2xl relative z-10 max-w-md w-full border-primary/20">
        <h1 className="text-6xl font-bold mb-4 blockchain-text-gradient">404</h1>
        <p className="text-xl text-muted-foreground mb-8">Oops! The page you're looking for was not found on the blockchain.</p>
        <a href="/" className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 blockchain-gradient hover:blockchain-glow text-primary-foreground w-full">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
