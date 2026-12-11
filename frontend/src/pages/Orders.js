import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Package, MapPin, Calendar, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, endpoints } from '../api/api';

const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered'];

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      loadOrders();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const loadOrders = async () => {
    try {
      const response = await api.get(endpoints.orders.list);
      setOrders(response.data.orders || []);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Pending' },
      processing: { color: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Processing' },
      shipped: { color: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Shipped' },
      delivered: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Delivered' },
      cancelled: { color: 'bg-red-50 text-red-700 border-red-200', label: 'Cancelled' },
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price || 0);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center max-w-sm w-full">
          <Package className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-gray-900 mb-1">Sign in to view orders</h2>
          <p className="text-sm text-gray-600 mb-5">Track your purchases and view order details.</p>
          <Link to="/login" className="btn-primary inline-block text-sm px-5 py-2">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Order Detail View
  if (selectedOrder) {
    const items = selectedOrder.items || [];
    const addr = selectedOrder.shipping_address;
    const stepIndex = STATUS_STEPS.indexOf(selectedOrder.status);

    return (
      <div className="min-h-screen bg-gray-50 py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setSelectedOrder(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Orders</span>
          </button>

          {/* Header Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-bold text-gray-900">Order #{selectedOrder.id}</h1>
                  {getStatusBadge(selectedOrder.status)}
                </div>
                <p className="text-xs text-gray-500 mt-1 inline-flex items-center gap-1">
                  <Calendar size={13} />
                  <span>Placed on {formatDate(selectedOrder.created_at)}</span>
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500">Order Total</div>
                <div className="text-xl font-bold text-gray-900">{formatPrice(selectedOrder.total)}</div>
              </div>
            </div>

            {/* Status Progress Bar */}
            {selectedOrder.status !== 'cancelled' && (
              <div className="mt-5 pt-4 border-t border-gray-100">
                <div className="grid grid-cols-4 gap-2">
                  {STATUS_STEPS.map((step, idx) => {
                    const active = idx <= stepIndex;
                    return (
                      <div key={step} className="flex flex-col items-center">
                        <div
                          className={`w-full h-1.5 rounded-full mb-1.5 ${
                            active ? 'bg-primary-600' : 'bg-gray-200'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-medium capitalize ${
                            active ? 'text-primary-700' : 'text-gray-400'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {/* Items List */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900">
                  Items ({items.reduce((sum, i) => sum + (i.quantity || 1), 0)})
                </h2>
              </div>
              <div className="divide-y divide-gray-100">
                {items.map((item, idx) => (
                  <div key={idx} className="p-4 flex items-center gap-3.5">
                    <div className="w-14 h-14 bg-gray-100 rounded-lg border border-gray-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package size={20} className="text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/products/${item.product_id}`}
                        className="text-sm font-medium text-gray-900 hover:text-primary-600 truncate block"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatPrice(item.price)} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-sm font-semibold text-gray-900 flex-shrink-0">
                      {formatPrice(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary & Shipping */}
            <div className="space-y-5">
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-900 mb-3">Order Summary</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Tax</span>
                    <span>{formatPrice(selectedOrder.tax)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Shipping</span>
                    <span>
                      {selectedOrder.shipping === 0 ? 'Free' : formatPrice(selectedOrder.shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-900 pt-2.5 border-t border-gray-100">
                    <span>Total</span>
                    <span>{formatPrice(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              {addr && (
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h2 className="text-sm font-semibold text-gray-900 mb-2.5 inline-flex items-center gap-1.5">
                    <MapPin size={15} className="text-gray-500" />
                    <span>Shipping Address</span>
                  </h2>
                  {typeof addr === 'object' ? (
                    <div className="text-xs text-gray-600 space-y-0.5 leading-relaxed">
                      {(addr.first_name || addr.last_name) && (
                        <p className="font-medium text-gray-900">
                          {addr.first_name} {addr.last_name}
                        </p>
                      )}
                      {addr.address && <p>{addr.address}</p>}
                      {(addr.city || addr.state || addr.zip_code) && (
                        <p>
                          {addr.city}
                          {addr.state ? `, ${addr.state}` : ''} {addr.zip_code}
                        </p>
                      )}
                      {addr.country && <p>{addr.country}</p>}
                      {addr.phone && <p className="pt-1 text-gray-500">{addr.phone}</p>}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-600">{String(addr)}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Orders List View
  const filteredOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'} — click any order to view details
            </p>
          </div>

          {orders.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-primary-600 text-white'
                      : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 py-14 px-6 text-center">
            <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-900 mb-1">
              {orders.length === 0 ? 'No orders yet' : `No ${statusFilter} orders`}
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              {orders.length === 0
                ? 'Start shopping to see your order history here.'
                : 'Try selecting a different status filter.'}
            </p>
            {orders.length === 0 && (
              <Link to="/products" className="btn-primary inline-block text-sm px-5 py-2">
                Browse Products
              </Link>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
            {filteredOrders.map((order) => {
              const items = order.items || [];
              const totalQty = items.reduce((sum, i) => sum + (i.quantity || 1), 0);
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="w-full text-left p-4 hover:bg-gray-50 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Preview Thumbnails */}
                    <div className="flex -space-x-2 flex-shrink-0">
                      {items.slice(0, 3).map((item, idx) => (
                        <div
                          key={idx}
                          className="w-11 h-11 rounded-lg bg-gray-100 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center"
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package size={16} className="text-gray-400" />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Order Info */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-900 truncate">
                          Order #{order.id}
                        </span>
                        {getStatusBadge(order.status)}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatDate(order.created_at)} · {totalQty}{' '}
                        {totalQty === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-sm font-bold text-gray-900">
                      {formatPrice(order.total)}
                    </span>
                    <ChevronRight size={18} className="text-gray-400" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
