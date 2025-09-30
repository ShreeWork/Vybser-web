import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, DollarSign, Users, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface DashboardStats {
  totalEvents: number;
  publishedEvents: number;
  totalRevenue: number;
  totalTicketsSold: number;
  pendingOrders: number;
}

interface EventSales {
  event_id: string;
  title: string;
  total_sold: number;
  total_revenue: number;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalEvents: 0,
    publishedEvents: 0,
    totalRevenue: 0,
    totalTicketsSold: 0,
    pendingOrders: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [eventSales, setEventSales] = useState<EventSales[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch events
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id, status, created_at, title')
        .order('created_at', { ascending: false });

      if (eventsError) throw eventsError;

      // Fetch orders with event join
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          event_id,
          quantity,
          unit_price,
          total_amount,
          payment_status,
          events ( title )
        `);

      if (ordersError) throw ordersError;

      const totalEvents = events?.length || 0;
      const publishedEvents =
        events?.filter((e) => e.status === 'published').length || 0;

      // 🔹 Decide how to filter orders (dev = all, prod = only paid)
      const isDev = import.meta.env.MODE === 'development';
      const confirmedOrders = isDev
        ? orders || []
        : (orders?.filter((o) =>
            ['paid', 'success', 'completed'].includes(
              o.payment_status?.toLowerCase()
            )
          ) || []);

      const totalRevenue = confirmedOrders.reduce(
        (sum, o) =>
          sum +
          (Number(o.total_amount) ||
            (Number(o.quantity) * Number(o.unit_price)) ||
            0),
        0
      );
      const totalTicketsSold = confirmedOrders.reduce(
        (sum, o) => sum + (Number(o.quantity) || 0),
        0
      );
      const pendingOrders =
        orders?.filter((o) => o.payment_status?.toLowerCase() === 'pending')
          .length || 0;

      setStats({
        totalEvents,
        publishedEvents,
        totalRevenue,
        totalTicketsSold,
        pendingOrders,
      });

      // Sales grouped by event
      const salesByEvent: Record<string, EventSales> = {};
      confirmedOrders.forEach((o) => {
        const eventId = o.event_id;
        const title = o.events?.title || 'Unknown Event';
        if (!salesByEvent[eventId]) {
          salesByEvent[eventId] = {
            event_id: eventId,
            title,
            total_sold: 0,
            total_revenue: 0,
          };
        }
        salesByEvent[eventId].total_sold += Number(o.quantity) || 0;
        salesByEvent[eventId].total_revenue +=
          Number(o.total_amount) ||
          (Number(o.quantity) * Number(o.unit_price)) ||
          0;
      });

      setEventSales(Object.values(salesByEvent));

      // Latest 5 events
      setRecentEvents(events?.slice(0, 5) || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your ticket booking platform
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Events</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEvents}</div>
            <p className="text-xs text-muted-foreground">
              {stats.publishedEvents} published
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹
              {stats.totalRevenue.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
              })}
            </div>
            <p className="text-xs text-muted-foreground">From confirmed orders</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tickets Sold</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTicketsSold}</div>
            <p className="text-xs text-muted-foreground">
              Total confirmed tickets
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingOrders}</div>
            <p className="text-xs text-muted-foreground">Awaiting payment</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Events */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentEvents.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div>
                  <h4 className="font-medium">{event.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    Created {new Date(event.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge
                  variant={event.status === 'published' ? 'default' : 'secondary'}
                >
                  {event.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Event Sales */}
      <Card>
        <CardHeader>
          <CardTitle>Event Sales Overview</CardTitle>
        </CardHeader>
        <CardContent>
          {eventSales.length === 0 ? (
            <p className="text-muted-foreground">No sales data available</p>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                {eventSales.map((ev) => (
                  <div
                    key={ev.event_id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <h4 className="font-medium">{ev.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {ev.total_sold} tickets sold
                      </p>
                    </div>
                    <div className="font-semibold">
                      ₹
                      {ev.total_revenue.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventSales}>
                    <XAxis dataKey="title" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="total_revenue"
                      fill="#4f46e5"
                      name="Revenue (₹)"
                    />
                    <Bar
                      dataKey="total_sold"
                      fill="#10b981"
                      name="Tickets Sold"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
