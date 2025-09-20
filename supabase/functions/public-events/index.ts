import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const url = new URL(req.url);
    const pathname = url.pathname;
    
    // GET /api/events - List published events
    if (req.method === 'GET' && pathname === '/public-events') {
      const status = url.searchParams.get('status') || 'published';
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const offset = parseInt(url.searchParams.get('offset') || '0');

      let query = supabase
        .from('events')
        .select('*')
        .eq('status', status)
        .order('start_at', { ascending: true })
        .range(offset, offset + limit - 1);

      const { data: events, error } = await query;

      if (error) {
        console.error('Error fetching events:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch events' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      return new Response(
        JSON.stringify({ 
          events: events || [],
          count: events?.length || 0 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // GET /api/events/:id - Get single event
    const eventIdMatch = pathname.match(/^\/public-events\/(.+)$/);
    if (req.method === 'GET' && eventIdMatch) {
      const eventId = eventIdMatch[1];

      const { data: event, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', eventId)
        .eq('status', 'published')
        .single();

      if (error || !event) {
        return new Response(
          JSON.stringify({ error: 'Event not found' }),
          { 
            status: 404, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      return new Response(
        JSON.stringify({ event }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // POST /api/orders - Create a new order
    if (req.method === 'POST' && pathname === '/public-events/orders') {
      const { event_id, user_email, quantity } = await req.json();

      if (!event_id || !user_email || !quantity) {
        return new Response(
          JSON.stringify({ error: 'Missing required fields' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      // Get event details to calculate total
      const { data: event, error: eventError } = await supabase
        .from('events')
        .select('base_price')
        .eq('id', event_id)
        .eq('status', 'published')
        .single();

      if (eventError || !event) {
        return new Response(
          JSON.stringify({ error: 'Event not found or not available' }),
          { 
            status: 404, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      const totalAmount = event.base_price * quantity;
      const userId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{
          event_id,
          user_id: userId,
          user_email,
          quantity,
          unit_price: event.base_price,
          total_amount: totalAmount,
          payment_status: 'pending'
        }])
        .select()
        .single();

      if (orderError) {
        console.error('Error creating order:', orderError);
        return new Response(
          JSON.stringify({ error: 'Failed to create order' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      return new Response(
        JSON.stringify({ 
          order,
          message: 'Order created successfully'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Method not allowed or route not found
    return new Response(
      JSON.stringify({ error: 'Method not allowed or route not found' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Server error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});