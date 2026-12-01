import React from 'react';
import { DETAILED_SERVICES } from '../data/content';
import { PageTab } from '../types';
import { ArrowUpRight, CheckCircle2, AlertCircle } from 'lucide-react';

interface ServicesViewProps {
  onNavigate: (tab: PageTab) => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({ onNavigate }) => {
  return (
    <div className="py-12 sm:py-16 bg-[#FDFBF7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl mb-12">
          <span className="text-xs font-mono font-bold tracking-widest text-[#705847] uppercase block mb-2">
            PACKAGING SERVICES
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#3E2716] tracking-tight mb-4">
            굿즈 포장 서비스
          </h1>
          <p className="text-base sm:text-lg text-[#5C4433] leading-relaxed">
            개별 포장, 세트 포장, 분류 포장 등 굿즈의 종류와 구성에 맞춰 필요한 작업을 상담합니다.
          </p>
        </div>

        {/* 3 Core Categories Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="p-6 bg-[#FAF0CA]/75 border border-[#E8DEC8] rounded-xl">
            <h2 className="text-lg font-bold text-[#3E2716] mb-1.5">개별 포장</h2>
            <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
              포토카드, 엽서, 소형 굿즈를 소량 100개부터 OPP·슬리브로 낱개 실링 포장합니다.
            </p>
          </div>
          <div className="p-6 bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl">
            <h2 className="text-lg font-bold text-[#3E2716] mb-1.5">세트 포장</h2>
            <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
              여러 종류의 굿즈와 예약판매 특전을 하나의 키트·세트로 조합해 구성합니다.
            </p>
          </div>
          <div className="p-6 bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl">
            <h2 className="text-lg font-bold text-[#3E2716] mb-1.5">분류 포장</h2>
            <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
              멤버별·품목별·수량별 기준에 맞춰 정교하게 분류하고 검수 후 출고 단위로 정리합니다.
            </p>
          </div>
        </div>

        {/* Notice Banner */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#FAF5EC] border border-[#E8DEC8] mb-12 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#5A3921] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
            <span className="font-bold text-[#3E2716]">작업 가능 안내:</span> 굿즈의 실제 규격, 세부 구성품, 수량, 고객사 포장재(대지 등) 준비 여부 및 납품 일정에 따라 작업 방식이 달라질 수 있습니다. 견적 문의를 남겨주시면 적합한 진행 방식을 안내해 드립니다.
          </div>
        </div>

        {/* Services List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {DETAILED_SERVICES.map((item) => (
            <div
              key={item.id}
              className="bg-[#FCF9F1] border border-[#E8DEC8] hover:border-[#B99E76] rounded-xl p-6 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="text-[11px] font-mono text-[#705847] uppercase mb-2">
                  {item.enTitle}
                </div>
                <h3 className="text-xl font-bold text-[#3E2716] mb-2">
                  {item.krTitle}
                </h3>
                <p className="text-sm text-[#5C4433] leading-relaxed mb-5">
                  {item.description}
                </p>

                {item.details && (
                  <div className="space-y-2 mb-6">
                    {item.details.map((detail, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-[#4A2E1B]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5A3921] shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#E8DEC8] flex items-center justify-between gap-2">
                <span className="text-xs text-[#705847]">
                  {item.materials?.join(' · ')}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('quote')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A3921] hover:text-[#3E2716] shrink-0 cursor-pointer"
                >
                  <span>견적 문의</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA Card */}
        <div className="p-8 sm:p-12 rounded-2xl bg-[#FAF0CA]/75 border border-[#E8DEC8] text-center max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-[#3E2716] mb-3">
            원하시는 포장 형태가 목록에 없으신가요?
          </h2>
          <p className="text-sm text-[#5C4433] mb-7 leading-relaxed max-w-xl mx-auto">
            신나라패키지는 정형화된 규격 외에도 특수 굿즈, 복합 구성품 세트, 정기·반복 포장 등 다양한 굿즈 포장을 상담해 드립니다.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] font-semibold rounded-lg transition-colors text-sm cursor-pointer"
          >
            <span>포장 견적 문의하기</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
