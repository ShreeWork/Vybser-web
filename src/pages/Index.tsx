import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Calendar, Users, BarChart3 } from 'lucide-react';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Ticket Booking Platform
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Discover amazing events, book tickets instantly, and manage everything from our comprehensive admin dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/events">
              <Button size="lg" className="w-full sm:w-auto">
                Browse Events
              </Button>
            </Link>
            {/* <Link to="/admin">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Admin Dashboard
              </Button>
            </Link> */}
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-3 max-w-4xl mx-auto">
          <div className="text-center p-6 rounded-lg border bg-card">
            <Calendar className="mx-auto h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Event Management</h3>
            <p className="text-muted-foreground">
              Create, publish, and manage events with our intuitive admin interface.
            </p>
          </div>
          
          <div className="text-center p-6 rounded-lg border bg-card">
            <Users className="mx-auto h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Easy Booking</h3>
            <p className="text-muted-foreground">
              Seamless ticket booking experience for your customers.
            </p>
          </div>
          
          <div className="text-center p-6 rounded-lg border bg-card">
            <BarChart3 className="mx-auto h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Analytics & Revenue</h3>
            <p className="text-muted-foreground">
              Track sales, revenue, and get insights into your event performance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
