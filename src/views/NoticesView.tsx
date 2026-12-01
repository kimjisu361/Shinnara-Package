import React, { useState, useEffect } from 'react';
import { NoticeItem, PageTab } from '../types';
import {
  fetchPublicNoticesDetailed,
  fetchPublicNoticeById,
  formatNoticeDate,
} from '../lib/noticeService';
import { buildNoticeExcerpt } from '../../shared/seo.js';
import {
  ArrowLeft,
  ArrowUpRight,
  Pin,
  Lock,
  AlertCircle,
  RefreshCw,
  FileText,
  Mail,
} from 'lucide-react';

interface NoticesViewProps {
  selectedNoticeId: string | null;
  onSelectNotice: (noticeId: string | null) => void;
  onNavigate: (tab: PageTab) => void;
}

type ListStatus = 'loading' | 'ok' | 'error';
type DetailStatus = 'loading' | 'ok' | 'denied' | 'not_found' | 'error';

const PACKAGING_CHANGE_NOTICE_ID = 'ZahAfFWLE3qeOJdF7B8R';
const CHANGE_INQUIRY_MAILTO =
  'mailto:ares361@naver.com?subject=%5B%ED%8F%AC%EC%9E%A5%20%EB%B3%80%EA%B2%BD%20%EB%AC%B8%EC%9D%98%5D';

