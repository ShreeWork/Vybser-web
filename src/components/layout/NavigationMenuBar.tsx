import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useState } from 'react';

export default function NavigationMenuBar() {
  const [user, setUser] = useState<any>(null); // You can replace `any` with supabase.User if typed
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Get current user session on mount
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
    });

    // Listen for auth state changes
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  // Show login/signup button ONLY on public event pages
  const showAuthButton = !user && location.pathname.startsWith('/events');

  return (
    <div className="w-full px-6 py-4 bg-white shadow flex justify-between items-center">
      {/* Left: Logo */}
      <Link to="/" className="text-xl font-bold">
        🎟️ MyTicketApp
      </Link>

      {/* Right: Auth Button */}
      <div>
        {user ? (
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.email}</span>
            <Button onClick={handleSignOut} variant="outline">
              Sign Out
            </Button>
          </div>
        ) : (
          showAuthButton && (
            <Link to="/user-auth">
              <Button>Sign In / Sign Up</Button>
            </Link>
          )
        )}
      </div>
    </div>
  );
}
