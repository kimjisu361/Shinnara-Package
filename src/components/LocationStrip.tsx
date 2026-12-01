import React from 'react';
import { BRAND_INFO } from '../data/content';
import { PageTab } from '../types';
import { MapPin, ArrowRight } from 'lucide-react';

interface LocationStripProps {
  onNavigate: (tab: PageTab) => void;
}

export const LocationStrip: React.FC<LocationStripProps> = ({ onNavigate }) => {
  return (
    <section className="py-10 sm:py-12 bg-[#FDFBF7] border-b border-[#E8DEC8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-[#705847]">
              <MapPin className="w-3.5 h-3.5 text-[#5A3921]" />
              <span>LOCATION</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#3E2716] tracking-tight">
              오시는 길
            </h2>
            <p className="text-sm sm:text-[15px] font-medium text-[#4A2E1B] leading-relaxed">
              주소: {BRAND_INFO.business.address}
            </p>
            <p className="text-xs text-[#705847]">
              상세 교통, 화물 하역 및 방문 예약 안내는 찾아오는 길 페이지에서 확인하실 수 있습니다.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('location')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-sm font-semibold transition-colors shrink-0 cursor-pointer"
          >
            <span>찾아오는 길</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