export const NoticesView: React.FC<NoticesViewProps> = ({
  selectedNoticeId,
  onSelectNotice,
  onNavigate,
}) => {
  const [listStatus, setListStatus] = useState<ListStatus>('loading');
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [listError, setListError] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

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

  useEffect(() => {
    if (!selectedNoticeId || detailStatus !== 'ok' || !detailItem) return;
    const noticeTitle = `${detailItem.title} | 신나라패키지 공지사항`;
    const noticeDesc = buildNoticeExcerpt(detailItem.content);
    document.title = noticeTitle;
    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (el) el.setAttribute('content', content);
    };
    setMeta('name', 'description', noticeDesc);
    setMeta('property', 'og:title', noticeTitle);
    setMeta('property', 'og:description', noticeDesc);
    setMeta('name', 'twitter:title', noticeTitle);
    setMeta('name', 'twitter:description', noticeDesc);
  }, [selectedNoticeId, detailStatus, detailItem]);

  // Detail Mode (/notices/:id)
  if (selectedNoticeId) {
    const isPackagingChangeNotice = detailItem?.id === PACKAGING_CHANGE_NOTICE_ID;

    return (
      <div className="py-12 sm:py-16 bg-[#FDFBF7] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <button
              type="button"
              onClick={() => onSelectNotice(null)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#5C4433] hover:text-[#3E2716] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>전체 공지 목록으로</span>
            </button>
          </div>

          {detailStatus === 'loading' && (
            <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-12 text-center">
              <RefreshCw className="w-6 h-6 animate-spin text-[#5A3921] mx-auto mb-3" />
              <p className="text-xs sm:text-sm text-[#5C4433]">공지사항 내용을 불러오는 중입니다...</p>
            </div>
          )}

          {detailStatus === 'denied' && (
            <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FDFBF7] border border-[#E8DEC8] text-[#5A3921] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#3E2716]">
                열람할 수 없는 공지사항입니다
              </h1>
              <p className="text-sm text-[#5C4433] max-w-md mx-auto leading-relaxed">
                {detailMessage || '비공개로 설정된 공지사항은 방문자 상세 주소에서 볼 수 없습니다. 공개된 공지사항만 열람할 수 있습니다.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>공개 공지사항 목록 보기</span>
                </button>
              </div>
            </div>
          )}

          {detailStatus === 'not_found' && (
            <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FDFBF7] border border-[#E8DEC8] text-[#705847] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#3E2716]">
                공지사항을 찾을 수 없습니다
              </h1>
              <p className="text-sm text-[#705847] max-w-md mx-auto leading-relaxed">
                {detailMessage || '요청하신 공지사항이 존재하지 않거나 삭제되었습니다.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>공지사항 목록 보기</span>
                </button>
              </div>
            </div>
          )}

          {detailStatus === 'error' && (
            <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-8 text-center space-y-4">
              <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
              <h1 className="text-lg font-bold text-[#3E2716]">공지사항을 불러오지 못했습니다</h1>
              <p className="text-xs sm:text-sm text-rose-800">{detailMessage}</p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => loadNoticeDetail(selectedNoticeId)}
                  className="px-4 py-2 bg-[#5A3921] text-[#FDFBF7] rounded-lg text-xs font-semibold hover:bg-[#432918]"
                >
                  다시 시도
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="px-4 py-2 bg-[#FDFBF7] text-[#4A2E1B] border border-[#E8DEC8] rounded-lg text-xs font-semibold hover:bg-[#FAF5EC]"
                >
                  목록으로
                </button>
              </div>
            </div>
          )}

          {detailStatus === 'ok' && detailItem && (
            <article className="bg-white/90 border border-[#E8DEC8] rounded-2xl p-6 sm:p-10 shadow-xs">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C4433] font-medium">
                {detailItem.is_pinned && (
                  <>
                    <span className="inline-flex items-center gap-1 text-[#4A2E1B] font-bold">
                      <Pin className="w-3.5 h-3.5" />
                      상단 고정
                    </span>
                    <span aria-hidden="true" className="text-[#C8B89E]">·</span>
                  </>
                )}
                <span>{detailItem.category}</span>
                <span aria-hidden="true" className="text-[#C8B89E]">·</span>
                <span className="font-mono tabular-nums text-[#705847]">
                  게시일 {formatNoticeDate(detailItem.publishedAt)}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#3E2716] tracking-tight mt-3 pb-6 border-b border-[#E8DEC8] break-words">
                {detailItem.title}
              </h1>

              <div className="py-8 text-sm sm:text-base text-[#3E2716] leading-relaxed whitespace-pre-line break-words">
                {detailItem.content}
              </div>

              <div className="pt-6 border-t border-[#E8DEC8] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectNotice(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FAF5EC] hover:bg-[#FAF0CA]/60 text-[#4A2E1B] border border-[#E8DEC8] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>목록으로</span>
                </button>

                {isPackagingChangeNotice ? (
                  <a
                    href={CHANGE_INQUIRY_MAILTO}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>이메일로 변경 문의하기</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('quote')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>포장 견적 문의하기</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}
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
    <div className="py-12 sm:py-16 bg-[#FDFBF7] min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl mb-10">
          <span className="text-xs font-mono font-bold tracking-widest text-[#705847] uppercase block mb-2">
            NOTICE
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#3E2716] tracking-tight mb-4">
            공지사항
          </h1>
          <p className="text-base text-[#5C4433] leading-relaxed">
            신나라패키지의 작업 일정, 휴무 안내 및 화물 입고 관련 주요 소식을 안내해 드립니다.
          </p>
        </div>

        {/* Category Filter Buttons */}
        {listStatus === 'ok' && notices.length > 0 && categories.length > 2 && (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl w-fit mb-6">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#5A3921] text-[#FDFBF7]'
                    : 'text-[#5C4433] hover:text-[#3E2716]'
                }`}
              >
                {cat === 'ALL' ? '전체' : cat}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {listStatus === 'loading' && (
          <div className="border border-[#E8DEC8] rounded-xl bg-white/80 divide-y divide-[#E8DEC8]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-6 py-5 flex items-center justify-between gap-4 animate-pulse">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-16 h-4 bg-[#FAF5EC] rounded" />
                  <div className="w-2/3 h-4 bg-[#FAF5EC] rounded" />
                </div>
                <div className="w-24 h-4 bg-[#FAF5EC] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {listStatus === 'error' && (
          <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-8 text-center space-y-3">
            <AlertCircle className="w-7 h-7 text-rose-600 mx-auto" />
            <h2 className="text-base font-bold text-[#3E2716]">공지사항을 불러오지 못했습니다</h2>
            <p className="text-xs text-rose-800">{listError}</p>
            <button
              type="button"
              onClick={loadNoticeList}
              className="px-4 py-2 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs font-semibold transition-colors"
            >
              다시 불러오기
            </button>
          </div>
        )}

        {/* Empty */}
        {listStatus === 'ok' && filteredNotices.length === 0 && (
          <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl p-10 sm:p-14 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FDFBF7] border border-[#E8DEC8] text-[#5A3921] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#3E2716]">
              등록된 공지사항이 없습니다
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4433]">
              새로운 안내 사항이 등록되면 이곳에서 바로 확인하실 수 있습니다.
            </p>
          </div>
        )}

        {/* Notice List */}
        {listStatus === 'ok' && filteredNotices.length > 0 && (
          <div className="border border-[#E8DEC8] rounded-xl bg-white/85 overflow-hidden">
            {/* Desktop Header Row */}
            <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-6 py-3.5 bg-[#FAF5EC] border-b border-[#E8DEC8] text-xs font-semibold text-[#4A2E1B]">
              <div className="sm:col-span-2">구분</div>
              <div className="sm:col-span-8">제목</div>
              <div className="sm:col-span-2 text-right">게시일</div>
            </div>

            <ul className="divide-y divide-[#E8DEC8]">
              {filteredNotices.map((notice) => (
                <li key={notice.id}>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice.id)}
                    className={`w-full px-5 sm:px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 items-center text-left transition-colors group cursor-pointer ${
                      notice.is_pinned
                        ? 'bg-[#FAF0CA]/45 hover:bg-[#FAF0CA]/75'
                        : 'hover:bg-[#FAF5EC]'
                    }`}
                  >
                    <div className="sm:col-span-2 flex items-center gap-1.5 text-xs font-semibold text-[#5C4433]">
                      {notice.is_pinned && (
                        <Pin className="w-3.5 h-3.5 text-[#5A3921] shrink-0" aria-label="고정 공지" />
                      )}
                      <span className={notice.is_pinned ? 'text-[#3E2716] font-bold' : ''}>
                        {notice.category}
                      </span>
                    </div>

                    <div className="sm:col-span-8 min-w-0">
                      <span className="text-sm sm:text-[15px] font-medium text-[#3E2716] group-hover:text-[#5A3921] transition-colors block truncate">
                        {notice.title}
                      </span>
                    </div>

                    <div className="sm:col-span-2 text-xs font-mono tabular-nums text-[#705847] sm:text-right">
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
