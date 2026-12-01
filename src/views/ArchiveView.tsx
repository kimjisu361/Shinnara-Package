import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArchiveItem, PageTab } from '../types';
import { ArrowUpRight, X, PackageSearch, AlertCircle, RefreshCw, ChevronRight } from 'lucide-react';
import { fetchPublicPortfolioDetailed, mapPortfolioToArchiveItem } from '../lib/portfolioService';

interface ArchiveViewProps {
  onNavigate: (tab: PageTab) => void;
}

type ArchiveStatus = 'loading' | 'published' | 'empty' | 'error';
type ArchiveFilter = '전체' | '포토카드·지류' | '굿즈 세트' | '기타 굿즈';

const FILTER_TABS: ArchiveFilter[] = ['전체', '포토카드·지류', '굿즈 세트', '기타 굿즈'];

const UNCLASSIFIED_CATEGORIES = new Set(['', '미분류', 'NONE', 'NULL', 'UNDEFINED']);

const matchesGoodsSetKeywords = (textUpper: string): boolean =>
  textUpper.includes('GOODS SET') ||
  textUpper.includes('굿즈 세트') ||
  textUpper.includes('SPECIAL BENEFITS') ||
  textUpper.includes('SPECIAL BENEFIT') ||
  textUpper.includes('BENEFIT') ||
  textUpper.includes('KIT') ||
  textUpper.includes('세트') ||
  textUpper.includes('특전') ||
  /\bSET\b/.test(textUpper);

const matchesPhotocardPaperKeywords = (textUpper: string): boolean =>
  textUpper.includes('PHOTOCARD') ||
  textUpper.includes('OPP') ||
  textUpper.includes('SLEEVE') ||
  textUpper.includes('POSTCARD') ||
  textUpper.includes('PAPER') ||
  textUpper.includes('포토카드') ||
  textUpper.includes('지류') ||
  textUpper.includes('엽서') ||
  textUpper.includes('스티커') ||
  textUpper.includes('슬리브');

const getArchiveFilterGroup = (item: ArchiveItem): Exclude<ArchiveFilter, '전체'> => {
  const catUpper = (item.category || '').trim().toUpperCase();

  // 1. Prioritize admin-assigned category when present
  if (!UNCLASSIFIED_CATEGORIES.has(catUpper)) {
    if (matchesGoodsSetKeywords(catUpper)) {
      return '굿즈 세트';
    }
    if (matchesPhotocardPaperKeywords(catUpper)) {
      return '포토카드·지류';
    }
    return '기타 굿즈';
  }

  // 2. Keyword fallback ONLY for legacy/unclassified items without a category
  //    Check '굿즈 세트' before '포토카드·지류' so sticker-included goods sets map to '굿즈 세트'
  const fallbackText = `${item.title || ''} ${item.goodsType || ''} ${item.packMethod || ''}`.toUpperCase();
  if (matchesGoodsSetKeywords(fallbackText)) {
    return '굿즈 세트';
  }
  if (matchesPhotocardPaperKeywords(fallbackText)) {
    return '포토카드·지류';
  }
  return '기타 굿즈';
};

