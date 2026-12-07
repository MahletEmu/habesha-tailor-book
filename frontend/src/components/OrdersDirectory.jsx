import React from 'react';
import {
  NEXT_STATUS_MAP,
  STATUS_FILTERS,
  STATUS_STYLES,
} from '../utils/constants.js';
import { resolveAssetUrl, updateOrderStatus } from '../utils/api.js';
import {
  formatCurrencyETB,
  formatDateISO,
  formatDueBadge,
} from '../utils/formatters.js';
import { CalendarIcon, PhoneIcon, SearchIcon } from './Icons.jsx';

export default function OrdersDirectory({
  orders,
  loading,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  clothTypeFilter,
  onClearClothTypeFilter,
  onSelectOrder,
  onOrderUpdated,
}) {
  const [updatingId, setUpdatingId] = React.useState(null);

  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      statusFilter === 'ሁሉም' || order.status === statusFilter;
    const matchesCloth =
      !clothTypeFilter ||
      clothTypeFilter === 'ሁሉም' ||
      order.cloth_type === clothTypeFilter;
    const term = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !term ||
      order.full_name.toLowerCase().includes(term) ||
      order.phone.toLowerCase().includes(term);

    return matchesStatus && matchesCloth && matchesSearch;
  });

  const handleQuickAdvance = async (e, order) => {
    e.stopPropagation();
    const nextStatus = NEXT_STATUS_MAP[order.status];
    if (!nextStatus) return;

    if (
      nextStatus === 'ተረክቧል' &&
      Number(order.advance_paid || 0) < Number(order.total_price || 0)
    ) {
      onSelectOrder(order, { deliveredPrompt: true });
      return;
    }

    try {
      setUpdatingId(order.id);
      const res = await updateOrderStatus(order.id, nextStatus);
      if (onOrderUpdated && res?.order) {
        onOrderUpdated(res.order);
      }
    } catch (err) {
      alert(err.message || 'ሁኔታውን ማዘመን አልተቻለም።');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              ትዕዛዞች እና ደንበኞች
            </h2>
            <p className="text-xs sm:text-sm text-[#78716C] mt-0.5">
              የደንበኞችን ትዕዛዝ ይፈልጉ፣ ልኬቱን ይመልከቱ እና ሁኔታውን በአንድ ንካ ያዘምኑ
            </p>
          </div>
          <span className="text-xs font-bold bg-[#FAF6F0] border border-[#EAE2D6] text-[#1C1917] px-3.5 py-1.5 rounded-full self-start sm:self-auto">
            {filteredOrders.length} ትዕዛዞች
          </span>
        </div>

        <div className="relative">
          <SearchIcon className="w-5 h-5 text-[#78716C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="በደንበኛ ስም ወይም ስልክ ቁጥር ይፈልጉ..."
            className="w-full bg-[#FAF6F0] border border-[#EAE2D6] focus:border-[#D95B16] focus:ring-2 focus:ring-[#D95B16]/15 rounded-full pl-11 pr-4 py-3 text-sm text-[#1C1917] outline-none transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => onStatusFilterChange(status)}
                className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[#1C1917] text-white shadow-sm'
                    : 'bg-[#FAF6F0] text-[#57534E] border border-[#EAE2D6] hover:text-[#1C1917]'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        {clothTypeFilter && clothTypeFilter !== 'ሁሉም' && (
          <div className="flex items-center justify-between bg-[#D95B16]/10 border border-[#D95B16]/30 rounded-2xl px-4 py-2 text-xs">
            <span className="font-semibold text-[#1C1917]">
              የልብስ አይነት ማጣሪያ: <strong className="text-[#D95B16]">{clothTypeFilter}</strong>
            </span>
            <button
              type="button"
              onClick={onClearClothTypeFilter}
              className="font-bold text-[#D95B16] hover:underline"
            >
              ማጣሪያ አጽዳ
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-[#EAE2D6] rounded-3xl p-10 text-center text-sm text-[#78716C]">
          ትዕዛዞች በመጫን ላይ ናቸው...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#EAE2D6] rounded-3xl p-10 text-center shadow-sm">
          <p className="text-base font-bold text-[#1C1917]">
            ምንም ተዛማጅ ትዕዛዝ አልተገኘም
          </p>
          <p className="text-xs text-[#78716C] mt-1">
            የፍለጋ ቃሉን ወይም የሁኔታ ማጣሪያውን ቀይረው ይሞክሩ።
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const statusStyle =
              STATUS_STYLES[order.status] || STATUS_STYLES['አልተጀመረም'];
            const dueBadge = formatDueBadge(order.due_date, order.status);
            const nextStatus = NEXT_STATUS_MAP[order.status];
            const isPaidInFull =
              Number(order.total_price) > 0 &&
              Number(order.advance_paid) >= Number(order.total_price);

            return (
              <div
                key={order.id}
                onClick={() => onSelectOrder(order)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectOrder(order);
                  }
                }}
                className="bg-white hover:border-[#D95B16]/60 border border-[#EAE2D6] rounded-3xl p-4 sm:p-5 shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#FAF6F0] border border-[#EAE2D6] shrink-0">
                      {order.design_photo_url ? (
                        <img
                          src={resolveAssetUrl(order.design_photo_url)}
                          alt="የጥለት ፎቶ"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={
                            order.gender === 'ወንድ'
                              ? '/images/habesha-men.jpg'
                              : '/images/habesha-kemis.jpg'
                          }
                          alt={order.cloth_type}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#1C1917] truncate">
                        {order.full_name}
                      </h3>
                      <p className="text-xs font-medium text-[#57534E] truncate">
                        {order.cloth_type}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-[#78716C] mt-1">
                        <PhoneIcon className="w-3.5 h-3.5" />
                        {order.phone}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-sm sm:text-base font-bold px-4 py-1.5 rounded-full whitespace-nowrap shadow-sm ${statusStyle.badge}`}
                  >
                    {order.status}
                  </span>
                </div>

                {isPaidInFull ? (
                  <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#78716C]">ጠቅላላ ዋጋ</p>
                      <p className="text-sm sm:text-base font-extrabold text-[#1C1917]">
                        {formatCurrencyETB(order.total_price)}
                      </p>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 font-bold text-xs sm:text-sm px-4 py-1.5 rounded-full">
                      ተከፍሏል
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3 text-center">
                    <div>
                      <p className="text-[11px] text-[#78716C]">ጠቅላላ ዋጋ</p>
                      <p className="text-xs sm:text-sm font-bold text-[#1C1917]">
                        {formatCurrencyETB(order.total_price)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#78716C]">ቀብድ</p>
                      <p className="text-xs sm:text-sm font-bold text-[#15803D]">
                        {formatCurrencyETB(order.advance_paid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#78716C]">ቀሪ ክፍያ</p>
                      <p className="text-xs sm:text-sm font-bold text-[#D95B16]">
                        {formatCurrencyETB(order.remaining_balance)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                    <CalendarIcon className="w-4 h-4 text-[#D95B16]" />
                    <span>{formatDateISO(order.due_date)}</span>
                    {dueBadge.urgent && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          dueBadge.overdue
                            ? 'bg-red-100 text-red-700'
                            : 'bg-[#D95B16]/15 text-[#D95B16]'
                        }`}
                      >
                        {dueBadge.text}
                      </span>
                    )}
                  </div>

                  {nextStatus && (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={(e) => handleQuickAdvance(e, order)}
                      className="bg-[#1C1917] hover:bg-[#292524] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-full transition-colors"
                    >
                      {updatingId === order.id
                        ? 'በመቀየር ላይ...'
                        : `ወደ ${nextStatus}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
