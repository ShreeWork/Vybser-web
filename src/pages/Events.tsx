import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/utils";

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
  // ✅ Optional phase fields
  phase1_capacity?: number | null;
  phase1_price?: number | null;
  phase2_capacity?: number | null;
  phase2_price?: number | null;
  sold_phase1?: number | null;
  sold_phase2?: number | null;
}

const Events = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublishedEvents();
  }, []);

  const fetchPublishedEvents = async () => {
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .order("start_at", { ascending: true });

      if (error) throw error;
      setEvents(data ?? []);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Sold out logic
  const isSoldOut = (event: Event) => {
    const hasPhase1 = !!event.phase1_capacity;
    const hasPhase2 = !!event.phase2_capacity;

    const remaining1 = hasPhase1
      ? (event.phase1_capacity ?? 0) - (event.sold_phase1 ?? 0)
      : Number.MAX_SAFE_INTEGER;

    const remaining2 = hasPhase2
      ? (event.phase2_capacity ?? 0) - (event.sold_phase2 ?? 0)
      : Number.MAX_SAFE_INTEGER;

    if (!hasPhase1 && !hasPhase2) {
      return (event.capacity ?? 0) <= 0;
    }

    return remaining1 <= 0 && remaining2 <= 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading events...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Upcoming Events</h1>
          <p className="text-xl text-muted-foreground">
            Discover amazing events happening near you
          </p>
        </header>

        {events.length === 0 ? (
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-2">No events available</h2>
            <p className="text-muted-foreground">
              Check back soon for new events!
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const soldOut = isSoldOut(event);

              return (
                <Card
                  key={event.id}
                  className="hover:shadow-lg transition-shadow"
                >
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg">{event.title}</CardTitle>
                      {event.category && (
                        <Badge variant="secondary">{event.category}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-muted-foreground line-clamp-3">
                      {event.description}
                    </p>

                    {/* Event details */}
                    <div className="space-y-2">
                      <div className="flex items-center text-sm">
                        <Calendar className="mr-2 h-4 w-4" />
                        <span>
                          {new Date(event.start_at).toLocaleDateString("en-US", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </span>
                      </div>

                      <div className="flex items-center text-sm">
                        <MapPin className="mr-2 h-4 w-4" />
                        <span>
                          {event.venue}, {event.city}
                        </span>
                      </div>
                    </div>

                    {/* ✅ Price / Phase Display */}
                    <div className="border-t pt-3 text-sm space-y-1">
                      {event.phase1_price && (
                        <div>
                          <strong>Phase 1:</strong>{" "}
                          {formatCurrency(event.phase1_price)}
                        </div>
                      )}
                      {event.phase2_price && (
                        <div>
                          <strong>Phase 2:</strong>{" "}
                          {formatCurrency(event.phase2_price)}
                        </div>
                      )}
                      {!event.phase1_price && !event.phase2_price && (
                        <div>
                          <strong>Price:</strong>{" "}
                          {formatCurrency(event.base_price)}
                        </div>
                      )}

                      {soldOut && (
                        <p className="text-red-500 font-bold">
                          🚫 Event Sold Out
                        </p>
                      )}
                    </div>

                    {/* View details / booking */}
                    <div className="pt-4">
                      <Link to={`/events/${event.id}`}>
                        <Button className="w-full" disabled={soldOut}>
                          {soldOut ? "Sold Out" : "View Details"}
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Events;
