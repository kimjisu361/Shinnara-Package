import React, { useState } from 'react';
import { PageTab, CustomAssets } from '../types';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  currentTab: PageTab;
  onSelectTab: (tab: PageTab) => void;
  customAssets: CustomAssets;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: PageTab; labelKr: string }[] = [
    { id: 'home', labelKr: 'HOME' },
    { id: 'services', labelKr: '포장 서비스' },
    { id: 'archive', labelKr: '작업 사례' },
    { id: 'process', labelKr: '진행 안내' },
    { id: 'notices', labelKr: '공지사항' },
    { id: 'location', labelKr: '찾아오는 길' },
    { id: 'quote', labelKr: '견적 문의' },
  ];

  const handleNavClick = (tab: PageTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF6EC]/95 backdrop-blur-md border-b border-[#E8DEC8] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-6">
        {/* Left Brand Title */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-left focus:outline-none group shrink-0"
          aria-label="신나라패키지 홈으로 이동"
        >
          <span className="text-lg sm:text-xl font-bold tracking-tight text-[#4A2E1B] group-hover:text-[#3E2716] transition-colors whitespace-nowrap">
            신나라패키지
          </span>
        </button>

        {/* Desktop 7-Item Navigation */}
        <nav
          aria-label="주요 메뉴"
          className="hidden md:flex items-center gap-5 lg:gap-8 text-[14px] lg:text-[15px]"
        >
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`whitespace-nowrap relative py-1.5 transition-colors focus:outline-none cursor-pointer ${
                  isActive
                    ? 'text-[#3E2716] font-bold'
                    : 'text-[#5C4433] font-medium hover:text-[#3E2716]'
                }`}
              >
                <span>{item.labelKr}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#4A2E1B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center p-2 text-[#4A2E1B] hover:bg-[#FAF0CA]/60 rounded-lg focus:outline-none"
          aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="모바일 메뉴"
          className="md:hidden bg-[#FDFBF7] border-b border-[#E8DEC8] px-4 py-3 animate-in slide-in-from-top-2 duration-150"
        >
          <div className="flex flex-col divide-y divide-[#E8DEC8]/70">
            {navItems.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center justify-between px-2 py-3.5 text-left text-[15px] transition-colors ${
                    isActive
                      ? 'text-[#3E2716] font-bold'
                      : 'text-[#5C4433] font-medium hover:text-[#3E2716]'
                  }`}
                >
                  <span
                    className={
                      isActive ? 'border-b-[1.5px] border-[#4A2E1B] pb-0.5' : ''
                    }
                  >
                    {item.labelKr}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
