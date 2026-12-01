import React, { useState, useEffect } from 'react';
import { NoticeItem } from '../../types';
import {
  NOTICE_CATEGORY_PRESETS,
  fetchAdminNotices,
  createNotice,
  updateNotice,
  toggleNoticePublish,
  toggleNoticePin,
  deleteNotice,
  sortNotices,
  formatNoticeDate,
} from '../../lib/noticeService';
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Pin,
  AlertCircle,
  Loader2,
  X,
  CheckCircle2,
  ExternalLink,
  Search,
  Megaphone,
} from 'lucide-react';

interface NoticeManagerProps {
  adminEmail: string | null;
  emailVerified: boolean;
}

interface NoticeFormState {
  id?: string;
  category: string;
  customCategory: string;
  title: string;
  content: string;
  is_published: boolean;
  is_pinned: boolean;
  publishedAt?: string;
  initialPublished?: boolean;
}

const INITIAL_NOTICE_FORM: NoticeFormState = {
  category: '공지',
  customCategory: '',
  title: '',
  content: '',
  is_published: false, // 새 공지는 기본값 비공개
  is_pinned: false,
};

export const NoticeManager: React.FC<NoticeManagerProps> = ({
  emailVerified,
}) => {
  const [items, setItems] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const [activeFilter, setActiveFilter] = useState<'all' | 'published' | 'draft' | 'pinned'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>('');
  const [form, setForm] = useState<NoticeFormState>(INITIAL_NOTICE_FORM);

  const loadNotices = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminNotices();
      setItems(data);
    } catch (err: any) {
      if (err?.code === 'permission-denied') {
        setError('Firestore 공지사항 접근 권한이 거부되었습니다. (이메일 인증 확인 및 firestore.rules 게시 필요)');
      } else {
        setError(err?.message || '공지사항 목록을 불러오는 중 오류가 발생했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => {
      setSuccessMessage('');
    }, 4000);
  };

  const handleOpenCreateModal = () => {
    setForm({
      ...INITIAL_NOTICE_FORM,
      is_published: false,
      is_pinned: false,
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: NoticeItem) => {
    const isPreset = (NOTICE_CATEGORY_PRESETS as readonly string[]).includes(item.category);
    setForm({
      id: item.id,
      category: isPreset ? item.category : 'CUSTOM',
      customCategory: isPreset ? '' : item.category,
      title: item.title,
      content: item.content,
      is_published: item.is_published,
      is_pinned: item.is_pinned,
      publishedAt: item.publishedAt,
      initialPublished: item.is_published,
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setModalError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setModalError('');

    const finalCategory =
      form.category === 'CUSTOM'
        ? (form.customCategory.trim() || '공지')
        : form.category;

    if (!form.title.trim()) {
      setModalError('공지 제목을 입력해 주세요.');
      return;
    }
    if (!form.content.trim()) {
      setModalError('공지 본문 내용을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (form.id) {
        await updateNotice(
          form.id,
          {
            category: finalCategory,
            title: form.title,
            content: form.content,
            is_published: form.is_published,
            is_pinned: form.is_pinned,
            publishedAt: form.publishedAt,
          },
          form.initialPublished
        );
        showNotification(`'${form.title.trim()}' 공지사항이 수정되었습니다.`);
      } else {
        await createNotice({
          category: finalCategory,
          title: form.title,
          content: form.content,
          is_published: form.is_published,
          is_pinned: form.is_pinned,
        });
        showNotification(
          `'${form.title.trim()}' 공지사항이 [${form.is_published ? '공개' : '비공개'}] 상태로 등록되었습니다.`
        );
      }

      setIsModalOpen(false);
      await loadNotices();
    } catch (err: any) {
      if (err?.code === 'permission-denied') {
        setModalError('Firestore 저장 권한이 거부되었습니다. 관리자 로그인 상태 및 firestore.rules 게시 여부를 확인해 주세요.');
      } else {
        setModalError(err?.message || '공지사항 저장 중 오류가 발생했습니다.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePublish = async (item: NoticeItem) => {
    try {
      const res = await toggleNoticePublish(item.id, item.is_published);
      setItems((prev) =>
        sortNotices(
          prev.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  is_published: res.is_published,
                  publishedAt: res.publishedAt || it.publishedAt,
                  updatedAt: res.updatedAt,
                }
              : it
          )
        )
      );
      showNotification(
        `'${item.title}' 상태가 [${res.is_published ? '공개' : '비공개'}]로 변경되었습니다.`
      );
    } catch (err: any) {
      setError(`공개 상태 변경 실패: ${err?.message || '잠시 후 다시 시도해 주세요.'}`);
    }
  };

  const handleTogglePin = async (item: NoticeItem) => {
    try {
      const res = await toggleNoticePin(item.id, item.is_pinned);
      setItems((prev) =>
        sortNotices(
          prev.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  is_pinned: res.is_pinned,
                  updatedAt: res.updatedAt,
                }
              : it
          )
        )
      );
      showNotification(
        `'${item.title}' 항목이 [${res.is_pinned ? '상단 고정' : '고정 해제'}]되었습니다.`
      );
    } catch (err: any) {
      setError(`상단 고정 변경 실패: ${err?.message || '잠시 후 다시 시도해 주세요.'}`);
    }
  };

  const handleDelete = async (item: NoticeItem) => {
    if (!confirm(`'${item.title}' 공지사항을 삭제하시겠습니까?\n삭제 후에는 복구할 수 없습니다.`)) {
      return;
    }
    try {
      await deleteNotice(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      showNotification(`'${item.title}' 공지사항이 삭제되었습니다.`);
    } catch (err: any) {
      setError(`삭제 실패: ${err?.message || '잠시 후 다시 시도해 주세요.'}`);
    }
  };

  const filteredItems = items.filter((item) => {
    if (activeFilter === 'published' && !item.is_published) return false;
    if (activeFilter === 'draft' && item.is_published) return false;
    if (activeFilter === 'pinned' && !item.is_pinned) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalCount = items.length;
  const publishedCount = items.filter((i) => i.is_published).length;
  const draftCount = items.filter((i) => !i.is_published).length;
  const pinnedCount = items.filter((i) => i.is_pinned).length;

  return (
    <div className="space-y-6">
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="text-emerald-700 hover:text-emerald-900 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2 shadow-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">공지사항 관리 안내</div>
            <div className="text-xs mt-0.5 leading-relaxed">{error}</div>
            {!emailVerified && (
              <div className="text-[11px] mt-1 text-rose-700">
                상단의 인증 이메일 발송 버튼을 통해 이메일 인증을 완료해야 저장이 허용됩니다.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Header & Stats */}
      <div className="bg-white border border-[#E8E3F0] rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E8E3F0]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#F7F4FF] text-[#8B6CF6] border border-[#B8A1F7]/40">
                FIRESTORE · notices
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-[#292532]">
                공지사항 관리
              </h2>
            </div>
            <p className="text-xs text-[#777180] mt-1">
              홈 화면과 공지사항 페이지에 노출되는 안내 글을 등록·수정·고정·공개 전환할 수 있습니다. (새 공지 기본값: 비공개)
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8B6CF6] hover:bg-[#7854f3] active:bg-[#6842e4] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>새 공지사항 등록</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
          <div
            onClick={() => setActiveFilter('all')}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${
              activeFilter === 'all'
                ? 'border-[#8B6CF6] bg-[#F7F4FF]'
                : 'border-[#E8E3F0] bg-white hover:bg-[#FAF9FC]'
            }`}
          >
            <div className="text-[11px] text-[#777180] font-medium">전체 공지</div>
            <div className="text-xl font-bold tabular-nums text-[#292532] mt-0.5">{totalCount}</div>
          </div>

          <div
            onClick={() => setActiveFilter('published')}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${
              activeFilter === 'published'
                ? 'border-emerald-400 bg-emerald-50/50'
                : 'border-[#E8E3F0] bg-white hover:bg-[#FAF9FC]'
            }`}
          >
            <div className="text-[11px] text-emerald-700 font-medium">공개 중</div>
            <div className="text-xl font-bold tabular-nums text-emerald-700 mt-0.5">{publishedCount}</div>
          </div>

          <div
            onClick={() => setActiveFilter('draft')}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${
              activeFilter === 'draft'
                ? 'border-amber-400 bg-amber-50/50'
                : 'border-[#E8E3F0] bg-white hover:bg-[#FAF9FC]'
            }`}
          >
            <div className="text-[11px] text-amber-700 font-medium">비공개 (기본값)</div>
            <div className="text-xl font-bold tabular-nums text-amber-700 mt-0.5">{draftCount}</div>
          </div>

          <div
            onClick={() => setActiveFilter('pinned')}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${
              activeFilter === 'pinned'
                ? 'border-[#8B6CF6] bg-[#F7F4FF]'
                : 'border-[#E8E3F0] bg-white hover:bg-[#FAF9FC]'
            }`}
          >
            <div className="text-[11px] text-[#514078] font-medium">상단 고정</div>
            <div className="text-xl font-bold tabular-nums text-[#514078] mt-0.5">{pinnedCount}</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-[#F7F4FF] border border-[#E8E3F0] rounded-xl overflow-x-auto">
          {(
            [
              ['all', `전체 (${totalCount})`],
              ['published', `공개 중 (${publishedCount})`],
              ['draft', `비공개 (${draftCount})`],
              ['pinned', `상단 고정 (${pinnedCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeFilter === key
                  ? 'bg-white text-[#514078] shadow-xs'
                  : 'text-[#777180] hover:text-[#292532]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-[#777180] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="구분, 제목, 본문 검색..."
            className="w-full pl-9 pr-3.5 py-2 bg-white border border-[#E8E3F0] rounded-xl text-xs text-[#292532] focus:outline-none focus:border-[#8B6CF6] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777180] hover:text-[#292532]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="bg-white border border-[#E8E3F0] rounded-2xl p-12 text-center shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-[#8B6CF6] mx-auto mb-3" />
          <p className="text-xs text-[#777180]">공지사항 목록을 불러오는 중입니다...</p>
        </div>
      )}

      {/* Empty */}
      {!loading && filteredItems.length === 0 && (
        <div className="bg-white border border-[#E8E3F0] rounded-2xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#F7F4FF] text-[#8B6CF6] flex items-center justify-center mx-auto mb-3">
            <Megaphone className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#292532] mb-1">
            {searchQuery ? '검색 결과와 일치하는 공지사항이 없습니다.' : '등록된 공지사항이 없습니다.'}
          </h3>
          <p className="text-xs text-[#777180] mb-5">
            새 공지사항을 작성해 비공개로 먼저 확인한 뒤 공개로 전환할 수 있습니다.
          </p>
          {!searchQuery && (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-4 py-2 rounded-xl bg-[#8B6CF6] hover:bg-[#7854f3] text-white text-xs font-bold"
            >
              첫 공지사항 등록하기
            </button>
          )}
        </div>
      )}

      {/* Table */}
      {!loading && filteredItems.length > 0 && (
        <div className="bg-white border border-[#E8E3F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#292532] border-collapse">
              <thead>
                <tr className="bg-[#FAF9FC] border-b border-[#E8E3F0] text-[11px] font-mono text-[#777180] uppercase tracking-wider">
                  <th className="py-3 px-4 w-24 text-center">상단 고정</th>
                  <th className="py-3 px-4 w-28">구분</th>
                  <th className="py-3 px-4">제목 및 요약</th>
                  <th className="py-3 px-4 w-28 text-center">게시일</th>
                  <th className="py-3 px-4 w-28 text-center">공개 상태</th>
                  <th className="py-3 px-4 w-32 text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3F0]">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9FC] transition-colors">
                    <td className="py-3.5 px-4 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                          item.is_pinned
                            ? 'bg-[#F7F4FF] text-[#8B6CF6] border-[#B8A1F7]'
                            : 'bg-white text-[#777180] border-[#E8E3F0] hover:text-[#514078]'
                        }`}
                        title="클릭하여 상단 고정 전환"
                      >
                        <Pin className="w-3 h-3" />
                        <span>{item.is_pinned ? '고정' : '일반'}</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 align-middle font-semibold text-[#514078]">
                      {item.category}
                    </td>

                    <td className="py-3.5 px-4 align-middle">
                      <div className="font-bold text-sm text-[#292532] flex items-center gap-1.5">
                        <span className="truncate max-w-md">{item.title}</span>
                        {item.is_published && (
                          <a
                            href={`/notices/${encodeURIComponent(item.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#8B6CF6] hover:text-[#7854f3] shrink-0"
                            title="방문자 상세 주소 열기"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="text-[11px] text-[#777180] line-clamp-1 mt-0.5 max-w-lg">
                        {item.content}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-center align-middle font-mono tabular-nums text-[#777180]">
                      {formatNoticeDate(item.publishedAt)}
                    </td>

                    <td className="py-3.5 px-4 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border whitespace-nowrap ${
                          item.is_published
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                        }`}
                        title="클릭하여 공개/비공개 전환"
                      >
                        {item.is_published ? (
                          <>
                            <Eye className="w-3 h-3 text-emerald-600" />
                            <span>공개 중</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3 text-amber-600" />
                            <span>비공개</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right align-middle">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F4FF] hover:bg-[#E9E1FF] text-[#514078] border border-[#E8E3F0] text-xs font-semibold transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#8B6CF6]" />
                          <span>수정</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg text-[#777180] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="공지사항 삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-[#FAF9FC] border-t border-[#E8E3F0] flex items-center justify-between text-[11px] text-[#777180] px-4 font-mono">
            <span>총 {filteredItems.length}건 · 상단 고정 우선, 게시일 최신순 정렬</span>
            <span>방문자 화면은 is_published == true 공지만 노출</span>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={handleCloseModal}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-[#E8E3F0] my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#E8E3F0] flex items-center justify-between bg-[#FAF9FC]">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#8B6CF6] uppercase tracking-wider">
                  NOTICE MANAGEMENT
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#292532]">
                  {form.id ? '공지사항 수정' : '새 공지사항 등록'}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isSubmitting}
                className="p-1.5 text-[#777180] hover:text-[#292532] hover:bg-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-4 text-xs">
              {modalError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed break-words">{modalError}</span>
                </div>
              )}

              {/* 1. 구분 */}
              <div>
                <label className="block font-semibold text-[#514078] mb-1">
                  구분 <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9FC] border border-[#E8E3F0] rounded-xl text-xs text-[#292532] focus:outline-none focus:border-[#8B6CF6] focus:bg-white transition-colors"
                >
                  {NOTICE_CATEGORY_PRESETS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="CUSTOM">직접 입력...</option>
                </select>
                {form.category === 'CUSTOM' && (
                  <input
                    type="text"
                    value={form.customCategory}
                    onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                    placeholder="예: 긴급공지, 배송안내"
                    className="w-full mt-2 px-3 py-2 bg-white border border-[#8B6CF6] rounded-xl text-xs text-[#292532]"
                    required
                  />
                )}
              </div>

              {/* 2. 제목 */}
              <div>
                <label className="block font-semibold text-[#514078] mb-1">
                  제목 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="예: 연말 물량 증가에 따른 포장 일정 안내"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9FC] border border-[#E8E3F0] rounded-xl text-xs text-[#292532] focus:outline-none focus:border-[#8B6CF6] focus:bg-white transition-colors"
                  required
                />
              </div>

              {/* 3. 본문 */}
              <div>
                <label className="block font-semibold text-[#514078] mb-1">
                  본문 <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={6}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="방문자에게 안내할 공지 내용을 작성해 주세요."
                  className="w-full px-3.5 py-2.5 bg-[#FAF9FC] border border-[#E8E3F0] rounded-xl text-xs text-[#292532] focus:outline-none focus:border-[#8B6CF6] focus:bg-white transition-colors resize-y leading-relaxed"
                  required
                />
              </div>

              {/* 4. 공개 여부 & 5. 상단 고정 */}
              <div className="pt-2 border-t border-[#E8E3F0] space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.is_published}
                    onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                    disabled={isSubmitting}
                    className="mt-0.5 w-4 h-4 rounded text-[#8B6CF6] border-[#E8E3F0] focus:ring-[#8B6CF6]"
                  />
                  <div>
                    <span className="font-bold text-xs text-[#292532]">
                      공개 여부 — 방문자 화면에 공개 (is_published)
                    </span>
                    <p className="text-[11px] text-[#777180]">
                      새 공지는 기본값으로 비공개 저장되며, 체크 시 홈과 공지사항 목록·상세 주소에 즉시 공개됩니다.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.is_pinned}
                    onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                    disabled={isSubmitting}
                    className="mt-0.5 w-4 h-4 rounded text-[#8B6CF6] border-[#E8E3F0] focus:ring-[#8B6CF6]"
                  />
                  <div>
                    <span className="font-bold text-xs text-[#292532]">
                      상단 고정 (is_pinned)
                    </span>
                    <p className="text-[11px] text-[#777180]">
                      고정한 공지사항은 일반 공지보다 항상 목록 맨 위에 먼저 표시됩니다.
                    </p>
                  </div>
                </label>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-[#E8E3F0]">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-[#E8E3F0] text-[#777180] hover:text-[#292532] hover:bg-[#FAF9FC] font-semibold transition-colors disabled:opacity-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#8B6CF6] hover:bg-[#7854f3] text-white font-bold transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>저장 중...</span>
                    </>
                  ) : (
                    <span>{form.id ? '수정 내용 저장' : '공지사항 등록'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
