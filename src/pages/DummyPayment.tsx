import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const DummyPayment = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) return;
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      if (error) {
        toast({
          title: 'Error',
          description: 'Order not found',
          variant: 'destructive',
        });
      } else {
        setOrder(data);
      }
      setLoading(false);
    };
    fetchOrder();
  }, [orderId]);

  const handlePayment = async () => {
    if (!order) return;
    setLoading(true);
    const { error } = await supabase
      .from('orders')
      .update({ payment_status: 'paid' })
      .eq('id', order.id);

    if (error) {
      toast({
        title: 'Error',
        description: 'Payment failed. Try again.',
        variant: 'destructive',
      });
      setLoading(false);
      return;
    }

    toast({
      title: 'Payment Successful',
      description: `Your order of ${order.quantity} ticket(s) is confirmed.`,
      variant: 'default',
    });

    navigate('/events'); // Redirect back to events or wherever you want
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center space-y-6">
      <h1 className="text-2xl font-bold">Dummy Payment Page</h1>
      <p>Order ID: {order.id}</p>
      <p>Total Amount: ₹{order.total_amount}</p>
      <Button onClick={handlePayment} className="w-48">
        Pay Now
      </Button>
    </div>
  );
};

export default DummyPayment;
