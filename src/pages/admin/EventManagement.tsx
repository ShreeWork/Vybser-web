// src/pages/admin/EventManagement.tsx
import { useEffect, useState } from "react";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Event {
  id: string;
  title: string;
  description?: string | null;
  venue: string;
  city: string;
  start_at: string | null;
  end_at: string | null;
  category?: string | null;
  status: "draft" | "published" | "archived";
  created_at?: string | null;

  phase1_price: number;
  phase2_price: number;
  phase1_capacity: number;
  phase2_capacity: number;
  sold_phase1?: number | null;
  sold_phase2?: number | null;
}

const EventManagement = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    venue: "",
    city: "",
    start_at: "",
    end_at: "",
    category: "",
    phase1_price: 0,
    phase2_price: 0,
    phase1_capacity: 0,
    phase2_capacity: 0,
    status: "draft" as Event["status"],
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("events").select("*").order("created_at", { ascending: false });
      if (error) throw error;

      const rows = (data ?? []) as any[];
      const mapped: Event[] = rows.map((r) => ({
        id: String(r.id),
        title: r.title ?? "",
        description: r.description ?? null,
        venue: r.venue ?? "",
        city: r.city ?? "",
        start_at: r.start_at ?? null,
        end_at: r.end_at ?? null,
        category: r.category ?? null,
        status: (r.status as Event["status"]) ?? "draft",
        created_at: r.created_at ?? null,
        phase1_price: Number(r.phase1_price) || 0,
        phase2_price: Number(r.phase2_price) || 0,
        phase1_capacity: Number(r.phase1_capacity) || 0,
        phase2_capacity: Number(r.phase2_capacity) || 0,
        sold_phase1: r.sold_phase1 ?? 0,
        sold_phase2: r.sold_phase2 ?? 0,
      }));

      setEvents(mapped);
    } catch (err) {
      console.error("Error fetching events:", err);
      toast({ title: "Error", description: "Failed to fetch events", variant: "destructive" });
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      venue: "",
      city: "",
      start_at: "",
      end_at: "",
      category: "",
      phase1_price: 0,
      phase2_price: 0,
      phase1_capacity: 0,
      phase2_capacity: 0,
      status: "draft",
    });
    setEditingEvent(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (event: Event) => {
    setEditingEvent(event);
    setFormData({
      title: event.title,
      description: event.description ?? "",
      venue: event.venue,
      city: event.city,
      start_at: event.start_at ? new Date(event.start_at).toISOString().slice(0, 16) : "",
      end_at: event.end_at ? new Date(event.end_at).toISOString().slice(0, 16) : "",
      category: event.category ?? "",
      phase1_price: event.phase1_price,
      phase2_price: event.phase2_price,
      phase1_capacity: event.phase1_capacity,
      phase2_capacity: event.phase2_capacity,
      status: event.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        start_at: formData.start_at ? new Date(formData.start_at).toISOString() : null,
        end_at: formData.end_at ? new Date(formData.end_at).toISOString() : null,
      };

      if (editingEvent) {
        const { error } = await supabase.from("events").update(payload).eq("id", editingEvent.id);
        if (error) throw error;
        toast({ title: "Success", description: "Event updated successfully" });
      } else {
        const { error } = await supabase.from("events").insert([payload]);
        if (error) throw error;
        toast({ title: "Success", description: "Event created successfully" });
      }

      setDialogOpen(false);
      fetchEvents();
    } catch (err) {
      console.error("Error saving event:", err);
      toast({ title: "Error", description: "Failed to save event", variant: "destructive" });
    }
  };

  const handleStatusChange = async (eventId: string, newStatus: Event["status"]) => {
    try {
      const { error } = await supabase.from("events").update({ status: newStatus }).eq("id", eventId);
      if (error) throw error;
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? { ...ev, status: newStatus } : ev)));
      toast({ title: "Success", description: `Event status set to ${newStatus}` });
    } catch (err) {
      console.error("Error updating status:", err);
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDelete = async (eventId: string) => {
    if (!confirm("Are you sure you want to delete this event?")) return;
    try {
      const { error } = await supabase.from("events").delete().eq("id", eventId);
      if (error) throw error;
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      toast({ title: "Success", description: "Event deleted" });
    } catch (err) {
      console.error("Error deleting event:", err);
      toast({ title: "Error", description: "Failed to delete event", variant: "destructive" });
    }
  };

  if (loading) return <div>Loading events...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Event Management</h1>
          <p className="text-muted-foreground">Create and manage events with Phase 1 & Phase 2</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" /> Create Event
            </Button>
          </DialogTrigger>

          {/* Dialog with scrollable form */}
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {editingEvent ? "Edit Event" : "Create New Event"}
              </DialogTitle>
            </DialogHeader>

            {/* Scrollable form */}
            <div className="max-h-[80vh] overflow-y-auto pr-2">
              <form onSubmit={handleSubmit} className="space-y-3">
                {/* Title & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Title</Label>
                    <Input
                      className="h-9 text-sm"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Category</Label>
                    <Input
                      className="h-9 text-sm"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <Label className="text-sm font-medium mb-1 block">Description</Label>
                  <Textarea
                    className="text-sm"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                  />
                </div>

                {/* Venue & City */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Venue</Label>
                    <Input
                      className="h-9 text-sm"
                      value={formData.venue}
                      onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium mb-1 block">City</Label>
                    <Input
                      className="h-9 text-sm"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Start Date & Time</Label>
                    <Input
                      type="datetime-local"
                      className="h-9 text-sm"
                      value={formData.start_at}
                      onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium mb-1 block">End Date & Time</Label>
                    <Input
                      type="datetime-local"
                      className="h-9 text-sm"
                      value={formData.end_at}
                      onChange={(e) => setFormData({ ...formData, end_at: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Phase 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Phase 1 Price (₹)</Label>
                    <Input
                      type="number"
                      className="h-9 text-sm"
                      min="0"
                      step="0.01"
                      value={formData.phase1_price}
                      onChange={(e) =>
                        setFormData({ ...formData, phase1_price: Number(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Phase 1 Capacity</Label>
                    <Input
                      type="number"
                      className="h-9 text-sm"
                      min="0"
                      value={formData.phase1_capacity}
                      onChange={(e) =>
                        setFormData({ ...formData, phase1_capacity: Number(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                </div>

                {/* Phase 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Phase 2 Price (₹)</Label>
                    <Input
                      type="number"
                      className="h-9 text-sm"
                      min="0"
                      step="0.01"
                      value={formData.phase2_price}
                      onChange={(e) =>
                        setFormData({ ...formData, phase2_price: Number(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium mb-1 block">Phase 2 Capacity</Label>
                    <Input
                      type="number"
                      className="h-9 text-sm"
                      min="0"
                      value={formData.phase2_capacity}
                      onChange={(e) =>
                        setFormData({ ...formData, phase2_capacity: Number(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                </div>

                {/* Status */}
                <div>
                  <Label className="text-sm font-medium mb-1 block">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(v) =>
                      setFormData({ ...formData, status: v as Event["status"] })
                    }
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Buttons */}
                <div className="flex justify-end space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 px-4 text-sm"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="h-9 px-4 text-sm">
                    {editingEvent ? "Update Event" : "Create Event"}
                  </Button>
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Events Table */}
      <Card>
        <CardHeader><CardTitle>All Events</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Venue</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Pricing</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>
                    <div className="font-medium">{event.title}</div>
                    <div className="text-sm text-muted-foreground">{event.category}</div>
                  </TableCell>
                  <TableCell>
                    <div>{event.venue}</div>
                    <div className="text-sm text-muted-foreground">{event.city}</div>
                  </TableCell>
                  <TableCell>
                    <div>Phase 1: {(event.sold_phase1 ?? 0)}/{event.phase1_capacity}</div>
                    <div>Phase 2: {(event.sold_phase2 ?? 0)}/{event.phase2_capacity}</div>
                    <div>Total: {(event.sold_phase1 ?? 0) + (event.sold_phase2 ?? 0)}/{event.phase1_capacity + event.phase2_capacity}</div>
                  </TableCell>
                  <TableCell>
                    <div>Phase 1: ₹{event.phase1_price}</div>
                    <div>Phase 2: ₹{event.phase2_price}</div>
                  </TableCell>
                  <TableCell>
                    <Select value={event.status} onValueChange={(v) => handleStatusChange(event.id, v as Event["status"])}>
                      <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEditDialog(event)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(event.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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

export default EventManagement;