export const ArchiveView: React.FC<ArchiveViewProps> = ({ onNavigate }) => {
  const [status, setStatus] = useState<ArchiveStatus>('loading');
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [errorReason, setErrorReason] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<ArchiveFilter>('전체');
  const [activeModalItem, setActiveModalItem] = useState<ArchiveItem | null>(null);
  const lastTriggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const closeModal = useCallback(() => {
    setActiveModalItem(null);
    window.requestAnimationFrame(() => {
      lastTriggerButtonRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!activeModalItem) return;

    const focusTimer = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeModalItem, closeModal]);

  const loadItems = async () => {
    setStatus('loading');
    setErrorReason('');
    try {
      const result = await fetchPublicPortfolioDetailed();
      if (result.status === 'error') {
        setItems([]);
        setErrorReason(result.reason);
        setStatus('error');
      } else if (result.items.length === 0) {
        setItems([]);
        setStatus('empty');
      } else {
        setItems(result.items.map(mapPortfolioToArchiveItem));
        setStatus('published');
      }
    } catch (err: any) {
      setItems([]);
      setErrorReason(err?.message || '작업 사례를 불러오지 못했습니다.');
      setStatus('error');
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const filtered =
    selectedFilter === '전체'
      ? items
      : items.filter((item) => getArchiveFilterGroup(item) === selectedFilter);

  return (
    <div className="py-12 sm:py-16 bg-[#FDFBF7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mb-10 pb-8 border-b border-[#E8DEC8]">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#3E2716] tracking-tight mb-3">
            굿즈 포장 작업 사례
          </h1>
          <p className="text-base sm:text-lg text-[#5C4433] leading-relaxed">
            신나라패키지가 실제 진행한 굿즈 포장 작업입니다.
          </p>
          {status === 'published' && (
            <p className="text-xs sm:text-sm text-[#705847] mt-3 font-medium">
              공개 작업 사례 {items.length}건
            </p>
          )}
        </div>

        {/* Loading */}
        {status === 'loading' && (
          <div className="py-10">
            <div className="inline-flex items-center gap-2 text-sm text-[#5C4433] mb-8">
              <RefreshCw className="w-4 h-4 animate-spin text-[#5A3921]" />
              <span>공개 작업 사례를 불러오는 중입니다...</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl h-44 animate-pulse"
                />
              ))}
            </div>
          </div>
        )}

        {/* Normal Empty State (0 published items) */}
        {status === 'empty' && (
          <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-8 sm:p-14 text-center max-w-2xl mx-auto my-8">
            <div className="w-14 h-14 mx-auto mb-4 bg-[#FDFBF7] rounded-2xl border border-[#E8DEC8] flex items-center justify-center text-[#5A3921]">
              <PackageSearch className="w-7 h-7" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#3E2716] mb-3">
              등록된 공개 작업 사례가 없습니다
            </h2>
            <p className="text-sm text-[#5C4433] leading-relaxed max-w-md mx-auto mb-6">
              현재 공개로 등록된 작업 사례가 없습니다. 원하시는 포토카드, 굿즈 세트 등의 맞춤 포장 견적은 언제든 문의해 주세요.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('quote')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>비슷한 포장 작업 문의하기</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-8 text-center max-w-xl mx-auto my-8 space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
            <h2 className="text-lg font-bold text-[#3E2716]">작업 사례를 불러오지 못했습니다</h2>
            <p className="text-xs sm:text-sm text-rose-800">
              {errorReason || '일시적인 연결 문제로 작업 사례 목록을 조회하지 못했습니다.'}
            </p>
            <button
              type="button"
              onClick={loadItems}
              className="px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              다시 조회하기
            </button>
          </div>
        )}

        {/* Published Text Cards */}
        {status === 'published' && (
          <>
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 mb-8">
              {FILTER_TABS.map((tab) => {
                const isActive = selectedFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSelectedFilter(tab)}
                    className={`px-4 py-2 text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer border ${
                      isActive
                        ? 'bg-[#5A3921] text-[#FDFBF7] border-[#5A3921] font-semibold'
                        : 'bg-[#FAF5EC] text-[#5C4433] border-[#E8DEC8] hover:bg-[#FAF0CA]/60 hover:text-[#3E2716] font-medium'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {filtered.length === 0 ? (
              <div className="py-14 text-center bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl p-8 mb-12">
                <p className="text-sm font-semibold text-[#3E2716] mb-2">
                  선택하신 구분에 등록된 작업 사례가 없습니다.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedFilter('전체')}
                  className="px-4 py-2 bg-[#FDFBF7] border border-[#E8DEC8] rounded-lg text-xs font-semibold text-[#4A2E1B] hover:bg-[#FAF0CA]/60 cursor-pointer"
                >
                  전체 보기
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 mb-14">
                {filtered.map((item, idx) => {
                  const isButterHighlight = selectedFilter === '전체' && idx === 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => {
                        lastTriggerButtonRef.current = e.currentTarget;
                        setActiveModalItem(item);
                      }}
                      className={`group text-left rounded-xl p-6 sm:p-7 border transition-all flex flex-col justify-between cursor-pointer ${
                        isButterHighlight
                          ? 'bg-[#FAF0CA] border-[#E2CF91] hover:border-[#B99E76]'
                          : 'bg-[#FCF9F1] border-[#E8DEC8] hover:border-[#B99E76] hover:bg-[#FAF5EC]'
                      }`}
                    >
                      <div className="space-y-3">
                        <h3 className="text-lg font-bold text-[#3E2716] leading-snug break-words">
                          {item.title}
                        </h3>

                        {item.packMethod && (
                          <div className="text-xs sm:text-[13px] font-semibold text-[#5A3921] leading-relaxed">
                            포장 방식: {item.packMethod}
                          </div>
                        )}

                        {item.description && (
                          <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed line-clamp-3 break-words">
                            {item.description}
                          </p>
                        )}

                        {(item.workMonth || item.quantityLabel) && (
                          <div className="pt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#705847]">
                            {item.workMonth && <span>작업 시기: {item.workMonth}</span>}
                            {item.quantityLabel && <span>작업 수량: {item.quantityLabel}</span>}
                          </div>
                        )}
                      </div>

                      <div className="pt-4 mt-5 border-t border-[#E8DEC8] flex items-center justify-between text-xs font-semibold text-[#4A2E1B]">
                        <span>작업 내용 보기</span>
                        <ChevronRight className="w-4 h-4 text-[#705847] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Bottom CTA */}
            <div className="pt-8 border-t border-[#E8DEC8] text-center">
              <button
                type="button"
                onClick={() => onNavigate('quote')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] font-semibold rounded-lg transition-colors text-sm sm:text-base cursor-pointer"
              >
                <span>비슷한 포장 작업 문의하기</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* Text-Only Detail Modal (No category/group names, no photos) */}
        {activeModalItem && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={closeModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="archive-modal-title"
              className="bg-[#FDFBF7] rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-[#E8DEC8] animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-[#E8DEC8] flex items-start justify-between gap-4 bg-[#FAF5EC]">
                <h3
                  id="archive-modal-title"
                  className="text-xl font-bold text-[#3E2716] leading-snug break-words"
                >
                  {activeModalItem.title}
                </h3>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeModal}
                  className="p-1.5 text-[#705847] hover:text-[#3E2716] hover:bg-[#FAF0CA]/60 rounded-lg shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#5A3921]/40"
                  aria-label="상세 창 닫기"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-sm">
                <div className="p-4 bg-[#FAF5EC] rounded-xl border border-[#E8DEC8] space-y-2.5 text-xs sm:text-sm">
                  <div>
                    <span className="text-[#705847] font-medium block mb-0.5">실제 포장 방식</span>
                    <span className="font-semibold text-[#3E2716]">
                      {activeModalItem.packMethod || '-'}
                    </span>
                  </div>
                  {(activeModalItem.workMonth || activeModalItem.quantityLabel) && (
                    <div className="pt-2 border-t border-[#E8DEC8] flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#5C4433]">
                      {activeModalItem.workMonth && (
                        <div>
                          <span className="text-[#705847] mr-1.5">작업 시기:</span>
                          <span className="font-semibold text-[#3E2716]">
                            {activeModalItem.workMonth}
                          </span>
                        </div>
                      )}
                      {activeModalItem.quantityLabel && (
                        <div>
                          <span className="text-[#705847] mr-1.5">작업 수량:</span>
                          <span className="font-semibold text-[#3E2716]">
                            {activeModalItem.quantityLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-xs text-[#705847] font-semibold block mb-1.5">
                    작업 설명
                  </span>
                  <p className="text-sm text-[#3E2716] leading-relaxed whitespace-pre-line break-words">
                    {activeModalItem.description || '상세 설명이 등록되지 않았습니다.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E8DEC8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs text-[#705847]">
                    이 포장 방식으로 견적 상담이 필요하신가요?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModalItem(null);
                      onNavigate('quote');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>비슷한 포장 작업 문의하기</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
