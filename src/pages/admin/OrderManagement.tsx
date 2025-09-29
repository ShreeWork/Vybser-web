import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';

interface Order {
  id: string;
  event_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_status: string;
  created_at: string;
  events: {
    title: string;
  } | null;
}

interface SummaryStats {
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

const OrderManagement = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SummaryStats>({
    totalRevenue: 0,
    totalTicketsSold: 0,
    pendingOrders: 0,
  });
  const [eventSales, setEventSales] = useState<EventSales[]>([]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          event_id,
          quantity,
          unit_price,
          total_amount,
          payment_status,
          created_at,
          events ( title )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        setOrders(data as Order[]);

        // 🔹 Calculate summary stats
        const paidOrders = data.filter((o) => o.payment_status === 'paid');
        const totalRevenue = paidOrders.reduce(
          (sum, o) => sum + (Number(o.total_amount) || 0),
          0
        );
        const totalTicketsSold = paidOrders.reduce(
          (sum, o) => sum + (Number(o.quantity) || 0),
          0
        );
        const pendingOrders = data.filter(
          (o) => o.payment_status === 'pending'
        ).length;

        setStats({ totalRevenue, totalTicketsSold, pendingOrders });

        // 🔹 Group sales by event
        const salesByEvent: Record<string, EventSales> = {};
        paidOrders.forEach((o) => {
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
          salesByEvent[eventId].total_revenue += Number(o.total_amount) || 0;
        });

        setEventSales(Object.values(salesByEvent));
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading orders...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-muted-foreground">
          Manage and track all event orders
        </p>
      </div>

      {/* 🔹 Summary Section */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Total Revenue</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            ₹{stats.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tickets Sold</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {stats.totalTicketsSold}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pending Orders</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {stats.pendingOrders}
          </CardContent>
        </Card>
      </div>

      {/* 🔹 Per-Event Sales */}
      <Card>
        <CardHeader>
          <CardTitle>Sales by Event</CardTitle>
        </CardHeader>
        <CardContent>
          {eventSales.length === 0 ? (
            <p className="text-muted-foreground">No sales data available</p>
          ) : (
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
          )}
        </CardContent>
      </Card>

      {/* 🔹 Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.events?.title || 'Unknown Event'}</TableCell>
                  <TableCell>{order.quantity}</TableCell>
                  <TableCell>
                    ₹{Number(order.total_amount).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        order.payment_status === 'paid' ? 'default' : 'secondary'
                      }
                    >
                      {order.payment_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(order.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrderManagement;
