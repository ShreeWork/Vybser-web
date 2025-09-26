import { Calendar, BarChart3, ShoppingCart, Users, Settings, LogOut } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";

const menuItems = [
  { title: "Dashboard", url: "/admin", icon: BarChart3 },
  { title: "Events", url: "/admin/events", icon: Calendar },
  { title: "Orders", url: "/admin/orders", icon: ShoppingCart },
 // { title: "Users", url: "/admin/users", icon: Users },
  //{ title: "Settings", url: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  const { signOut, user } = useAuth();

  const isActive = (path: string) => {
    if (path === '/admin') {
      return currentPath === '/admin';
    }
    return currentPath.startsWith(path);
  };
  
  const getNavCls = ({ isActive }: { isActive: boolean }) =>
    isActive ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "hover:bg-sidebar-accent/50";

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <SidebarContent>
        <div className="p-4">
          <h1 className={`font-bold text-sidebar-primary ${state === 'collapsed' ? 'text-center text-sm' : 'text-lg'}`}>
            {state === 'collapsed' ? 'AP' : 'Admin Panel'}
          </h1>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel className="font-bold text-black text-lg"> Main Navigation</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end={item.url === '/admin'}
                      className={({ isActive }) => getNavCls({ isActive })}
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {state !== 'collapsed' && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-auto p-4 border-t border-sidebar-border">
          {state !== 'collapsed' && user && (
            <div className="mb-2 text-sm text-sidebar-foreground/70">
              {/* {user.email} */}
            </div>
          )}
          {/* <SidebarMenuButton onClick={handleSignOut} className="w-full justify-start">
            <LogOut className="mr-2 h-4 w-4" />
            {state !== 'collapsed' && <span>Sign Out</span>}
          </SidebarMenuButton> */}
        </div>
      </SidebarContent>
    </Sidebar>
  );
}