import React, { useState, useEffect } from 'react';
import { NoticeItem, PageTab } from '../types';
import { fetchPublicNoticesDetailed, formatNoticeDate } from '../lib/noticeService';
import { ArrowRight, Pin, AlertCircle } from 'lucide-react';

interface NoticeStripProps {
  onNavigate: (tab: PageTab) => void;
  onSelectNotice: (noticeId: string) => void;
}

type StripStatus = 'loading' | 'ok' | 'error';

export const NoticeStrip: React.FC<NoticeStripProps> = ({
  onNavigate,
  onSelectNotice,
}) => {
  const [status, setStatus] = useState<StripStatus>('loading');
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const result = await fetchPublicNoticesDetailed();
        if (!isMounted) return;
        if (result.status === 'ok') {
          setNotices(result.items.slice(0, 3));
          setStatus('ok');
        } else {
          setStatus('error');
        }
      } catch {
        if (isMounted) setStatus('error');
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="py-14 sm:py-16 bg-[#FAF9FC] border-b border-[#E8E3F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-mono font-bold tracking-widest text-[#8B6CF6] uppercase block mb-2">
              NOTICE
            </span>
            <h2 className="font-['Outfit',sans-serif] text-2xl sm:text-3xl font-bold text-[#292532] tracking-tight">
              공지사항
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-[#F7F4FF] text-[#514078] border border-[#E8E3F0] hover:border-[#B8A1F7] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>전체 공지 보기</span>
            <ArrowRight className="w-4 h-4 text-[#8B6CF6]" />
          </button>
        </div>

        {/* Notice List Container */}
        <div className="bg-white border border-[#E8E3F0] rounded-2xl overflow-hidden">
          {status === 'loading' && (
            <div className="divide-y divide-[#E8E3F0]">
              {[1, 2, 3].map((row) => (
                <div key={row} className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-16 h-4 bg-[#F7F4FF] rounded" />
                    <div className="w-2/3 h-4 bg-[#F7F4FF] rounded" />
                  </div>
                  <div className="w-20 h-4 bg-[#F7F4FF] rounded" />
                </div>
              ))}
            </div>
          )}

          {status === 'error' && (
            <div className="px-5 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#777180]">
              <div className="flex items-center gap-2 text-[#514078]">
                <AlertCircle className="w-4 h-4 text-[#8B6CF6] shrink-0" />
                <span>공지사항을 불러오지 못했습니다. 전체 공지 페이지에서 다시 확인해 주세요.</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="text-xs font-semibold text-[#8B6CF6] hover:underline whitespace-nowrap shrink-0"
              >
                공지사항으로 이동 →
              </button>
            </div>
          )}

          {status === 'ok' && notices.length === 0 && (
            <div className="px-5 sm:px-6 py-8 text-center text-xs sm:text-sm text-[#777180]">
              현재 등록된 공개 공지사항이 없습니다.
            </div>
          )}

          {status === 'ok' && notices.length > 0 && (
            <ul className="divide-y divide-[#E8E3F0]">
              {notices.map((notice) => (
                <li key={notice.id}>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice.id)}
                    className="w-full px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 text-left hover:bg-[#F7F4FF]/70 transition-colors group"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#514078] shrink-0 min-w-[76px]">
                        {notice.is_pinned && (
                          <Pin className="w-3.5 h-3.5 text-[#8B6CF6] shrink-0" aria-label="고정 공지" />
                        )}
                        <span className={notice.is_pinned ? 'text-[#8B6CF6]' : ''}>
                          {notice.category}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-[#292532] group-hover:text-[#8B6CF6] transition-colors truncate">
                        {notice.title}
                      </span>
                    </div>

                    <span className="text-xs font-mono tabular-nums text-[#777180] shrink-0 sm:text-right">
                      {formatNoticeDate(notice.publishedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
