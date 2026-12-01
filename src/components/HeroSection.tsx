import React from 'react';
import { PageTab } from '../types';
import { ChevronRight } from 'lucide-react';

interface HeroSectionProps {
  onNavigate: (tab: PageTab) => void;
  customHeroImage?: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-[#FAF0C2] via-[#F6E29D] to-[#F1D58F] border-b border-[#E8DEC8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left Column (PC) / Top Stack (Mobile): Title -> Min Qty Note -> Intro -> Buttons */}
          <div className="lg:col-span-6 relative z-10 flex flex-col items-start">
            <h1 className="text-[2rem] sm:text-[2.75rem] lg:text-[3.35rem] font-bold text-[#432918] tracking-[-0.025em] leading-[1.2] mb-4">
              <span className="block">굿즈 포장과 세트 구성,</span>
              <span className="block">신나라패키지</span>
            </h1>

            <p className="text-base sm:text-xl font-medium text-[#5A3D28] tracking-[-0.01em] mb-3">
              소량 개별 포장 100개부터 상담 가능
            </p>

            <p className="text-sm sm:text-base text-[#6A4C36] leading-relaxed mb-7 max-w-lg">
              포토카드 개별 포장부터 예약판매 특전, 행사 굿즈 세트까지.
            </p>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate('quote')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#5A3921] hover:bg-[#432918] active:bg-[#351F11] text-[#FDFBF7] font-semibold rounded-md shadow-xs transition-colors text-[15px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#4A2E1B]/40"
              >
                <span>견적 문의</span>
                <ChevronRight className="w-4 h-4 opacity-90" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('archive')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#FCF8EB]/85 hover:bg-[#FCF8EB] text-[#432918] font-semibold border border-[#8E735B] rounded-md transition-colors text-[15px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#4A2E1B]/30"
              >
                <span>작업 사례 보기</span>
                <ChevronRight className="w-4 h-4 opacity-80" />
              </button>
            </div>
          </div>

          {/* Right Column (PC) / Bottom Image (Mobile): Cropped 꼼이 Photocard OPP Packaging Scene */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[600px] lg:max-w-none overflow-hidden rounded-xl lg:rounded-none">
              <img
                src="/assets/kkome-photocard-hero.png"
                alt="투명 OPP 봉투와 크림 대지로 포장된 꼼이 포토카드 예시"
                className="w-full h-auto object-cover block lg:scale-[1.03] lg:origin-right"
                style={{
                  maskImage:
                    'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.85) 10%, black 22%, black 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.85) 10%, black 22%, black 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
