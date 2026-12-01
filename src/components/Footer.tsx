import React, { useState } from 'react';
import { PageTab } from '../types';
import { BRAND_INFO } from '../data/content';
import { MapPin, Copy, Check, Navigation, Lock } from 'lucide-react';

interface FooterProps {
  onNavigate: (tab: PageTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [copiedAddress, setCopiedAddress] = useState(false);

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(BRAND_INFO.business.address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  return (
    <footer className="bg-[#FAF5EC] border-t border-[#E8DEC8] text-[#705847] text-xs py-14 pb-24 sm:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 mb-12">
          {/* Col 1: Brand Info & Business Registration (5 cols) */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-[#3E2716]">
                신나라패키지
              </span>
              <span className="text-xs font-mono text-[#705847]">SINNARA PACKAGE</span>
            </div>
            <p className="text-xs text-[#5C4433] leading-relaxed max-w-sm">
              굿즈 포장과 세트 구성 전문 작업실입니다. 포토카드 개별 포장부터 예약판매 특전, 행사 굿즈 세트까지 꼼꼼하게 진행합니다.
            </p>

            {/* Business Registration & Studio Address Box */}
            <div className="pt-3 border-t border-[#E8DEC8] space-y-1.5 text-xs text-[#5C4433]">
              <div className="flex items-center gap-2">
                <span className="text-[#705847] font-medium shrink-0">사업자등록번호:</span>
                <span className="font-mono font-bold text-[#3E2716] bg-[#FDFBF7] px-2 py-0.5 rounded border border-[#E8DEC8]">
                  {BRAND_INFO.business.regNumber}
                </span>
              </div>
              <div className="flex items-start gap-1.5 pt-1">
                <MapPin className="w-3.5 h-3.5 text-[#5A3921] shrink-0 mt-0.5" />
                <div className="flex-1 leading-snug">
                  <span className="text-[#705847] font-medium mr-1">주소:</span>
                  <span className="font-medium text-[#3E2716]">{BRAND_INFO.business.address}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-[#705847] font-medium shrink-0">상담 전화:</span>
                <a
                  href="tel:01045910334"
                  className="font-mono font-bold text-[#3E2716] hover:underline"
                  title="모바일에서 클릭 시 전화 연결"
                >
                  010-4591-0334
                </a>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-[#705847] font-medium shrink-0">이메일 문의:</span>
                <a
                  href="mailto:ares361@naver.com?subject=%5B%EC%8B%A0%EB%82%98%EB%9D%BC%ED%8C%A8%ED%82%A4%EC%A7%80%5D%20%EA%B5%BF%EC%A6%88%20%ED%8F%AC%EC%9E%A5%20%EA%B2%AC%EC%A0%81%20%EB%AC%B8%EC%9D%98"
                  className="font-mono font-medium text-[#4A2E1B] hover:underline"
                >
                  ares361@naver.com
                </a>
              </div>

              {/* Quick Action Buttons for Address */}
              <div className="pt-2 flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FDFBF7] hover:bg-[#FAF0CA]/60 text-[#4A2E1B] rounded text-[11px] font-medium border border-[#E8DEC8] transition-colors cursor-pointer"
                >
                  {copiedAddress ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3 text-[#5A3921]" />}
                  <span>{copiedAddress ? '주소 복사됨' : '주소 복사'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('location')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF0CA]/70 hover:bg-[#FAF0CA] text-[#4A2E1B] rounded text-[11px] font-semibold border border-[#E8DEC8] transition-colors cursor-pointer"
                >
                  <Navigation className="w-3 h-3 text-[#5A3921]" />
                  <span>찾아오는 길 안내 ↗</span>
                </button>
              </div>
            </div>
          </div>

          {/* Col 2: Navigation Links (3 cols) */}
          <div className="md:col-span-3 space-y-2.5">
            <div className="text-xs font-mono font-bold text-[#3E2716] uppercase tracking-wider mb-2">
              PAGES
            </div>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  HOME
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  포장 서비스
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('archive')}
                  className="hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  작업 사례
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('process')}
                  className="hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  진행 안내
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('notices')}
                  className="hover:text-[#3E2716] transition-colors cursor-pointer"
                >
                  공지사항
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('location')}
                  className="hover:text-[#3E2716] transition-colors font-medium text-[#4A2E1B] cursor-pointer"
                >
                  찾아오는 길
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('quote')}
                  className="hover:text-[#3E2716] transition-colors font-semibold text-[#5A3921] cursor-pointer"
                >
                  견적 문의 ↗
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Studio Operations & Admin Link (4 cols) */}
          <div className="md:col-span-4 space-y-3">
            <div className="text-xs font-mono font-bold text-[#3E2716] uppercase tracking-wider mb-2">
              STUDIO GUIDE
            </div>
            <p className="text-xs leading-relaxed text-[#705847]">
              신나라패키지는 인천테크노밸리 U1 센터 D동 615호에서 굿즈 포장과 세트 구성 작업을 진행합니다. 화물 하역 및 방문 상담은 사전 예약제로 운영됩니다.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => onNavigate('quote')}
                className="px-3.5 py-2 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded text-[11px] font-semibold text-left transition-colors cursor-pointer"
              >
                견적 문의하기 ↗
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-3.5 py-2 bg-[#FDFBF7] hover:bg-[#FAF0CA]/60 text-[#4A2E1B] rounded border border-[#E8DEC8] text-[11px] font-medium text-left transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#5A3921]" />
                <span>관리자 로그인</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Hairline & Legal Strip */}
        <div className="pt-8 border-t border-[#E8DEC8] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#705847]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>© {new Date().getFullYear()} SINNARA PACKAGE (신나라패키지). All rights reserved.</span>
            <span className="text-[#D9C9AE]">|</span>
            <span>사업자등록번호: {BRAND_INFO.business.regNumber}</span>
            <span className="text-[#D9C9AE]">|</span>
            <a
              href="tel:01045910334"
              className="hover:text-[#3E2716] hover:underline font-mono"
              title="전화 걸기"
            >
              Tel: 010-4591-0334
            </a>
            <span className="text-[#D9C9AE]">|</span>
            <a
              href="mailto:ares361@naver.com"
              className="hover:text-[#3E2716] hover:underline"
            >
              ares361@naver.com
            </a>
            <span className="text-[#D9C9AE]">|</span>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-[#3E2716] inline-flex items-center gap-1 font-mono transition-colors cursor-pointer"
              title="관리자 페이지 이동"
            >
              <Lock className="w-3 h-3" />
              <span>관리자</span>
            </button>
          </div>
          <div className="text-center sm:text-right">
            <span>{BRAND_INFO.business.address}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
