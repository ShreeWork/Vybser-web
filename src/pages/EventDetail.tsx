import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, DollarSign, Users, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';

interface Event {
  id: string;
  title: string;
  description: string;
  venue: string;
  city: string;
  start_at: string;
  end_at: string;
  category: string;
  base_price: number;
  capacity: number;  

  phase1_capacity?: number;
  phase1_price?: number;
  phase2_capacity?: number;
  phase2_price?: number;
  sold_phase1?: number;
  sold_phase2?: number;
}

const EventDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [userEmail, setUserEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      fetchEvent();
    }

    // Fetch user session and set email if logged in
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.email) {
        setUserEmail(data.session.user.email);
      }
    });
  }, [id]);

  const fetchEvent = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .eq('status', 'published')
        .single();

      if (error) throw error;
      setEvent(data);
    } catch (error) {
      console.error('Error fetching event:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookTickets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;

    // Check if user is logged in
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      navigate('/user-auth'); // redirect if not logged in
      return;
    }

    setSubmitting(true);

    try {
      const totalAmount = event.base_price * quantity;

      const { error } = await supabase
        .from('orders')
        .insert([{
          event_id: event.id,
          user_id: sessionData.session.user.id,
          user_email: sessionData.session.user.email,
          quantity,
          unit_price: event.base_price,
          total_amount: totalAmount,
          payment_status: 'pending'
        }]);

      if (error) throw error;

      toast({
        title: "Booking Submitted!",
        description: `Your order for ${quantity} ticket(s) has been submitted. Total: ${formatCurrency(totalAmount)}`,
      });

      setQuantity(1);
      // Keep email as logged-in user email
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        title: "Error",
        description: "Failed to submit your booking. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading event details...</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Event Not Found</h1>
          <p className="text-muted-foreground mb-4">The event you're looking for doesn't exist or is no longer available.</p>
          <Link to="/events">
            <Button>Back to Events</Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    };
  };

  const startDateTime = formatDateTime(event.start_at);
  const endDateTime = formatDateTime(event.end_at);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Link to="/events" className="inline-flex items-center mb-6 text-primary hover:underline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Link>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-3xl">{event.title}</CardTitle>
                  {event.category && (
                    <Badge variant="secondary" className="text-sm">
                      {event.category}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-lg text-muted-foreground leading-relaxed">
                  {event.description}
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Calendar className="mr-3 h-5 w-5 text-primary" />
                      <div>
                        <div className="font-medium">{startDateTime.date}</div>
                        <div className="text-sm text-muted-foreground">
                          {startDateTime.time} - {endDateTime.time}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <MapPin className="mr-3 h-5 w-5 text-primary" />
                      <div>
                        <div className="font-medium">{event.venue}</div>
                        <div className="text-sm text-muted-foreground">{event.city}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center">
                      <DollarSign className="mr-3 h-5 w-5 text-primary" />
                      <div>
                        <div className="font-medium">{formatCurrency(event.base_price)}</div>
                        <div className="text-sm text-muted-foreground">per ticket</div>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <Users className="mr-3 h-5 w-5 text-primary" />
                      <div>
                        <div className="font-medium">{event.capacity} capacity</div>
                        <div className="text-sm text-muted-foreground">total seats</div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Book Tickets</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleBookTickets} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                      readOnly={!!userEmail} // Prevent editing if logged in
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Number of Tickets</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      max={1500}
                      value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                      required
                    />
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center text-lg font-semibold">
                      <span>Total:</span>
                      <span>{formatCurrency(event.base_price * quantity)}</span>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting}
                  >
                    {submitting ? 'Processing...' : 'Book Now'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
