import React from 'react';
import { TABS } from '../utils/constants.js';
import {
  HomeIcon,
  PlusCircleIcon,
  ScissorsIcon,
  ChartIcon,
} from './Icons.jsx';

const TAB_ICONS = {
  dashboard: HomeIcon,
  'new-order': PlusCircleIcon,
  orders: ScissorsIcon,
  reports: ChartIcon,
};

export default function Navbar({ activeTab, onSelectTab, shopName }) {
  return (
    <>
      <header className="hidden md:block sticky top-4 z-40 px-4 lg:px-6">
        <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur border border-[#EAE2D6] rounded-full shadow-sm px-4 lg:px-5 py-2.5 flex items-center justify-between gap-2 lg:gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 lg:gap-3 text-left group min-w-0"
          >
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-[#D95B16] text-white flex items-center justify-center shadow-sm shrink-0 overflow-hidden border-2 border-[#EAE2D6]">
              <img
                src="/images/habesha-kemis.jpg"
                alt="የሀበሻ ቀሚስ"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs lg:text-sm font-bold text-[#1C1917] leading-tight truncate">
                {shopName || 'የሀበሻ ልብስ ስፌት ቤት'}
              </p>
              <p className="text-[11px] text-[#78716C] truncate">
                የትዕዛዝ እና የሂሳብ መቆጣጠሪያ
              </p>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 lg:gap-1.5 shrink-0" aria-label="ዋና ማውጫ">
            {TABS.map((tab) => {
              const Icon = TAB_ICONS[tab.id];
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex items-center gap-1.5 lg:gap-2 px-3 lg:px-4 py-2 rounded-full text-xs lg:text-sm font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'text-[#57534E] hover:bg-[#FAF6F0] hover:text-[#1C1917]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#D95B16]' : 'text-[#78716C]'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <header className="md:hidden sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur border-b border-[#EAE2D6] px-3 py-2.5 w-full max-w-full">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full border-2 border-[#D95B16] overflow-hidden shrink-0 bg-white">
              <img
                src="/images/habesha-kemis.jpg"
                alt="የሀበሻ ቀሚስ"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-bold text-[#1C1917] leading-tight truncate">
                {shopName || 'የሀበሻ ልብስ ስፌት ቤት'}
              </h1>
              <p className="text-[10px] sm:text-[11px] text-[#78716C] truncate">
                የስፌት ቤት ባለቤት ገጽ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('new-order')}
            className="bg-[#1C1917] text-white text-[11px] font-semibold px-3 py-2 rounded-full shadow-sm active:scale-95 transition-transform shrink-0 whitespace-nowrap"
          >
            + አዲስ ትዕዛዝ
          </button>
        </div>
      </header>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-50 w-full max-w-full bg-white/95 backdrop-blur border-t border-[#EAE2D6] px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(28,25,23,0.06)]"
        aria-label="የሞባይል ዋና ማውጫ"
      >
        <div className="grid grid-cols-4 gap-1 w-full max-w-md mx-auto">
          {TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-colors ${
                  isActive
                    ? 'text-[#D95B16] bg-[#FAF6F0]'
                    : 'text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5 shrink-0" />
                <span className="text-[10px] sm:text-[11px] font-semibold leading-tight text-center truncate w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
