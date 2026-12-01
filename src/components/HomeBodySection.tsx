import React, { useEffect, useState } from 'react';
import { PageTab, PortfolioItem } from '../types';
import { fetchPublicPortfolioDetailed } from '../lib/portfolioService';
import { ChevronRight, ArrowRight } from 'lucide-react';

interface HomeBodySectionProps {
  onNavigate: (
    tab: PageTab,
    options?: { scrollTo?: string; inquiryType?: '일반 포장' | '정기·반복 포장' }
  ) => void;
}

type CaseLoadState = 'loading' | 'ok' | 'empty' | 'error';

export const HomeBodySection: React.FC<HomeBodySectionProps> = ({ onNavigate }) => {
  const [caseState, setCaseState] = useState<CaseLoadState>('loading');
  const [topCases, setTopCases] = useState<PortfolioItem[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadTopCases = async () => {
      try {
        const result = await fetchPublicPortfolioDetailed();
        if (!isMounted) return;

        if (result.status === 'error') {
          setCaseState('error');
          setTopCases([]);
        } else if (result.items.length === 0) {
          setCaseState('empty');
          setTopCases([]);
        } else {
          const sorted = [...result.items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          setTopCases(sorted.slice(0, 3));
          setCaseState('ok');
        }
      } catch {
        if (isMounted) {
          setCaseState('error');
          setTopCases([]);
        }
      }
    };

    loadTopCases();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      {/* 2-Column Cream Split: Left Packaging Services | Right Top 3 Published Representative Cases */}
      <section className="bg-[#FDFBF7] border-b border-[#E8DEC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 lg:divide-x lg:divide-[#E8DEC8]">
            {/* Left Column: 포장 서비스 (3 line icons: 개별 포장 · 세트 포장 · 분류 포장) */}
            <div className="lg:col-span-6 lg:pr-10">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl sm:text-2xl font-bold text-[#3E2716] tracking-tight">
                  포장 서비스
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#705847] hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  <span>자세히 보기</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#E8DEC8] pt-2">
                {/* 1. 개별 포장 */}
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="group flex flex-col items-center justify-center px-2 sm:px-4 py-3 text-center focus:outline-none cursor-pointer"
                >
                  <div className="w-16 h-16 flex items-center justify-center text-[#5A3921] group-hover:scale-105 transition-transform mb-3">
                    <svg
                      className="w-14 h-14"
                      viewBox="0 0 64 64"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="17" y="9" width="30" height="46" rx="2" />
                      <line x1="17" y1="16" x2="47" y2="16" />
                      <line x1="21" y1="12.5" x2="43" y2="12.5" strokeDasharray="2 3" />
                    </svg>
                  </div>
                  <span className="text-sm sm:text-base font-medium text-[#3E2716] group-hover:text-[#5A3921]">
                    개별 포장
                  </span>
                </button>

                {/* 2. 세트 포장 */}
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="group flex flex-col items-center justify-center px-2 sm:px-4 py-3 text-center focus:outline-none cursor-pointer"
                >
                  <div className="w-16 h-16 flex items-center justify-center text-[#5A3921] group-hover:scale-105 transition-transform mb-3">
                    <svg
                      className="w-14 h-14"
                      viewBox="0 0 64 64"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="15" y="13" width="21" height="34" rx="2" transform="rotate(-12 15 13)" />
                      <rect x="24" y="11" width="21" height="34" rx="2" fill="#FDFBF7" />
                      <rect x="33" y="15" width="20" height="34" rx="2" transform="rotate(11 33 15)" fill="#FDFBF7" />
                    </svg>
                  </div>
                  <span className="text-sm sm:text-base font-medium text-[#3E2716] group-hover:text-[#5A3921]">
                    세트 포장
                  </span>
                </button>

                {/* 3. 분류 포장 */}
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="group flex flex-col items-center justify-center px-2 sm:px-4 py-3 text-center focus:outline-none cursor-pointer"
                >
                  <div className="w-16 h-16 flex items-center justify-center text-[#5A3921] group-hover:scale-105 transition-transform mb-3">
                    <svg
                      className="w-14 h-14"
                      viewBox="0 0 64 64"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M13 18 L51 18 L55 34 L9 34 Z" />
                      <path d="M9 34 L9 44 C9 46.2 10.8 48 13 48 L51 48 C53.2 48 55 46.2 55 44 L55 34" />
                      <line x1="25.5" y1="18" x2="24" y2="34" />
                      <line x1="38.5" y1="18" x2="40" y2="34" />
                      <line x1="24" y1="34" x2="24" y2="48" />
                      <line x1="40" y1="34" x2="40" y2="48" />
                    </svg>
                  </div>
                  <span className="text-sm sm:text-base font-medium text-[#3E2716] group-hover:text-[#5A3921]">
                    분류 포장
                  </span>
                </button>
              </div>
            </div>

            {/* Right Column: 대표 작업 사례 (Top 3 published items ordered by order, text-only title + packMethod) */}
            <div className="lg:col-span-6 lg:pl-10 pt-8 border-t border-[#E8DEC8] lg:pt-0 lg:border-t-0">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl sm:text-2xl font-bold text-[#3E2716] tracking-tight">
                  대표 작업 사례
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('archive')}
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#705847] hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  <span>전체 사례</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {caseState === 'loading' && (
                <div className="divide-y divide-[#E8DEC8]">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="py-4 animate-pulse flex items-center justify-between gap-4">
                      <div className="h-5 w-44 bg-[#EFE7D6] rounded" />
                      <div className="h-4 w-36 bg-[#EFE7D6] rounded" />
                    </div>
                  ))}
                </div>
              )}

              {caseState === 'ok' && (
                <ul className="divide-y divide-[#E8DEC8] border-b border-[#E8DEC8]">
                  {topCases.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onNavigate('archive')}
                        className="w-full py-4 flex items-center justify-between gap-4 text-left group cursor-pointer hover:bg-[#FAF5EC]/70 px-1 -mx-1 rounded transition-colors"
                      >
                        <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
                          <span className="text-[15px] sm:text-base font-medium text-[#3E2716] group-hover:text-[#5A3921] truncate">
                            {item.title}
                          </span>
                          {item.packMethod && (
                            <span className="text-xs sm:text-[13px] text-[#705847] truncate mt-0.5 sm:mt-0">
                              {item.packMethod}
                            </span>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#705847] group-hover:text-[#3E2716] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {caseState === 'empty' && (
                <div className="py-8 border-t border-b border-[#E8DEC8] text-sm text-[#705847] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>현재 공개된 작업 사례를 준비 중입니다.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('quote')}
                    className="text-xs font-semibold text-[#4A2E1B] hover:underline self-start sm:self-auto"
                  >
                    포장 견적 바로 문의하기 →
                  </button>
                </div>
              )}

              {caseState === 'error' && (
                <div className="py-8 border-t border-b border-[#E8DEC8] text-sm text-[#705847] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>대표 작업 사례를 불러오지 못했습니다.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('archive')}
                    className="text-xs font-semibold text-[#4A2E1B] hover:underline self-start sm:self-auto"
                  >
                    작업 사례 페이지에서 확인 →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Soft Butter-Yellow Band: 정기·반복 굿즈 포장 상담 */}
      <section className="bg-[#FAF0CA] border-b border-[#E8DEC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-10">
            <div className="max-w-3xl space-y-2.5">
              <h2 className="text-xl sm:text-2xl lg:text-[1.75rem] font-bold text-[#3E2716] tracking-tight">
                정기·반복 굿즈 포장 상담
              </h2>
              <p className="text-sm sm:text-[15px] text-[#5C4433] leading-relaxed">
                매월 정해진 물량부터 신상품 출시·예약판매·행사 일정에 따른 수시 작업까지, 반복 포장을 상담하실 수 있습니다. 굿즈 종류와 회차별 예상 수량, 납품 일정을 알려주시면 작업 범위를 협의합니다.
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() =>
                  onNavigate('quote', {
                    scrollTo: 'recurring-packaging-guide',
                    inquiryType: '정기·반복 포장',
                  })
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#5A3921] hover:bg-[#432918] active:bg-[#351F11] text-[#FDFBF7] font-semibold rounded-md shadow-xs transition-colors text-[15px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#4A2E1B]/40"
              >
                <span>정기 포장 상담하기</span>
                <ChevronRight className="w-4 h-4 opacity-90" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cream Quick Links Below Regular Consultation Band: 진행 안내 & 견적 문의 */}
      <section className="bg-[#FDFBF7] border-b border-[#E8DEC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => onNavigate('process')}
              className="group text-left p-5 sm:p-6 bg-[#FAF5EC] hover:bg-[#FAF0CA]/55 border border-[#E8DEC8] rounded-xl flex items-center justify-between gap-4 transition-colors cursor-pointer"
            >
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#3E2716] mb-1">
                  진행 안내
                </h3>
                <p className="text-xs sm:text-sm text-[#705847]">
                  문의 접수부터 포장 작업, 퀵서비스 납품까지 전체 진행 절차를 확인해 보세요.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#5A3921] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('quote')}
              className="group text-left p-5 sm:p-6 bg-[#FAF5EC] hover:bg-[#FAF0CA]/55 border border-[#E8DEC8] rounded-xl flex items-center justify-between gap-4 transition-colors cursor-pointer"
            >
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#3E2716] mb-1">
                  견적 문의
                </h3>
                <p className="text-xs sm:text-sm text-[#705847]">
                  굿즈 종류와 수량, 희망 포장 방식을 남겨주시면 작업 범위를 안내해 드립니다.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#5A3921] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
};
