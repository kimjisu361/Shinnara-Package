import React, { useState, useEffect } from 'react';
import { NoticeItem, PageTab } from '../types';
import {
  fetchPublicNoticesDetailed,
  fetchPublicNoticeById,
  formatNoticeDate,
} from '../lib/noticeService';
import {
  ArrowLeft,
  ArrowUpRight,
  Pin,
  Lock,
  AlertCircle,
  RefreshCw,
  FileText,
} from 'lucide-react';

interface NoticesViewProps {
  selectedNoticeId: string | null;
  onSelectNotice: (noticeId: string | null) => void;
  onNavigate: (tab: PageTab) => void;
}

type ListStatus = 'loading' | 'ok' | 'error';
type DetailStatus = 'loading' | 'ok' | 'denied' | 'not_found' | 'error';

export const NoticesView: React.FC<NoticesViewProps> = ({
  selectedNoticeId,
  onSelectNotice,
  onNavigate,
}) => {
  // List state
  const [listStatus, setListStatus] = useState<ListStatus>('loading');
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [listError, setListError] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Detail state
  const [detailStatus, setDetailStatus] = useState<DetailStatus>('loading');
  const [detailItem, setDetailItem] = useState<NoticeItem | null>(null);
  const [detailMessage, setDetailMessage] = useState<string>('');

  const loadNoticeList = async () => {
    setListStatus('loading');
    setListError('');
    try {
      const result = await fetchPublicNoticesDetailed();
      if (result.status === 'ok') {
        setNotices(result.items);
        setListStatus('ok');
      } else {
        setListError(result.reason);
        setListStatus('error');
      }
    } catch (err: any) {
      setListError(err?.message || '공지사항을 불러오지 못했습니다.');
      setListStatus('error');
    }
  };

  const loadNoticeDetail = async (id: string) => {
    setDetailStatus('loading');
    setDetailItem(null);
    setDetailMessage('');
    try {
      const result = await fetchPublicNoticeById(id);
      if (result.status === 'ok') {
        setDetailItem(result.item);
        setDetailStatus('ok');
      } else if (result.status === 'denied') {
        setDetailMessage(result.reason);
        setDetailStatus('denied');
      } else if (result.status === 'not_found') {
        setDetailMessage(result.reason);
        setDetailStatus('not_found');
      } else {
        setDetailMessage(result.reason);
        setDetailStatus('error');
      }
    } catch (err: any) {
      setDetailMessage(err?.message || '공지사항을 불러오지 못했습니다.');
      setDetailStatus('error');
    }
  };

  useEffect(() => {
    if (selectedNoticeId) {
      loadNoticeDetail(selectedNoticeId);
    } else {
      loadNoticeList();
    }
  }, [selectedNoticeId]);

  // Detail Mode (/notices/:id)
  if (selectedNoticeId) {
    return (
      <div className="py-12 sm:py-16 bg-white min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <button
              type="button"
              onClick={() => onSelectNotice(null)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#514078] hover:text-[#8B6CF6] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>전체 공지 목록으로</span>
            </button>
          </div>

          {detailStatus === 'loading' && (
            <div className="bg-[#FAF9FC] border border-[#E8E3F0] rounded-2xl p-12 text-center">
              <RefreshCw className="w-6 h-6 animate-spin text-[#8B6CF6] mx-auto mb-3" />
              <p className="text-xs sm:text-sm text-[#514078]">공지사항 내용을 불러오는 중입니다...</p>
            </div>
          )}

          {detailStatus === 'denied' && (
            <div className="bg-[#F7F4FF] border border-[#E8E3F0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#B8A1F7]/40 text-[#8B6CF6] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#292532]">
                열람할 수 없는 공지사항입니다
              </h1>
              <p className="text-sm text-[#514078] max-w-md mx-auto leading-relaxed">
                {detailMessage || '비공개로 설정된 공지사항은 방문자 상세 주소에서 볼 수 없습니다. 공개된 공지사항만 열람할 수 있습니다.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#8B6CF6] hover:bg-[#7854f3] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>공개 공지사항 목록 보기</span>
                </button>
              </div>
            </div>
          )}

          {detailStatus === 'not_found' && (
            <div className="bg-[#FAF9FC] border border-[#E8E3F0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#E8E3F0] text-[#777180] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#292532]">
                공지사항을 찾을 수 없습니다
              </h1>
              <p className="text-sm text-[#777180] max-w-md mx-auto leading-relaxed">
                {detailMessage || '요청하신 공지사항이 존재하지 않거나 삭제되었습니다.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#8B6CF6] hover:bg-[#7854f3] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>공지사항 목록 보기</span>
                </button>
              </div>
            </div>
          )}

          {detailStatus === 'error' && (
            <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-8 text-center space-y-4">
              <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
              <h1 className="text-lg font-bold text-[#292532]">공지사항을 불러오지 못했습니다</h1>
              <p className="text-xs sm:text-sm text-rose-800">{detailMessage}</p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => loadNoticeDetail(selectedNoticeId)}
                  className="px-4 py-2 bg-[#8B6CF6] text-white rounded-lg text-xs font-semibold hover:bg-[#7854f3]"
                >
                  다시 시도
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="px-4 py-2 bg-white text-[#514078] border border-[#E8E3F0] rounded-lg text-xs font-semibold hover:bg-[#F7F4FF]"
                >
                  목록으로
                </button>
              </div>
            </div>
          )}

          {detailStatus === 'ok' && detailItem && (
            <article className="bg-white border border-[#E8E3F0] rounded-2xl p-6 sm:p-10 shadow-xs">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#514078] font-medium">
                {detailItem.is_pinned && (
                  <>
                    <span className="inline-flex items-center gap-1 text-[#8B6CF6] font-semibold">
                      <Pin className="w-3.5 h-3.5" />
                      상단 고정
                    </span>
                    <span aria-hidden="true" className="text-[#B8A1F7]">·</span>
                  </>
                )}
                <span>{detailItem.category}</span>
                <span aria-hidden="true" className="text-[#B8A1F7]">·</span>
                <span className="font-mono tabular-nums text-[#777180]">
                  게시일 {formatNoticeDate(detailItem.publishedAt)}
                </span>
              </div>

              <h1 className="font-['Outfit',sans-serif] text-2xl sm:text-3xl font-bold text-[#292532] tracking-tight mt-3 pb-6 border-b border-[#E8E3F0] break-words">
                {detailItem.title}
              </h1>

              <div className="py-8 text-sm sm:text-base text-[#292532] leading-relaxed whitespace-pre-line break-words">
                {detailItem.content}
              </div>

              <div className="pt-6 border-t border-[#E8E3F0] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#F7F4FF] hover:bg-[#E9E1FF] text-[#514078] rounded-xl text-xs sm:text-sm font-semibold transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>목록으로</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('quote')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#8B6CF6] hover:bg-[#7854f3] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>포장 견적 문의하기</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          )}
        </div>
      </div>
    );
  }

  // List Mode (/notices)
  const categories = ['ALL', ...Array.from(new Set(notices.map((n) => n.category)))];
  const filteredNotices =
    selectedCategory === 'ALL'
      ? notices
      : notices.filter((n) => n.category === selectedCategory);

  return (
    <div className="py-12 sm:py-16 bg-white min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl mb-10">
          <span className="text-xs font-mono font-bold tracking-widest text-[#8B6CF6] uppercase block mb-3">
            NOTICE
          </span>
          <h1 className="font-['Outfit',sans-serif] text-3xl sm:text-4xl lg:text-5xl font-bold text-[#292532] tracking-tight mb-4">
            공지사항
          </h1>
          <p className="text-base text-[#514078] leading-relaxed">
            신나라패키지의 작업 일정, 휴무 안내 및 화물 입고 관련 주요 소식을 안내해 드립니다.
          </p>
        </div>

        {/* Category Filter Buttons */}
        {listStatus === 'ok' && notices.length > 0 && categories.length > 2 && (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F7F4FF] border border-[#E8E3F0] rounded-xl w-fit mb-6">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-white text-[#514078] shadow-xs'
                    : 'text-[#777180] hover:text-[#292532]'
                }`}
              >
                {cat === 'ALL' ? '전체' : cat}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {listStatus === 'loading' && (
          <div className="border border-[#E8E3F0] rounded-2xl bg-white divide-y divide-[#E8E3F0]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-6 py-5 flex items-center justify-between gap-4 animate-pulse">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-16 h-4 bg-[#F7F4FF] rounded" />
                  <div className="w-2/3 h-4 bg-[#F7F4FF] rounded" />
                </div>
                <div className="w-24 h-4 bg-[#F7F4FF] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {listStatus === 'error' && (
          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-8 text-center space-y-3">
            <AlertCircle className="w-7 h-7 text-rose-600 mx-auto" />
            <h2 className="text-base font-bold text-[#292532]">공지사항을 불러오지 못했습니다</h2>
            <p className="text-xs text-rose-800">{listError}</p>
            <button
              type="button"
              onClick={loadNoticeList}
              className="px-4 py-2 bg-[#8B6CF6] hover:bg-[#7854f3] text-white rounded-lg text-xs font-semibold transition-colors"
            >
              다시 불러오기
            </button>
          </div>
        )}

        {/* Empty */}
        {listStatus === 'ok' && filteredNotices.length === 0 && (
          <div className="bg-[#F7F4FF] border border-[#E8E3F0] rounded-2xl p-10 sm:p-14 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#B8A1F7]/40 text-[#8B6CF6] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#292532]">
              등록된 공지사항이 없습니다
            </h2>
            <p className="text-xs sm:text-sm text-[#514078]">
              새로운 안내 사항이 등록되면 이곳에서 바로 확인하실 수 있습니다.
            </p>
          </div>
        )}

        {/* Notice List */}
        {listStatus === 'ok' && filteredNotices.length > 0 && (
          <div className="border border-[#E8E3F0] rounded-2xl bg-white overflow-hidden">
            {/* Desktop Header Row */}
            <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-6 py-3.5 bg-[#FAF9FC] border-b border-[#E8E3F0] text-xs font-semibold text-[#514078]">
              <div className="sm:col-span-2">구분</div>
              <div className="sm:col-span-8">제목</div>
              <div className="sm:col-span-2 text-right">게시일</div>
            </div>

            <ul className="divide-y divide-[#E8E3F0]">
              {filteredNotices.map((notice) => (
                <li key={notice.id}>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice.id)}
                    className={`w-full px-5 sm:px-6 py-4 sm:py-4.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 items-center text-left transition-colors group ${
                      notice.is_pinned
                        ? 'bg-[#F7F4FF]/45 hover:bg-[#F7F4FF]'
                        : 'hover:bg-[#FAF9FC]'
                    }`}
                  >
                    <div className="sm:col-span-2 flex items-center gap-1.5 text-xs font-semibold text-[#514078]">
                      {notice.is_pinned && (
                        <Pin className="w-3.5 h-3.5 text-[#8B6CF6] shrink-0" aria-label="고정 공지" />
                      )}
                      <span className={notice.is_pinned ? 'text-[#8B6CF6]' : ''}>
                        {notice.category}
                      </span>
                    </div>

                    <div className="sm:col-span-8 min-w-0">
                      <span className="text-sm sm:text-[15px] font-semibold text-[#292532] group-hover:text-[#8B6CF6] transition-colors block truncate">
                        {notice.title}
                      </span>
                    </div>

                    <div className="sm:col-span-2 text-xs font-mono tabular-nums text-[#777180] sm:text-right">
                      {formatNoticeDate(notice.publishedAt)}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
