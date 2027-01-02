import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Users, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import finlitLogo from '@/assets/finlit-logo.png';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

const navLinks = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '/about' },
  { name: 'Programs', href: '/programs' },
  { name: 'Resources & Blog', href: '/resources-blog' },
  { name: 'Tools', href: '/tools' },
  { name: 'Contact', href: '/contact' },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  return (
       <header
      className="fixed left-0 right-0 z-50 liquid-glass border-x-0 border-t-0"
      style={{ top: 'var(--announcement-h, 0px)' }}
    >
      <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <img src={finlitLogo} alt="FinLit - Learn it. Earn it. Lead it." className="h-16 w-auto" />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-10">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                className={cn(
                  "text-sm font-semibold uppercase tracking-wide transition-colors duration-200 hover:text-primary",
                  location.pathname === link.href
                    ? "text-primary"
                    : "text-foreground/80"
                )}
              >
                {link.name}
              </Link>
            ))}
            <Link to="/facilitator/login" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              For facilitators
            </Link>
            <Button asChild className="rounded-full px-6">
              <Link to="/modules"><BookOpen size={16} className="mr-2" />{user ? 'Continue learning' : 'Start learning'}</Link>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            <Button asChild size="sm" className="rounded-full px-4">
              <Link to="/modules" onClick={() => setMobileMenuOpen(false)}><BookOpen size={16} className="mr-1.5" />Lessons</Link>
            </Button>
            <button
              className="md:hidden p-2 text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-border animate-fade-in">
            <div className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.href}
                  className={cn(
                    "text-base font-semibold uppercase tracking-wide py-2 transition-colors duration-200",
                    location.pathname === link.href
                      ? "text-primary"
                      : "text-foreground/80 hover:text-primary"
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
              <Link
                to="/facilitator/login"
                className="mt-2 flex items-center gap-2 border-t border-border pt-4 text-sm font-medium text-muted-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Users size={16} />For facilitators
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
