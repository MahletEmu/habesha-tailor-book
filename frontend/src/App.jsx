import React, { useCallback, useEffect, useState } from 'react';
import { fetchOrders } from './utils/api.js';
import Navbar from './components/Navbar.jsx';
import Dashboard from './components/Dashboard.jsx';
import OrderForm from './components/OrderForm.jsx';
import OrdersDirectory from './components/OrdersDirectory.jsx';
import OrderDetailModal from './components/OrderDetailModal.jsx';
import MonthlyReport from './components/MonthlyReport.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ሁሉም');
  const [clothTypeFilter, setClothTypeFilter] = useState('ሁሉም');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalDeliveredPrompt, setModalDeliveredPrompt] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      setLoadingOrders(true);
      setOrdersError('');
      const data = await fetchOrders();
      setOrders(data.orders || []);
      setSummary(data.summary || null);
    } catch (err) {
      setOrdersError(
        err.message || 'የትዕዛዝ ዝርዝሮችን ከሰርቨር ማምጣት አልተቻለም።'
      );
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleNavigateOrders = (filter = {}) => {
    setStatusFilter(filter.status || 'ሁሉም');
    setClothTypeFilter(filter.cloth_type || 'ሁሉም');
    setActiveTab('orders');
  };

  const handleOrderCreated = async () => {
    await loadOrders();
    setStatusFilter('ሁሉም');
    setClothTypeFilter('ሁሉም');
    setActiveTab('orders');
  };

  const handleSelectOrder = (order, options = {}) => {
    setModalDeliveredPrompt(Boolean(options.deliveredPrompt));
    setSelectedOrder(order);
  };

  const handleCloseModal = () => {
    setModalDeliveredPrompt(false);
    setSelectedOrder(null);
  };

  const handleOrderUpdated = (updatedOrder) => {
    setOrders((prev) =>
      prev.map((item) => (item.id === updatedOrder.id ? updatedOrder : item))
    );
    setSelectedOrder((prev) =>
      prev && prev.id === updatedOrder.id ? updatedOrder : prev
    );
    setActiveTab('orders');
    loadOrders();
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1C1917] overflow-x-hidden max-w-full pb-24 md:pb-8">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        shopName="የሀበሻ ልብስ ስፌት ቤት"
      />

      <main className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-4 md:pt-8">
        {ordersError && activeTab !== 'reports' && (
          <div className="mb-5 bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span>{ordersError}</span>
            <button
              type="button"
              onClick={loadOrders}
              className="text-xs font-bold underline shrink-0"
            >
              ዳግም ሞክር
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            orders={orders}
            summary={summary}
            loading={loadingOrders}
            onStartNewOrder={() => setActiveTab('new-order')}
            onNavigateOrders={handleNavigateOrders}
            onSelectOrder={handleSelectOrder}
          />
        )}

        {activeTab === 'new-order' && (
          <OrderForm onOrderCreated={handleOrderCreated} />
        )}

        {activeTab === 'orders' && (
          <OrdersDirectory
            orders={orders}
            loading={loadingOrders}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            clothTypeFilter={clothTypeFilter}
            onClearClothTypeFilter={() => setClothTypeFilter('ሁሉም')}
            onSelectOrder={handleSelectOrder}
            onOrderUpdated={handleOrderUpdated}
          />
        )}

        {activeTab === 'reports' && <MonthlyReport />}
      </main>

      <OrderDetailModal
        order={selectedOrder}
        onClose={handleCloseModal}
        onOrderUpdated={handleOrderUpdated}
        initialDeliveredPrompt={modalDeliveredPrompt}
      />
    </div>
  );
}
