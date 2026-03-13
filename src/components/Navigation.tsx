import React, { useState } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { Shield, Upload, Search, LayoutDashboard, Menu, X, Tag, Info, Mail, Key } from 'lucide-react';
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import { SignInDropdown } from './SignInDropdown';
import { UserPortalBadge } from './UserPortalBadge';
import { UserAuthModal } from '@/components/UserAuthModal';

export const Navigation = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
    const [isScrolled, setIsScrolled] = useState<boolean>(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [authAnchor, setAuthAnchor] = useState<DOMRect | null>(null);
    const location = useLocation();
    
    // We want inside pages to always look a bit "scrolled" or at least have background
    // If not on index, we might want a solid background regardless of scroll.
    const isInsidePage = location.pathname !== '/';

    const { scrollY } = useScroll();
    useMotionValueEvent(scrollY, "change", (latest) => {
        setIsScrolled(latest > 10);
    });

    const headerVariants = {
        top: {
            backgroundColor: isInsidePage ? "hsl(var(--background) / 0.7)" : "transparent",
            backdropFilter: isInsidePage ? "blur(20px)" : "blur(0px)",
            boxShadow: isInsidePage ? '0 4px 20px rgba(0, 0, 0, 0.1)' : 'none',
        },
        scrolled: {
            backgroundColor: "hsl(var(--background) / 0.7)",
            backdropFilter: "blur(20px)",
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
        }
    };

    return (
        <>
            <motion.header
                variants={headerVariants}
                initial="top"
                animate={isScrolled ? "scrolled" : "top"}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="glass-effect fixed top-0 w-full z-50 border-b border-white/10"
            >
                <nav className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link to="/" className="flex items-center space-x-2">
                        <Shield className="h-8 w-8 text-primary" />
                        <span className="text-xl font-bold text-foreground">BlockCert</span>
                    </Link>

                    <div className="hidden md:flex items-center space-x-8">
                        <NavLink to="/upload" className={({ isActive }) => isActive ? 'text-primary font-medium flex items-center space-x-1' : 'text-muted-foreground hover:text-foreground flex items-center space-x-1'}>
                            <Upload className="h-4 w-4" />
                            <span>Upload</span>
                        </NavLink>
                        <SignedIn>
                            <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'text-primary font-medium flex items-center space-x-1' : 'text-muted-foreground hover:text-foreground flex items-center space-x-1'}>
                                <LayoutDashboard className="h-4 w-4" />
                                <span>Dashboard</span>
                            </NavLink>
                        </SignedIn>
                        <NavLink to="/verify" className={({ isActive }) => isActive ? 'text-primary font-medium flex items-center space-x-1' : 'text-muted-foreground hover:text-foreground flex items-center space-x-1'}>
                            <Search className="h-4 w-4" />
                            <span>Verify</span>
                        </NavLink>
                        <a href="/#pricing" className="text-muted-foreground hover:text-foreground flex items-center space-x-1">
                            <Tag className="h-4 w-4" />
                            <span>Pricing</span>
                        </a>
                        <a href="/#about" className="text-muted-foreground hover:text-foreground flex items-center space-x-1">
                            <Info className="h-4 w-4" />
                            <span>About</span>
                        </a>
                        <a href="/#contact" className="text-muted-foreground hover:text-foreground flex items-center space-x-1">
                            <Mail className="h-4 w-4" />
                            <span>Contact</span>
                        </a>
                        <button onClick={(e) => { setAuthAnchor((e.currentTarget as HTMLButtonElement).getBoundingClientRect()); setIsAuthOpen(true); }} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm transition-colors hover:bg-muted/50">
                            <Key className="h-4 w-4" />
                            <span>User Auth</span>
                        </button>
                    </div>

                    <div className="flex items-center space-x-4">
                        <ThemeToggle />
                        <SignedOut>
                            <SignInDropdown
                                variant="outline"
                                size="sm"
                                className="glass-effect border-white/20"
                                fallbackUrl="/"
                            />
                        </SignedOut>
                        <SignedIn>
                            <div className="flex items-center">
                                <UserPortalBadge />
                                <UserButton />
                            </div>
                        </SignedIn>

                        <motion.button
                            className="md:hidden text-muted-foreground hover:text-foreground"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                        >
                            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                        </motion.button>
                    </div>
                </nav>

                <AnimatePresence>
                    {isMobileMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="md:hidden glass-effect border-t border-white/10 backdrop-blur-3xl bg-background/90"
                        >
                            <div className="container mx-auto px-4 py-4 space-y-4">
                                <NavLink to="/upload" className={({ isActive }) => isActive ? 'text-primary font-medium flex items-center space-x-1' : 'text-muted-foreground hover:text-foreground flex items-center space-x-1'}>
                                    <Upload className="h-4 w-4" />
                                    <span>Upload</span>
                                </NavLink>
                                <SignedIn>
                                    <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'text-primary font-medium flex items-center space-x-1' : 'text-muted-foreground hover:text-foreground flex items-center space-x-1'}>
                                        <LayoutDashboard className="h-4 w-4" />
                                        <span>Dashboard</span>
                                    </NavLink>
                                </SignedIn>
                                <NavLink to="/verify" className={({ isActive }) => isActive ? 'text-primary font-medium flex items-center space-x-1' : 'text-muted-foreground hover:text-foreground flex items-center space-x-1'}>
                                    <Search className="h-4 w-4" />
                                    <span>Verify</span>
                                </NavLink>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.header>
            <UserAuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} anchorRect={authAnchor} />
        </>
    );
};
