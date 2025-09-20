-- Create events table
CREATE TABLE public.events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  venue TEXT NOT NULL,
  city TEXT NOT NULL,
  start_at TIMESTAMP WITH TIME ZONE NOT NULL,
  end_at TIMESTAMP WITH TIME ZONE NOT NULL,
  image_url TEXT,
  category TEXT,
  base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  capacity INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  sales_start_at TIMESTAMP WITH TIME ZONE,
  sales_end_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  user_email TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user roles table
CREATE TYPE public.app_role AS ENUM ('admin', 'manager');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Enable Row Level Security
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create function to check user roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS Policies for events
CREATE POLICY "Published events are viewable by everyone" 
ON public.events 
FOR SELECT 
USING (status = 'published' OR auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Admins and managers can manage events" 
ON public.events 
FOR ALL 
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

-- RLS Policies for orders
CREATE POLICY "Admins and managers can view all orders" 
ON public.orders 
FOR SELECT 
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Users can create their own orders"
ON public.orders
FOR INSERT
WITH CHECK (true);

-- RLS Policies for user_roles
CREATE POLICY "Admins can manage all roles" 
ON public.user_roles 
FOR ALL 
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own roles" 
ON public.user_roles 
FOR SELECT 
TO authenticated
USING (user_id = auth.uid());

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_events_updated_at
BEFORE UPDATE ON public.events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample data
INSERT INTO public.events (title, description, venue, city, start_at, end_at, category, base_price, capacity, status) VALUES
('Summer Music Festival', 'A fantastic outdoor music festival featuring top artists', 'Central Park Amphitheater', 'New York', '2024-07-15 18:00:00+00', '2024-07-15 23:00:00+00', 'Music', 75.00, 5000, 'published'),
('Tech Conference 2024', 'Latest trends and innovations in technology', 'Convention Center', 'San Francisco', '2024-08-20 09:00:00+00', '2024-08-22 17:00:00+00', 'Technology', 299.00, 1000, 'published'),
('Food & Wine Expo', 'Explore local cuisine and fine wines', 'Grand Exhibition Hall', 'Los Angeles', '2024-09-10 12:00:00+00', '2024-09-10 22:00:00+00', 'Food & Drink', 45.00, 2000, 'draft'),
('Comedy Night Live', 'An evening of laughs with top comedians', 'Comedy Club Downtown', 'Chicago', '2024-10-05 20:00:00+00', '2024-10-05 23:00:00+00', 'Entertainment', 35.00, 300, 'published');

-- Insert sample orders
INSERT INTO public.orders (event_id, user_id, user_email, quantity, unit_price, total_amount, payment_status) 
SELECT 
  e.id,
  'user_' || (random() * 1000)::int,
  'user' || (random() * 1000)::int || '@example.com',
  (random() * 4 + 1)::int,
  e.base_price,
  e.base_price * (random() * 4 + 1)::int,
  CASE 
    WHEN random() < 0.8 THEN 'paid'
    WHEN random() < 0.9 THEN 'pending'
    ELSE 'failed'
  END
FROM public.events e, generate_series(1, 50) gs
WHERE e.status = 'published';