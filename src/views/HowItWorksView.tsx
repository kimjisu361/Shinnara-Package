import React from 'react';
import { PROCESS_STEPS } from '../data/content';
import { PageTab } from '../types';
import { ArrowUpRight, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';

interface HowItWorksViewProps {
  onNavigate: (tab: PageTab) => void;
}

export const HowItWorksView: React.FC<HowItWorksViewProps> = ({ onNavigate }) => {
  return (
    <div className="py-12 sm:py-16 bg-[#FDFBF7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <span className="text-xs font-mono font-bold tracking-widest text-[#705847] uppercase block mb-2">
            HOW IT WORKS
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#3E2716] tracking-tight mb-4">
            포장 문의부터 퀵서비스 납품까지
          </h1>
          <p className="text-base sm:text-lg text-[#5C4433] leading-relaxed">
            신나라패키지는 정형화된 일방적 기준 대신, 고객사의 굿즈 특성과 릴리즈 일정에 맞춘 작업 단계로 진행합니다.
          </p>
        </div>

        {/* 5 Steps Detailed Breakdown (including Quick Delivery final step) */}
        <div className="space-y-5 mb-16">
          {PROCESS_STEPS.map((step, index) => {
            const isFinalStep = index === PROCESS_STEPS.length - 1;
            return (
              <div
                key={step.num}
                className={`rounded-2xl p-6 sm:p-8 border transition-colors grid grid-cols-1 md:grid-cols-12 gap-6 items-start ${
                  isFinalStep
                    ? 'bg-[#FAF0CA]/75 border-[#E2CF91]'
                    : 'bg-[#FCF9F1] border-[#E8DEC8]'
                }`}
              >
                <div className="md:col-span-3 flex md:flex-col items-center md:items-start justify-between">
                  <span className="text-4xl font-bold text-[#5A3921] font-mono">
                    {step.num}
                  </span>
                  <span className="text-xs font-mono tracking-wider text-[#705847] uppercase mt-2">
                    {step.enTitle}
                  </span>
                </div>

                <div className="md:col-span-9 space-y-2.5">
                  <h2 className="text-xl font-bold text-[#3E2716]">
                    {step.krTitle}
                  </h2>
                  <p className="text-sm font-semibold text-[#4A2E1B]">
                    {step.description}
                  </p>
                  <p className="text-sm text-[#5C4433] leading-relaxed">
                    {step.detailText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Operational Checklist for Clients */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF5EC] border border-[#E8DEC8]">
            <div className="flex items-center gap-2 mb-4 text-[#5A3921]">
              <FileText className="w-5 h-5" />
              <h3 className="font-bold text-[#3E2716] text-base">
                문의 전 미리 준비하시면 빠른 상담이 가능한 항목
              </h3>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-[#5C4433]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5A3921] shrink-0 mt-0.5" />
                <span>굿즈 품목 및 예상 작업 수량 (소량 개별 포장 100개부터 상담 가능, 미정 가능)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5A3921] shrink-0 mt-0.5" />
                <span>굿즈의 가로×세로 실측 규격 및 두께</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5A3921] shrink-0 mt-0.5" />
                <span>포장 방식 (개별 포장, 세트 포장, 분류 포장 등)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5A3921] shrink-0 mt-0.5" />
                <span>포장재 준비 상태 (대지는 고객사 준비, OPP 봉투 등 부자재는 상담 안내)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5A3921] shrink-0 mt-0.5" />
                <span>굿즈 입고 희망일, 최종 납품 희망일 및 퀵서비스 납품 장소·희망 시간</span>
              </li>
            </ul>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-[#FCF9F1] border border-[#E8DEC8]">
            <div className="flex items-center gap-2 mb-4 text-[#4A2E1B]">
              <AlertTriangle className="w-5 h-5 text-[#A16207]" />
              <h3 className="font-bold text-[#3E2716] text-base">
                운영 및 안내 사항
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed mb-4">
              포장 작업 방식은 제품의 형태, 수량, 요청 사항에 따라 달라집니다. 대지는 고객사에서 제작·준비해 주셔야 하며, OPP 봉투 등 부자재는 상담을 통해 안내드립니다.
            </p>
            <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
              단순 보관이나 단순 택배 대행만 단독으로 진행하지 않으며, 퀵서비스 납품 비용은 포장 작업비와 별도입니다.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center pt-8 border-t border-[#E8DEC8]">
          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center gap-2 px-8 py-4 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] font-semibold rounded-lg transition-colors text-sm sm:text-base shadow-xs cursor-pointer"
          >
            <span>상담 견적서 작성하기</span>
            <ArrowUpRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
