'use client';

import { useEffect, useState } from 'react';
import { useCustomerAuthStore } from '@/lib/customer-auth-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, ArrowLeft, Calendar, CreditCard, Truck, Eye } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthForms from '@/components/auth/AuthForms';
import Image from 'next/image';

export default function OrdersPage() {
  const router = useRouter();
  const { customer, orders, isAuthenticated, isLoading, fetchOrders, _hasHydrated } = useCustomerAuthStore();
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      setShowAuthModal(true);
    }
  }, [_hasHydrated, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && customer) {
      fetchOrders(20); // Fetch more orders for the orders page
    }
  }, [isAuthenticated, customer, fetchOrders]);

  // Show loading state while hydrating
  if (!_hasHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  // Show auth modal if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Sign In Required</h1>
          <p className="text-gray-600 mb-8">Please sign in to view your orders.</p>
          <Button onClick={() => setShowAuthModal(true)}>
            Sign In
          </Button>
        </div>
        
        <AuthForms
          isOpen={showAuthModal}
          onClose={() => {
            setShowAuthModal(false);
            router.push('/');
          }}
        />
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
      case 'fulfilled':
        return 'bg-green-100 text-green-800';
      case 'pending':
      case 'unfulfilled':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
      case 'refunded':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return <CreditCard className="h-4 w-4" />;
      case 'fulfilled':
        return <Truck className="h-4 w-4" />;
      case 'pending':
      case 'unfulfilled':
        return <Package className="h-4 w-4" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/account" 
            className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Account
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Order History</h1>
          <p className="text-gray-600 mt-2">View and track all your orders</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-6">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Order #{order.orderNumber}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Calendar className="h-4 w-4" />
                        Placed on {formatDate(order.processedAt)}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: order.currentTotalPrice.currencyCode,
                        }).format(parseFloat(order.currentTotalPrice.amount))}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Badge className={getStatusColor(order.financialStatus)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(order.financialStatus)}
                            {order.financialStatus}
                          </div>
                        </Badge>
                        <Badge className={getStatusColor(order.fulfillmentStatus)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(order.fulfillmentStatus)}
                            {order.fulfillmentStatus}
                          </div>
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Order Items */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">Items ({order.lineItems.length})</h4>
                    <div className="grid gap-4">
                      {order.lineItems.map((item, index) => (
                        <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                          {item.variant.image && (
                            <div className="w-16 h-16 relative rounded-md overflow-hidden bg-white">
                              <Image
                                src={item.variant.image.url}
                                alt={item.variant.image.altText || item.title}
                                fill
                                className="object-cover"
                                sizes="64px"
                              />
                            </div>
                          )}
                          <div className="flex-1">
                            <h5 className="font-medium text-gray-900">{item.title}</h5>
                            {item.variant.title !== 'Default Title' && (
                              <p className="text-sm text-gray-600">{item.variant.title}</p>
                            )}
                            <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">
                              {new Intl.NumberFormat('en-US', {
                                style: 'currency',
                                currency: item.variant.price.currencyCode,
                              }).format(parseFloat(item.variant.price.amount) * item.quantity)}
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Intl.NumberFormat('en-US', {
                                style: 'currency',
                                currency: item.variant.price.currencyCode,
                              }).format(parseFloat(item.variant.price.amount))} each
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Shipping Address */}
                  {order.shippingAddress && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h4 className="font-semibold text-gray-900 mb-2">Shipping Address</h4>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>{order.shippingAddress.firstName} {order.shippingAddress.lastName}</p>
                        <p>{order.shippingAddress.address1}</p>
                        {order.shippingAddress.address2 && <p>{order.shippingAddress.address2}</p>}
                        <p>
                          {order.shippingAddress.city}, {order.shippingAddress.province} {order.shippingAddress.zip}
                        </p>
                        <p>{order.shippingAddress.country}</p>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-6 pt-6 border-t border-gray-200 flex gap-3">
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                    {order.fulfillmentStatus.toLowerCase() === 'fulfilled' && (
                      <Button variant="outline" size="sm">
                        <Package className="h-4 w-4 mr-2" />
                        Track Package
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-16">
              <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Orders Yet</h3>
              <p className="text-gray-600 mb-6">You haven't placed any orders yet. Start shopping to see your orders here.</p>
              <Button asChild>
                <Link href="/collections">
                  Start Shopping
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}