import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Calendar, MapPin, Users, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Event {
  id: string;
  title: string;
  description: string;
  venue: string;
  city: string;
  start_at: string;
  end_at: string;
  category: string;
  capacity: number;

  // NEW but optional so old rows won’t break
  phase1_price?: number;
  phase2_price?: number;
  phase1_capacity?: number;
  phase2_capacity?: number;

  sold_phase1?: number;
  sold_phase2?: number;
}


const EventDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState<number | "">("");
  const [selectedPhase, setSelectedPhase] = useState<string>("");
  const [userEmail, setUserEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      fetchEvent();
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.email) {
        setUserEmail(data.session.user.email); // prefill if logged in
      }
    });
  }, [id]);

  const fetchEvent = async () => {
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .eq("status", "published")
        .single();

      if (error) throw error;
      setEvent(data as Event);
    } catch (error) {
      console.error("Error fetching event:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          {loading ? (
            <div>Loading event details...</div>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-2">Event Not Found</h1>
              <p className="text-muted-foreground mb-4">
                The event you're looking for doesn't exist or is no longer
                available.
              </p>
              <Link to="/events">
                <Button>Back to Events</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  // --- Phase logic from DB ---
  const soldPhase1 = event.sold_phase1 || 0;
  const soldPhase2 = event.sold_phase2 || 0;

  const availablePhase1 = Math.max(event.phase1_capacity - soldPhase1, 0);
  const availablePhase2 = Math.max(event.phase2_capacity - soldPhase2, 0);

  const totalAvailable = availablePhase1 + availablePhase2;

  // Pricing comes directly from DB
  const phase1Price = event.phase1_price;
  const phase2Price = event.phase2_price;

  const currentPrice =
    selectedPhase === "phase1" ? phase1Price : selectedPhase === "phase2" ? phase2Price : 0;

  const handleBookTickets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || !selectedPhase || !userEmail) return;

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      navigate("/user-auth");
      return;
    }

    const maxAvailable =
      selectedPhase === "phase1" ? availablePhase1 : availablePhase2;

    if (!quantity || quantity > maxAvailable) {
      toast({
        title: "Not Enough Tickets",
        description: `Only ${maxAvailable} ticket(s) available in ${selectedPhase}.`,
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const { data: order, error } = await supabase
        .from("orders")
        .insert([
          {
            event_id: event.id,
            user_id: sessionData.session.user.id,
            user_email: userEmail,
            quantity,
            unit_price: currentPrice,
            total_amount: currentPrice * quantity,
            payment_status: "pending",
          },
        ])
        .select()
        .single();

      if (error) throw error;

      // update event counters
      const updateData: Partial<Event> =
        selectedPhase === "phase1"
          ? { sold_phase1: soldPhase1 + quantity }
          : { sold_phase2: soldPhase2 + quantity };

      const { error: updateError } = await supabase
        .from("events")
        .update(updateData)
        .eq("id", event.id);

      if (updateError) throw updateError;

      // Redirect to dummy payment
      navigate(`/dummy-payment/${order.id}`);
    } catch (error) {
      console.error("Error creating order:", error);
      toast({
        title: "Error",
        description: "Failed to book tickets. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  const startDateTime = formatDateTime(event.start_at);
  const endDateTime = formatDateTime(event.end_at);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-10">
        <Link
          to="/events"
          className="inline-flex items-center mb-8 text-primary hover:underline"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Link>

        <div className="grid gap-10 lg:grid-cols-3">
          {/* Event Info */}
          <div className="lg:col-span-2">
            <Card className="p-6 shadow-lg">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-4xl font-bold">{event.title}</CardTitle>
                  {event.category && (
                    <Badge variant="secondary" className="text-base px-3 py-1">
                      {event.category}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6 text-lg">
                <p className="leading-relaxed">{event.description}</p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Calendar className="mr-3 h-6 w-6 text-primary" />
                      <div>
                        <div className="font-semibold">{startDateTime.date}</div>
                        <div className="text-muted-foreground">
                          {startDateTime.time} - {endDateTime.time}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <MapPin className="mr-3 h-6 w-6 text-primary" />
                      <div>
                        <div className="font-semibold">{event.venue}</div>
                        <div className="text-muted-foreground">{event.city}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Users className="mr-3 h-6 w-6 text-primary" />
                      <div>
                        <div className="font-semibold">{event.capacity} tickets</div>
                        <div className="text-muted-foreground">across 2 phases</div>
                      </div>
                    </div>

                    <div className="pl-8 text-sm space-y-1">
                      <div>
                        Phase 1: {soldPhase1}/{event.phase1_capacity} sold —{" "}
                        <span className="font-medium">{availablePhase1} available</span> @ ₹
                        {phase1Price}
                      </div>
                      <div>
                        Phase 2: {soldPhase2}/{event.phase2_capacity} sold —{" "}
                        <span className="font-medium">{availablePhase2} available</span> @ ₹
                        {phase2Price}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Booking Card */}
          <div>
            <Card className="p-6 shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-center">
                  Book Tickets
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleBookTickets} className="space-y-5">
                  {/* Email */}
                  <div>
                    <Label htmlFor="email" className="font-medium">
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      required
                    />
                  </div>

                  {/* Phase */}
                  <div>
                    <Label htmlFor="phase" className="font-medium">
                      Select Phase
                    </Label>
                    <select
                      id="phase"
                      className="w-full border rounded-md p-2"
                      value={selectedPhase}
                      onChange={(e) => setSelectedPhase(e.target.value)}
                      required
                    >
                      <option value="">-- Select Phase --</option>
                      {availablePhase1 > 0 && (
                        <option value="phase1">
                          Phase 1 — ₹{phase1Price} ({availablePhase1} left)
                        </option>
                      )}
                      {availablePhase2 > 0 && (
                        <option value="phase2">
                          Phase 2 — ₹{phase2Price} ({availablePhase2} left)
                        </option>
                      )}
                    </select>
                  </div>

                  {/* Quantity */}
                  <div>
                    <Label htmlFor="quantity" className="font-medium">
                      Number of Tickets
                    </Label>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      max={
                        selectedPhase === "phase1"
                          ? availablePhase1
                          : availablePhase2
                      }
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(e.target.value === "" ? "" : Number(e.target.value))
                      }
                      required
                    />
                  </div>

                  {/* Total */}
                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center text-lg font-semibold">
                      <span>Total:</span>
                      <span>
                        {quantity && currentPrice
                          ? `₹${currentPrice * Number(quantity)}`
                          : "₹0"}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full text-lg py-3"
                    disabled={submitting || totalAvailable === 0}
                  >
                    {submitting ? "Processing..." : "Proceed to Payment"}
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
