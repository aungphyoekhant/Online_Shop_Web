import { Link, useParams } from '@tanstack/react-router';
import { ArrowRight, PackageCheck } from 'lucide-react';
import { useCurrentUser, useOrder } from '@/features/customer/customer.api';
import { Button } from '@/components/ui/button';
import { OrderCelebration } from '@/components/catalog/order-celebration';
export function OrderSuccessPage() {
  const { id } = useParams({ from: '/order-success/$id' });
  const order = useOrder(id);
  const user = useCurrentUser();
  return <main className="order-success-page">{order.isLoading ? <p role="status">Preparing your order…</p> : order.isError ? <div role="alert"><h1>Couldn’t load this order.</h1><Button onClick={() => void order.refetch()}>Try again</Button></div> : !order.data ? <div className="perks-empty"><h1>Order not found</h1><Link to="/orders">Back to your orders</Link></div> : <><OrderCelebration name={user.data?.displayName} orderNumber={order.data.orderNumber} /><div className="order-success-summary"><span>Order total</span><strong>{new Intl.NumberFormat('en', { style: 'currency', currency: order.data.currency }).format(Number(order.data.grandTotal))}</strong></div><div className="order-success-next"><span className="account-eyebrow">WHAT HAPPENS NEXT</span><h2>Your order, one step at a time.</h2><p>Open your order to review its status, payment instructions, and delivery details. Loyalty points are earned after the order is completed.</p><Link to="/orders/$id" params={{ id }}><PackageCheck size={15} />View order details<ArrowRight size={14} /></Link></div><div className="experience-actions"><Link to="/shop" search={{}}>Continue shopping<ArrowRight size={14} /></Link><Link to="/" hash="home-customer-perks">Explore your rewards<ArrowRight size={14} /></Link></div></>}</main>;
}
