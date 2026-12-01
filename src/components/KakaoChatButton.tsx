import React from 'react';

interface KakaoChatButtonProps {
  kakaoChannelUrl?: string;
}

export const KakaoChatButton: React.FC<KakaoChatButtonProps> = ({
  kakaoChannelUrl = 'https://pf.kakao.com/_CXxcmX',
}) => {
  const targetUrl =
    (kakaoChannelUrl && kakaoChannelUrl.trim()) || 'https://pf.kakao.com/_CXxcmX';

  return (
    <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:bottom-6 right-4 sm:right-6 z-40">
      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-2.5 sm:py-3 bg-[#FEE500] hover:bg-[#F7DD00] active:bg-[#EBD100] text-[#191919] font-bold text-xs sm:text-sm rounded-full shadow-md hover:shadow-lg transition-all duration-200 border border-[#E5CA00] focus:outline-none focus:ring-2 focus:ring-[#4A2E1B]/40"
        title="카카오톡 1:1 상담"
        aria-label="카카오톡 상담"
      >
        <span className="w-5 h-5 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 fill-current text-[#191919]" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3C6.477 3 2 6.477 2 10.768c0 2.766 1.867 5.19 4.675 6.567l-.95 3.513c-.084.307.25.56.515.396l4.24-2.617c.502.052 1.01.079 1.52.079 5.523 0 10-3.477 10-7.768C22 6.477 17.523 3 12 3z" />
          </svg>
        </span>
        <span className="whitespace-nowrap tracking-tight">카카오톡 상담</span>
      </a>
    </div>
  );
};
