import React, { useState } from 'react';
import { BRAND_INFO } from '../data/content';
import { PageTab } from '../types';
import { MapPin, Copy, Check, Navigation, Building2 } from 'lucide-react';

interface LocationStripProps {
  onNavigate: (tab: PageTab) => void;
}

export const LocationStrip: React.FC<LocationStripProps> = ({ onNavigate }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(BRAND_INFO.business.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="py-12 sm:py-16 bg-[#FDFBF7] border-b border-[#E8DEC8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left info (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono tracking-wider text-[#705847]">
                <MapPin className="w-3.5 h-3.5 text-[#5A3921]" />
                <span>LOCATION · 찾아오는 길</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-[#3E2716] tracking-tight">
                인천테크노밸리 U1 센터 포장 스튜디오
              </h2>

              <p className="text-sm text-[#5C4433] leading-relaxed">
                신나라패키지는 수도권 및 전국 각지에서 입고되는 대량 굿즈 화물 하역과 포장 공정을 신속하고 안전하게 수행하기 위해 인천테크노밸리 U1 센터에 전용 작업실을 두고 있습니다.
              </p>

              {/* Unified Single Address & Details */}
              <div className="pt-2 space-y-2 text-xs sm:text-[13px]">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 text-[#3E2716]">
                  <span className="font-bold text-[#4A2E1B] shrink-0">주소:</span>
                  <span className="font-medium">{BRAND_INFO.business.address}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#705847]">
                  <div>
                    <span className="text-[#4A2E1B] font-medium mr-1">사업자등록번호:</span>
                    <span className="font-mono font-bold text-[#3E2716]">{BRAND_INFO.business.regNumber}</span>
                  </div>
                  <div>
                    <span className="text-[#4A2E1B] font-medium mr-1">지하철:</span>
                    <span>인천 1호선 갈산역 2번 출구</span>
                  </div>
                  <div>
                    <span className="text-[#4A2E1B] font-medium mr-1">상담전화:</span>
                    <a
                      href="tel:01045910334"
                      className="font-mono font-bold text-[#3E2716] hover:underline"
                      title="전화 걸기"
                    >
                      010-4591-0334
                    </a>
                  </div>
                  <div>
                    <span className="text-[#4A2E1B] font-medium mr-1">이메일:</span>
                    <a
                      href="mailto:ares361@naver.com?subject=%5B%EC%8B%A0%EB%82%98%EB%9D%BC%ED%8C%A8%ED%82%A4%EC%A7%80%5D%20%EA%B5%BF%EC%A6%88%20%ED%8F%AC%EC%9E%A5%20%EA%B2%AC%EC%A0%81%20%EB%AC%B8%EC%9D%98"
                      className="font-mono text-[#4A2E1B] hover:underline"
                    >
                      ares361@naver.com
                    </a>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FDFBF7] hover:bg-[#FAF0CA]/60 text-[#4A2E1B] rounded-lg text-xs font-semibold border border-[#E8DEC8] transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5 text-[#5A3921]" />}
                  <span>{copied ? '주소 복사 완료' : '주소 복사하기'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('location')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5A3921] text-[#FDFBF7] hover:bg-[#432918] rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>상세 교통 및 화물 입고 안내</span>
                </button>
              </div>
            </div>

            {/* Right Mini Card (5 cols) */}
            <div className="lg:col-span-5 bg-[#FDFBF7] p-6 rounded-xl border border-[#E8DEC8] space-y-4">
              <div className="flex items-center justify-between border-b border-[#E8DEC8] pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#5A3921]" />
                  <span className="text-xs font-bold text-[#3E2716]">D동 6층 615호</span>
                </div>
                <span className="text-[11px] font-medium text-[#5C4433]">
                  화물 엘리베이터 완비
                </span>
              </div>

              <div className="space-y-2 text-xs text-[#705847]">
                <div className="flex items-start gap-2">
                  <span className="font-semibold text-[#4A2E1B] shrink-0">화물 하역:</span>
                  <span>지상 6층 드라이브인 직진입으로 대량 화물 및 다마스/라보 편리한 하역</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-semibold text-[#4A2E1B] shrink-0">방문 상담:</span>
                  <span>포장 견적 및 굿즈 샘플 대조 미팅은 사전 예약제로 운영됩니다.</span>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <a
                  href={BRAND_INFO.business.naverMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center py-2.5 bg-[#03C75A]/10 hover:bg-[#03C75A]/20 text-[#028A3F] rounded-lg text-xs font-bold border border-[#03C75A]/25 transition-colors"
                >
                  네이버 지도 ↗
                </a>
                <a
                  href={BRAND_INFO.business.kakaoMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center py-2.5 bg-[#FEE500]/45 hover:bg-[#FEE500]/70 text-[#3C1E1E] rounded-lg text-xs font-bold border border-[#E5CA00] transition-colors"
                >
                  카카오맵 ↗
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
