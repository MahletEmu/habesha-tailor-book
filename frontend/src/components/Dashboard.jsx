import React from 'react';
import {
  GARMENT_CATEGORIES,
  STATUS_STYLES,
} from '../utils/constants.js';
import {
  formatCurrencyETB,
  formatDateISO,
  formatDueBadge,
  getDaysUntilDue,
} from '../utils/formatters.js';
import {
  CalendarIcon,
  ScissorsIcon,
  ArrowRightIcon,
  PhoneIcon,
} from './Icons.jsx';

export default function Dashboard({
  orders,
  summary,
  loading,
  onStartNewOrder,
  onNavigateOrders,
  onSelectOrder,
}) {
  const activeOrders = orders.filter(
    (o) => o.status === 'አልተጀመረም' || o.status === 'እየተሰፋ ነው'
  );

  const urgentOrders = activeOrders
    .filter((o) => {
      const days = getDaysUntilDue(o.due_date);
      return days !== null && days <= 2;
    })
    .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));

  const inProgressCount =
    summary?.in_progress_count ??
    orders.filter((o) => o.status === 'እየተሰፋ ነው').length;

  const dueSoonCount = summary?.due_soon_count ?? urgentOrders.length;

  const categoryCards = [
    {
      title: 'የሴት ሀበሻ ቀሚስ',
      subtitle: 'ባህላዊ ጥለት እና ቀሚሶች',
      count: orders.filter((o) => o.cloth_type === GARMENT_CATEGORIES.KEMIS)
        .length,
      image: '/images/habesha-kemis.jpg',
      filter: { cloth_type: GARMENT_CATEGORIES.KEMIS, status: 'ሁሉም' },
    },
    {
      title: 'የወንድ የሀገር ልብስ',
      subtitle: 'ሸሚዝ እና ሱሪ በጥለት',
      count: orders.filter((o) => o.cloth_type === GARMENT_CATEGORIES.MEN_SUIT)
        .length,
      image: '/images/habesha-men.jpg',
      filter: { cloth_type: GARMENT_CATEGORIES.MEN_SUIT, status: 'ሁሉም' },
    },
    {
      title: 'የሰርግ እና ፕሮግራም ጥለት',
      subtitle: 'ልዩ የበዓል እና የሰርግ ስፌት',
      count: orders.filter(
        (o) => o.cloth_type === GARMENT_CATEGORIES.WEDDING_TIBEB
      ).length,
      image: '/images/habesha-kemis.jpg',
      filter: { cloth_type: GARMENT_CATEGORIES.WEDDING_TIBEB, status: 'ሁሉም' },
    },
    {
      title: 'በመሰፋት ላይ ያሉ',
      subtitle: 'በስራ ላይ የሚገኙ ትዕዛዞች',
      count: inProgressCount,
      image: '/images/habesha-men.jpg',
      filter: { cloth_type: 'ሁሉም', status: 'እየተሰፋ ነው' },
      highlightAmber: true,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden bg-white border border-[#EAE2D6] rounded-3xl shadow-sm">
        <div className="h-1.5 w-full tibeb-strip" />
        <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FAF6F0] border border-[#EAE2D6] text-xs font-semibold text-[#D95B16]">
              <ScissorsIcon className="w-3.5 h-3.5" />
              የባህል ልብስ ስፌት ቤት ረዳት
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] leading-snug">
              ጥራት ያለው የሀበሻ ልብስ ስፌት በተደራጀ አሰራር
            </h2>

            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              የደንበኞችን ልኬት፣ የጥለት ፎቶ፣ የርክክብ ቀጠሮ እና የወሩን የተጣራ ትርፍ በአንድ ቦታ በቀላሉ ይከታተሉ።
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3.5">
                <p className="text-xs text-[#78716C] font-medium">
                  በመሰፋት ላይ ያሉ ትዕዛዞች
                </p>
                <p className="text-2xl font-extrabold text-[#B45309] mt-1">
                  {loading ? '...' : inProgressCount}
                </p>
              </div>
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3.5">
                <p className="text-xs text-[#78716C] font-medium">
                  ዛሬ/በቅርቡ የሚረከቡ
                </p>
                <p className="text-2xl font-extrabold text-[#D95B16] mt-1">
                  {loading ? '...' : dueSoonCount}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartNewOrder}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#292524] text-white font-semibold text-sm sm:text-base px-6 py-3.5 rounded-full shadow-sm active:scale-[0.98] transition-all"
              >
                <span>+ አዲስ ትዕዛዝ መዝግብ</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigateOrders({ cloth_type: 'ሁሉም', status: 'ሁሉም' })
                }
                className="inline-flex items-center gap-1.5 bg-[#FAF6F0] hover:bg-[#F3ECE1] text-[#1C1917] border border-[#EAE2D6] font-semibold text-sm px-5 py-3.5 rounded-full transition-colors"
              >
                <span>ሁሉንም ትዕዛዞች ይመልከቱ</span>
                <ArrowRightIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center">
            <div className="relative w-44 h-44 sm:w-64 sm:h-64">
              <div className="absolute inset-0 rounded-full bg-[#D95B16]/15 scale-105" />
              <div className="relative w-full h-full rounded-full p-2 bg-gradient-to-br from-[#D95B16] to-[#B45309] shadow-md">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#FAF6F0] border-4 border-white">
                  <img
                    src="/images/habesha-kemis.jpg"
                    alt="የሴት የሀበሻ ቀሚስ በጥለት"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white border border-[#EAE2D6] shadow-sm rounded-full px-4 py-1.5 whitespace-nowrap">
                <span className="text-xs font-bold text-[#1C1917]">
                  የጥበብ እጅ ስራ እና ጥለት
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#D95B16]/15 text-[#D95B16] flex items-center justify-center">
              <CalendarIcon className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1C1917]">
                የቀጠሮ ማስታወሻ
              </h3>
              <p className="text-xs text-[#78716C]">
                ዛሬ ወይም በ48 ሰዓት ውስጥ መረከብ ያለባቸው ትዕዛዞች
              </p>
            </div>
          </div>
          {urgentOrders.length > 0 && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#D95B16] text-white">
              {urgentOrders.length} አስቸኳይ
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-white border border-[#EAE2D6] rounded-2xl p-6 text-center text-sm text-[#78716C]">
            የቀጠሮ መረጃዎች በመጫን ላይ ናቸው...
          </div>
        ) : urgentOrders.length === 0 ? (
          <div className="bg-white border border-[#EAE2D6] rounded-2xl p-6 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#1C1917]">
              በቀጣዮቹ 48 ሰዓታት ውስጥ የሚረከብ አስቸኳይ ትዕዛዝ የለም።
            </p>
            <p className="text-xs text-[#78716C] mt-1">
              አዲስ ትዕዛዝ ሲመዘግቡ የርክክብ ቀጠሮዎች እዚህ በራስ-ሰር ይታያሉ።
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {urgentOrders.map((order) => {
              const dueBadge = formatDueBadge(order.due_date, order.status);
              const statusStyle =
                STATUS_STYLES[order.status] || STATUS_STYLES['አልተጀመረም'];

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order)}
                  className="text-left bg-white hover:bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-4 shadow-sm transition-all flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#1C1917] text-sm sm:text-base truncate">
                        {order.full_name}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          dueBadge.overdue
                            ? 'bg-red-100 text-red-700'
                            : 'bg-[#D95B16]/15 text-[#D95B16]'
                        }`}
                      >
                        {dueBadge.text}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] font-medium">
                      {order.cloth_type}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[#78716C]">
                      <span className="inline-flex items-center gap-1">
                        <PhoneIcon className="w-3.5 h-3.5" />
                        {order.phone}
                      </span>
                      <span>ቀጠሮ: {formatDateISO(order.due_date)}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusStyle.badge}`}
                    >
                      {order.status}
                    </span>
                    <span className="text-xs font-bold text-[#1C1917]">
                      ቀሪ: {formatCurrencyETB(order.remaining_balance)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#1C1917]">
            የልብስ አይነቶች
          </h3>
          <p className="text-xs text-[#78716C]">
            በምድብ ለማጣራት ከታች ያሉትን ካርዶች ይንኩ
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {categoryCards.map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={() => onNavigateOrders(card.filter)}
              className="group text-left bg-white hover:border-[#D95B16]/60 border border-[#EAE2D6] rounded-2xl p-4 shadow-sm transition-all flex items-center gap-3.5"
            >
              <div className="w-14 h-14 rounded-full p-0.5 border-2 border-[#D95B16] shrink-0 overflow-hidden bg-[#FAF6F0]">
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#1C1917] leading-snug">
                  {card.title}
                </p>
                <p className="text-[11px] text-[#78716C] mt-0.5 truncate">
                  {card.subtitle}
                </p>
                <p
                  className={`text-xs font-bold mt-1.5 ${
                    card.highlightAmber ? 'text-[#B45309]' : 'text-[#D95B16]'
                  }`}
                >
                  {card.count} ትዕዛዞች
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
