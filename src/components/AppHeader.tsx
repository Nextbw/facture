import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Receipt, Truck, LogOut, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AppHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();

  const navItems = [
    { label: 'Factures', path: '/factures', icon: Receipt },
    { label: 'Fournisseurs', path: '/fournisseurs', icon: Truck },
  ];

  return (
    <header className="border-b bg-card">
      <div className="flex h-14 items-center px-4 gap-4">
        <h1
          className="text-lg font-semibold cursor-pointer hover:text-primary transition-colors"
          onClick={() => navigate('/factures')}
        >
          Gestion Factures
        </h1>

        <nav className="flex items-center gap-1 ml-4">
          {navItems.map((item) => (
            <Button
              key={item.path}
              variant="ghost"
              size="sm"
              className={cn(
                'gap-2',
                location.pathname.startsWith(item.path) && 'bg-accent text-accent-foreground'
              )}
              onClick={() => navigate(item.path)}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User className="h-4 w-4" />
            <span>{profile?.full_name || 'Utilisateur'}</span>
            <span className="text-xs bg-muted px-2 py-0.5 rounded capitalize">{profile?.role}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => supabase.auth.signOut()}
            title="Déconnexion"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
