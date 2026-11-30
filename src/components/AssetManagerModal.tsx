import React, { useRef, useState, useEffect } from 'react';
import { CustomAssets, PortfolioItem } from '../types';
import { X, Upload, RotateCcw, Check, Image as ImageIcon, Loader2 } from 'lucide-react';
import { fetchPublicPortfolioDetailed } from '../lib/portfolioService';

interface AssetManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customAssets: CustomAssets;
  onUpdateAssets: (newAssets: CustomAssets) => void;
}

export const AssetManagerModal: React.FC<AssetManagerModalProps> = ({
  isOpen,
  onClose,
  customAssets,
  onUpdateAssets,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const puppyInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);

  const [publishedPhotoItems, setPublishedPhotoItems] = useState<PortfolioItem[]>([]);
  const [loadingPortfolioPhotos, setLoadingPortfolioPhotos] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    const loadPhotos = async () => {
      setLoadingPortfolioPhotos(true);
      try {
        const result = await fetchPublicPortfolioDetailed();
        if (!isMounted) return;
        if (result.status === 'ok') {
          setPublishedPhotoItems(
            result.items.filter(
              (item) => Boolean(item.imageUrl && item.is_published && !item.is_deleted)
            )
          );
        } else {
          setPublishedPhotoItems([]);
        }
      } catch {
        if (isMounted) setPublishedPhotoItems([]);
      } finally {
        if (isMounted) setLoadingPortfolioPhotos(false);
      }
    };
    loadPhotos();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const persistAssets = (updated: CustomAssets) => {
    onUpdateAssets(updated);
    try {
      localStorage.setItem('sinnara_assets', JSON.stringify(updated));
    } catch {
      // ignore storage limit
    }
  };

  const handleFileUpload = (
    field: keyof CustomAssets,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        persistAssets({ ...customAssets, [field]: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetField = (field: keyof CustomAssets) => {
    persistAssets({ ...customAssets, [field]: undefined });
  };

  const handleSelectPortfolioHero = (imageUrl: string) => {
    persistAssets({ ...customAssets, heroImage: imageUrl });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-[#E8E3F0] my-8 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-[#E8E3F0] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#514078]">
            <ImageIcon className="w-5 h-5 text-[#8B6CF6]" />
            <h3 className="font-bold text-base text-[#292532]">
              로고 및 대표 이미지 설정
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-[#F7F4FF] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
          <p className="text-xs text-[#777180] leading-relaxed">
            신나라패키지의 공식 로고 파일, 흰색 강아지 캐릭터, 또는 첫 화면 대표 작업 사진을 업로드하거나 공개 작업 사례의 실제 포장 사진 중 선택하여 반영할 수 있습니다.
          </p>

          {/* Slot 1: Puppy Mascot */}
          <div className="p-4 rounded-xl bg-[#F7F4FF] border border-[#E8E3F0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white border border-[#B8A1F7]/50 overflow-hidden flex items-center justify-center shrink-0">
                {customAssets.puppyImage ? (
                  <img
                    src={customAssets.puppyImage}
                    alt="흰색 강아지 캐릭터"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-mono text-[#8B6CF6]">기본</span>
                )}
              </div>
              <div>
                <span className="font-bold text-[#292532] block">흰색 강아지 캐릭터 마스코트</span>
                <span className="text-[11px] text-[#777180]">헤더 로고 옆 및 브랜드 포인트용</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={puppyInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload('puppyImage', e)}
              />
              <button
                type="button"
                onClick={() => puppyInputRef.current?.click()}
                className="px-3 py-1.5 bg-[#8B6CF6] text-white rounded-lg text-xs font-medium hover:bg-[#7854f3] flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>업로드</span>
              </button>
              {customAssets.puppyImage && (
                <button
                  type="button"
                  onClick={() => handleResetField('puppyImage')}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                  title="기본 그래픽으로 복원"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Slot 2: Brand Logo */}
          <div className="p-4 rounded-xl bg-[#F7F4FF] border border-[#E8E3F0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-10 rounded bg-white border border-[#B8A1F7]/50 overflow-hidden flex items-center justify-center shrink-0">
                {customAssets.logoImage ? (
                  <img
                    src={customAssets.logoImage}
                    alt="브랜드 로고"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] font-mono text-[#8B6CF6]">워드마크</span>
                )}
              </div>
              <div>
                <span className="font-bold text-[#292532] block">SINNARA PACKAGE 공식 로고</span>
                <span className="text-[11px] text-[#777180]">투명 PNG 또는 SVG 권장</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload('logoImage', e)}
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="px-3 py-1.5 bg-[#8B6CF6] text-white rounded-lg text-xs font-medium hover:bg-[#7854f3] flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>업로드</span>
              </button>
              {customAssets.logoImage && (
                <button
                  type="button"
                  onClick={() => handleResetField('logoImage')}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                  title="기본 워드마크로 복원"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Slot 3: Hero Representative Photo (Upload OR Pick from Published Portfolio) */}
          <div className="p-4 rounded-xl bg-[#F7F4FF] border border-[#E8E3F0] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-10 rounded bg-white border border-[#B8A1F7]/50 overflow-hidden flex items-center justify-center shrink-0">
                  {customAssets.heroImage ? (
                    <img
                      src={customAssets.heroImage}
                      alt="히어로 대표 사진"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] font-mono text-[#8B6CF6]">스튜디오</span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-[#292532] block">첫 화면 대표 작업 사진</span>
                  <span className="text-[11px] text-[#777180]">직접 업로드하거나 공개 작업 사례 사진 선택</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={heroInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload('heroImage', e)}
                />
                <button
                  type="button"
                  onClick={() => heroInputRef.current?.click()}
                  className="px-3 py-1.5 bg-[#8B6CF6] text-white rounded-lg text-xs font-medium hover:bg-[#7854f3] flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>업로드</span>
                </button>
                {customAssets.heroImage && (
                  <button
                    type="button"
                    onClick={() => handleResetField('heroImage')}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                    title="기본 그래픽으로 복원"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Select from published portfolio photos */}
            <div className="pt-3 border-t border-[#E8E3F0]/80">
              <div className="text-[11px] font-semibold text-[#514078] mb-2">
                공개 작업 사례의 실제 포장 사진에서 선택
              </div>
              {loadingPortfolioPhotos ? (
                <div className="flex items-center gap-1.5 text-[11px] text-[#777180] py-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8B6CF6]" />
                  <span>공개된 작업 사례 사진을 불러오는 중...</span>
                </div>
              ) : publishedPhotoItems.length === 0 ? (
                <p className="text-[11px] text-[#777180]">
                  현재 사진이 첨부된 공개 작업 사례가 없습니다. 작업 사례를 사진과 함께 공개 등록하면 이곳에서 첫 화면 대표 이미지로 바로 선택할 수 있습니다.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {publishedPhotoItems.map((item) => {
                    const isSelected = customAssets.heroImage === item.imageUrl;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => item.imageUrl && handleSelectPortfolioHero(item.imageUrl)}
                        className={`group relative rounded-lg overflow-hidden border text-left transition-all bg-white ${
                          isSelected
                            ? 'border-[#8B6CF6] ring-2 ring-[#8B6CF6]/30'
                            : 'border-[#E8E3F0] hover:border-[#8B6CF6]'
                        }`}
                        title={item.title}
                      >
                        <div className="h-16 w-full bg-[#FAF9FC] overflow-hidden">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-1.5 py-1 text-[10px] font-medium text-[#292532] truncate">
                          {item.title}
                        </div>
                        {isSelected && (
                          <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#8B6CF6] text-white flex items-center justify-center shadow">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Slot 4: KakaoTalk Channel URL */}
          <div className="p-4 rounded-xl bg-[#FEE500]/15 border border-[#FEE500]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FEE500] text-[#191919] flex items-center justify-center shrink-0 shadow-xs font-bold">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 3C6.477 3 2 6.477 2 10.768c0 2.766 1.867 5.19 4.675 6.567l-.95 3.513c-.084.307.25.56.515.396l4.24-2.617c.502.052 1.01.079 1.52.079 5.523 0 10-3.477 10-7.768C22 6.477 17.523 3 12 3z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-bold text-[#292532] block">카카오톡 채널 상담 링크</span>
                <span className="text-[11px] text-[#777180] truncate block">
                  {customAssets.kakaoChannelUrl || 'https://pf.kakao.com/_CXxcmX'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="https://pf.kakao.com/_CXxcmX"
                value={customAssets.kakaoChannelUrl || ''}
                onChange={(e) => {
                  persistAssets({ ...customAssets, kakaoChannelUrl: e.target.value });
                }}
                className="px-2.5 py-1.5 bg-white border border-[#E8E3F0] rounded-lg text-xs font-mono text-[#292532] w-48 focus:outline-none focus:border-[#8B6CF6]"
              />
              {customAssets.kakaoChannelUrl && (
                <button
                  type="button"
                  onClick={() => window.open(customAssets.kakaoChannelUrl, '_blank', 'noopener,noreferrer')}
                  className="px-2.5 py-1.5 bg-[#FEE500] hover:bg-[#fae100] text-[#191919] font-bold text-xs rounded-lg transition-colors shrink-0"
                  title="연결 테스트"
                >
                  테스트
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-[#E8E3F0] flex items-center justify-between text-xs">
          <span className="text-[#777180]">설정은 현재 브라우저에 저장됩니다.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#292532] text-white font-medium rounded-lg hover:bg-black transition-colors"
          >
            완료
          </button>
        </div>
      </div>
    </div>
  );
};
