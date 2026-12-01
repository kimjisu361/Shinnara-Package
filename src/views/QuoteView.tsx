import React, { useState, useEffect, useRef } from 'react';
import { CONTACT_CHANNELS } from '../data/content';
import { QuoteFormData } from '../types';
import {
  Send,
  Phone,
  MessageCircle,
  Mail,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  UploadCloud,
  FileCheck,
  Loader2,
  X,
} from 'lucide-react';

const MAX_QUOTE_FILE_BYTES = 7 * 1024 * 1024; // 7MB (keeps safe headroom under Netlify Forms 8MB total request cap)
const ALLOWED_QUOTE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'zip'] as const;
const ALLOWED_QUOTE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-zip',
  'multipart/x-zip',
]);

const validateQuoteAttachment = (file: File): string | null => {
  if (!file) return null;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const mime = (file.type || '').toLowerCase().trim();

  const isExtValid = (ALLOWED_QUOTE_EXTENSIONS as readonly string[]).includes(ext);
  const isMimeValid = !mime || ALLOWED_QUOTE_MIME_TYPES.has(mime);

  if (!isExtValid || !isMimeValid) {
    return '허용되지 않는 파일 형식입니다. JPG, PNG, WebP, PDF, ZIP 파일만 첨부할 수 있습니다.';
  }

  if (file.size <= 0) {
    return '빈 파일은 첨부할 수 없습니다. 다른 파일을 선택해 주세요.';
  }

  if (file.size > MAX_QUOTE_FILE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `첨부 파일 용량(${sizeMb}MB)이 최대 허용 용량(7MB)을 초과했습니다. 7MB 이하의 파일을 선택해 주세요.`;
  }

  return null;
};

// Helper to format quantity with thousand commas if it contains 4+ digit numbers
const formatQuantity = (val: string): string => {
  if (!val || !val.trim()) return '미입력';
  const trimmed = val.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed).toLocaleString('ko-KR');
  }
  return trimmed.replace(/\b\d{4,}\b/g, (num) => Number(num).toLocaleString('ko-KR'));
};

// Helper to convert internal code like 'needConsult' to natural Korean label
const getMaterialReadyLabel = (val: string): string => {
  switch (val) {
    case 'ready':
      return '고객사 자체 준비 (자재 직접 제공)';
    case 'sinnaraSupplied':
      return '신나라패키지 표준 포장재(OPP/슬리브) 사용 희망';
    case 'needConsult':
      return '자재 별도 상담 필요 (적합한 자재 추천 요청)';
    default:
      return '상담 후 결정';
  }
};

// Helper to generate a clean, structured inquiry summary for on-screen preview
const generateFormattedSummary = (
  data: QuoteFormData,
  fileName?: string,
  fileSizeKb?: number
): string => {
  const formattedQty = formatQuantity(data.estimatedQuantity);
  const materialLabel = getMaterialReadyLabel(data.materialReady);
  const fileText = fileName
    ? `${fileName}${fileSizeKb !== undefined ? ` (${fileSizeKb} KB)` : ''}`
    : '첨부 없음';

  return `================================================
[신나라패키지] 포장 견적 문의 상세 내역
================================================

[1. 고객 정보]
• 문의 유형: ${data.inquiryType}
• 업체명(브랜드명): ${data.companyName.trim() || '미입력'}
• 담당자 성함: ${data.contactName.trim() || '미입력'}
• 연락처(전화번호): ${data.phone.trim() || '미입력'}
• 이메일 주소: ${data.email.trim() || '미입력'}

[2. 굿즈 및 포장 정보]
• 굿즈 종류: ${data.goodsType.trim() || '미입력'}
• 예상 수량: ${formattedQty}
• 굿즈 크기/규격: ${data.goodsSize.trim() || '미입력 (상담 시 규격 확인)'}
• 희망 포장 방식: ${data.packagingMethod.trim() || '미입력 (상담 시 포장 방식 제안 요청)'}
• 포장재(부자재) 준비: ${materialLabel}

[3. 일정 및 추가 요청 사항]
• 희망 작업 일정: ${data.targetSchedule.trim() || '미입력 (일정 협의)'}
• 첨부 파일: ${fileText}
• 개인정보 수집·이용 동의: ${data.agreePrivacy ? '동의 완료' : '미동의'}

------------------------------------------------
[추가 요청 사항]
${data.additionalRequests.trim() || '미입력 (별도 특이사항 없음)'}
================================================
(접수 시각: ${new Date().toLocaleString('ko-KR')})`;
};

interface QuoteViewProps {
  kakaoChannelUrl?: string;
  scrollTarget?: string | null;
  onScrollTargetConsumed?: () => void;
  initialInquiryType?: '일반 포장' | '정기·반복 포장';
  onOpenNotice?: (noticeId: string) => void;
}

export const QuoteView: React.FC<QuoteViewProps> = ({
  kakaoChannelUrl,
  scrollTarget,
  onScrollTargetConsumed,
  initialInquiryType = '일반 포장',
  onOpenNotice,
}) => {
  const [formData, setFormData] = useState<QuoteFormData>({
    inquiryType: initialInquiryType,
    companyName: '',
    contactName: '',
    phone: '',
    email: '',
    goodsType: '',
    estimatedQuantity: '',
    goodsSize: '',
    packagingMethod: '',
    materialReady: 'needConsult',
    targetSchedule: '',
    fileNote: '',
    additionalRequests: '',
    agreePrivacy: false,
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      inquiryType: initialInquiryType,
    }));
  }, [initialInquiryType]);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [fileError, setFileError] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<
      Record<
        | 'companyName'
        | 'contactName'
        | 'phone'
        | 'email'
        | 'goodsType'
        | 'estimatedQuantity'
        | 'agreePrivacy',
        string
      >
    >
  >({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [emailCopyStatus, setEmailCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [phoneCopyStatus, setPhoneCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.removeItem('sinnara_inquiries');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!scrollTarget) return;
    const timer = window.setTimeout(() => {
      const targetEl = document.getElementById(scrollTarget);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      onScrollTargetConsumed?.();
    }, 80);

    return () => window.clearTimeout(timer);
  }, [scrollTarget, onScrollTargetConsumed]);

  const handleCopyEmail = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const emailToCopy = CONTACT_CHANNELS.email.value;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(emailToCopy)
        .then(() => {
          setEmailCopyStatus('copied');
          setTimeout(() => setEmailCopyStatus('idle'), 2500);
        })
        .catch(() => fallbackCopyEmail(emailToCopy));
    } else {
      fallbackCopyEmail(emailToCopy);
    }
  };

  const fallbackCopyEmail = (text: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) {
        setEmailCopyStatus('copied');
        setTimeout(() => setEmailCopyStatus('idle'), 2500);
        return;
      }
    } catch {
      // ignore
    }
    setEmailCopyStatus('failed');
    setTimeout(() => setEmailCopyStatus('idle'), 4000);
  };

  const handleCopyPhone = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const phoneToCopy = CONTACT_CHANNELS.phone.value;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(phoneToCopy)
        .then(() => {
          setPhoneCopyStatus('copied');
          setTimeout(() => setPhoneCopyStatus('idle'), 2500);
        })
        .catch(() => fallbackCopyPhone(phoneToCopy));
    } else {
      fallbackCopyPhone(phoneToCopy);
    }
  };

  const fallbackCopyPhone = (text: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) {
        setPhoneCopyStatus('copied');
        setTimeout(() => setPhoneCopyStatus('idle'), 2500);
        return;
      }
    } catch {
      // ignore
    }
    setPhoneCopyStatus('failed');
    setTimeout(() => setPhoneCopyStatus('idle'), 4000);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
      if (name === 'agreePrivacy' && checked) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.agreePrivacy;
          if (Object.keys(next).length === 0 && !fileError) {
            setErrorMessage('');
          }
          return next;
        });
      }
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (name === 'companyName' && value.trim()) delete next.companyName;
      if (name === 'contactName' && value.trim()) delete next.contactName;
      if (name === 'goodsType' && value.trim()) delete next.goodsType;
      if (name === 'estimatedQuantity' && value.trim()) delete next.estimatedQuantity;
      if (name === 'phone' || name === 'email') {
        const nextPhone = name === 'phone' ? value : formData.phone;
        const nextEmail = name === 'email' ? value : formData.email;
        if (nextPhone.trim() || nextEmail.trim()) {
          delete next.phone;
          if (!nextEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail.trim())) {
            delete next.email;
          }
        }
      }
      if (Object.keys(next).length === 0 && !fileError) {
        setErrorMessage('');
      }
      return next;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError('');

    if (!file) {
      setSelectedFile(null);
      setSelectedFileName('');
      setFormData((prev) => ({ ...prev, fileNote: '' }));
      return;
    }

    const validationError = validateQuoteAttachment(file);
    if (validationError) {
      e.target.value = '';
      setSelectedFile(null);
      setSelectedFileName('');
      setFormData((prev) => ({ ...prev, fileNote: '' }));
      setFileError(validationError);
      return;
    }

    setSelectedFile(file);
    setSelectedFileName(file.name);
    setFormData((prev) => ({
      ...prev,
      fileNote: `${file.name} (${Math.round(file.size / 1024)} KB)`,
    }));
  };

  const handleClearFile = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setSelectedFile(null);
    setSelectedFileName('');
    setFileError('');
    setFormData((prev) => ({ ...prev, fileNote: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage('');

    const nextErrors: Partial<
      Record<
        | 'companyName'
        | 'contactName'
        | 'phone'
        | 'email'
        | 'goodsType'
        | 'estimatedQuantity'
        | 'agreePrivacy',
        string
      >
    > = {};
    const errorLabels: string[] = [];
    let firstInvalidId: string | null = null;

    if (!formData.companyName.trim()) {
      nextErrors.companyName = '업체명 또는 브랜드명을 입력해 주세요.';
      errorLabels.push('업체명 또는 브랜드명');
      firstInvalidId ??= 'quote-companyName';
    }
    if (!formData.contactName.trim()) {
      nextErrors.contactName = '담당자 성함을 입력해 주세요.';
      errorLabels.push('담당자 성함');
      firstInvalidId ??= 'quote-contactName';
    }
    if (!formData.phone.trim() && !formData.email.trim()) {
      const contactMsg = '연락처(전화번호) 또는 이메일 중 최소 하나를 입력해 주세요.';
      nextErrors.phone = contactMsg;
      nextErrors.email = contactMsg;
      errorLabels.push('연락처 또는 이메일');
      firstInvalidId ??= 'quote-phone';
    } else if (
      formData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      nextErrors.email = '올바른 이메일 주소 형식을 입력해 주세요. (예: your@company.com)';
      errorLabels.push('이메일 주소');
      firstInvalidId ??= 'quote-email';
    }
    if (!formData.goodsType.trim()) {
      nextErrors.goodsType = '굿즈 종류를 입력해 주세요. (미정인 경우 "미정"으로 입력 가능)';
      errorLabels.push('굿즈 종류');
      firstInvalidId ??= 'quote-goodsType';
    }
    if (!formData.estimatedQuantity.trim()) {
      nextErrors.estimatedQuantity =
        '예상 작업 수량을 입력해 주세요. (미정인 경우 "미정"으로 입력 가능)';
      errorLabels.push('예상 작업 수량');
      firstInvalidId ??= 'quote-estimatedQuantity';
    }
    if (selectedFile) {
      const attachmentError = validateQuoteAttachment(selectedFile);
      if (attachmentError) {
        setFileError(attachmentError);
        errorLabels.push('첨부 파일');
        firstInvalidId ??= 'quote-file-input';
      }
    }
    if (!formData.agreePrivacy) {
      nextErrors.agreePrivacy = '개인정보 수집 및 이용에 동의해 주세요.';
      errorLabels.push('개인정보 수집 및 이용 동의');
      firstInvalidId ??= 'quote-agree-privacy';
    }

    setFieldErrors(nextErrors);

    if (errorLabels.length > 0) {
      setErrorMessage(
        `다음 항목을 확인해 주세요: ${errorLabels.join(', ')}. 각 입력란 아래의 안내를 보고 수정해 주세요.`
      );
      window.setTimeout(() => {
        const target = firstInvalidId ? document.getElementById(firstInvalidId) : null;
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.focus({ preventScroll: true });
        } else {
          errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 50);
      return;
    }

    setIsSubmitting(true);

    try {
      const fileSizeKb = selectedFile ? Math.round(selectedFile.size / 1024) : undefined;
      const formattedQty = formatQuantity(formData.estimatedQuantity);
      const materialLabel = getMaterialReadyLabel(formData.materialReady);
      const fileText = selectedFileName
        ? `${selectedFileName}${fileSizeKb !== undefined ? ` (${fileSizeKb} KB)` : ''}`
        : '첨부 없음';

      const netlifyData = new FormData();
      netlifyData.append('form-name', 'quote-form');
      netlifyData.append('bot-field', '');
      netlifyData.append(
        'subject',
        `[신나라패키지] 새 견적 문의 접수 (${formData.inquiryType}) - ${formData.companyName.trim()}`
      );

      netlifyData.append('[고객 정보] 문의 유형', formData.inquiryType);
      netlifyData.append('[고객 정보] 업체명', formData.companyName.trim());
      netlifyData.append('[고객 정보] 담당자', formData.contactName.trim());
      netlifyData.append('[고객 정보] 연락처', formData.phone.trim() || '미입력');
      netlifyData.append('[고객 정보] 이메일', formData.email.trim() || '미입력');

      netlifyData.append('[굿즈 및 포장 정보] 굿즈 종류', formData.goodsType.trim());
      netlifyData.append('[굿즈 및 포장 정보] 예상 수량', formattedQty);
      netlifyData.append('[굿즈 및 포장 정보] 굿즈 크기', formData.goodsSize.trim() || '미입력 (상담 시 규격 확인)');
      netlifyData.append('[굿즈 및 포장 정보] 포장 방식', formData.packagingMethod.trim() || '미입력 (상담 시 추천 희망)');
      netlifyData.append('[굿즈 및 포장 정보] 자재 준비', materialLabel);

      netlifyData.append('[일정 및 추가 요청 사항] 희망 일정', formData.targetSchedule.trim() || '미입력 (일정 협의)');
      netlifyData.append('[일정 및 추가 요청 사항] 첨부 파일', fileText);
      netlifyData.append('[일정 및 추가 요청 사항] 추가 요청 사항', formData.additionalRequests.trim() || '미입력 (별도 추가 요청 없음)');
      netlifyData.append('개인정보 수집·이용 동의', formData.agreePrivacy ? '동의 완료' : '미동의');

      if (selectedFile) {
        netlifyData.append('file', selectedFile);
      }

      const response = await fetch('/', {
        method: 'POST',
        body: netlifyData,
      });

      if (!response.ok) {
        throw new Error(`Netlify form error (HTTP ${response.status})`);
      }

      try {
        localStorage.removeItem('sinnara_inquiries');
      } catch {
        // ignore storage error
      }

      setIsSubmitted(true);
      window.scrollTo({ top: 300, behavior: 'smooth' });
    } catch (err) {
      console.error('Netlify submission failed:', err);
      setIsSubmitted(false);
      setErrorMessage(
        '견적 접수 전송에 실패했습니다. 입력하신 내용과 첨부 파일은 그대로 유지되어 있으니 잠시 후 다시 시도하시거나, 카카오톡 상담 또는 대표전화(010-4591-0334)로 문의해 주세요.'
      );
      setTimeout(() => {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateInquirySummary = () => {
    const fileSizeKb = selectedFile ? Math.round(selectedFile.size / 1024) : undefined;
    return generateFormattedSummary(formData, selectedFileName, fileSizeKb);
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(generateInquirySummary());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const kakaoHref =
    (kakaoChannelUrl && kakaoChannelUrl.trim()) || CONTACT_CHANNELS.kakao.link;

  return (
    <div className="py-12 sm:py-16 bg-[#FDFBF7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mb-10">
          <span className="text-xs font-mono font-bold tracking-widest text-[#705847] uppercase block mb-2">
            GET A QUOTE
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#3E2716] tracking-tight mb-4">
            굿즈 포장 견적 문의
          </h1>
          <p className="text-base sm:text-lg text-[#5C4433] leading-relaxed mb-3">
            포장할 굿즈의 종류와 수량, 원하는 포장 방식을 알려주세요. 내용을 확인하고 작업 범위와 일정을 안내해 드립니다.
          </p>
          <a
            href="#quote-faq"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('quote-faq')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#5A3921] hover:text-[#3E2716] underline underline-offset-4 transition-colors"
          >
            <span>자주 묻는 질문 보기</span>
            <span aria-hidden="true">↓</span>
          </a>
        </div>

        {/* Contact Channels Grid */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-mono font-bold text-[#705847] uppercase tracking-wider">
              INQUIRY CHANNELS · 상담 접수 창구
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Phone */}
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#E8DEC8] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[#5A3921]">
                    <Phone className="w-4 h-4" />
                    <span className="text-xs font-bold text-[#3E2716]">{CONTACT_CHANNELS.phone.label}</span>
                  </div>
                  <span className="text-[11px] font-medium text-[#705847]">상담 전화</span>
                </div>

                <a
                  href="tel:01045910334"
                  className="text-sm font-bold text-[#3E2716] hover:underline mb-1 font-mono block select-all cursor-pointer"
                  title="모바일에서 클릭 시 바로 전화 연결"
                >
                  {CONTACT_CHANNELS.phone.value}
                </a>

                <div className="text-[11px] text-[#705847] leading-tight">
                  {CONTACT_CHANNELS.phone.note}
                </div>

                {phoneCopyStatus === 'copied' && (
                  <div className="mt-2.5 py-1 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>전화번호가 복사되었습니다.</span>
                  </div>
                )}

                {phoneCopyStatus === 'failed' && (
                  <div className="mt-2.5 py-1.5 px-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-tight flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>위 전화번호(010-4591-0334)를 직접 복사해 주세요.</span>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-[#E8DEC8] flex items-center justify-between text-[11px]">
                <a
                  href="tel:01045910334"
                  className="font-semibold text-[#5A3921] hover:underline flex items-center gap-1"
                  title="전화 걸기"
                >
                  <span>전화 걸기</span>
                  <span className="font-mono">↗</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="text-[#705847] hover:text-[#3E2716] font-mono flex items-center gap-1 transition-colors focus:outline-none cursor-pointer"
                  title="전화번호 클립보드 복사"
                >
                  {phoneCopyStatus === 'copied' ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>복사됨</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5">
                      <Copy className="w-3 h-3" />
                      <span>번호 복사</span>
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* KakaoTalk + Email Fallback directly below Kakao button */}
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#E8DEC8] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[#5A3921]">
                    <MessageCircle className="w-4 h-4" />
                    <span className="text-xs font-bold text-[#3E2716]">{CONTACT_CHANNELS.kakao.label}</span>
                  </div>
                  <span className="text-[11px] font-medium text-[#705847]">공식 채널</span>
                </div>
                <div className="text-sm font-semibold text-[#3E2716] mb-1">
                  {CONTACT_CHANNELS.kakao.value}
                </div>
                <div className="text-[11px] text-[#705847] leading-tight mb-3">
                  {CONTACT_CHANNELS.kakao.note}
                </div>

                <a
                  href={kakaoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#FEE500] hover:bg-[#F7DD00] text-[#191919] font-bold rounded-lg text-xs border border-[#E5CA00] transition-colors"
                  title="카카오톡 1:1 상담 채팅 바로가기"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3C6.477 3 2 6.477 2 10.768c0 2.766 1.867 5.19 4.675 6.567l-.95 3.513c-.084.307.25.56.515.396l4.24-2.617c.502.052 1.01.079 1.52.079 5.523 0 10-3.477 10-7.768C22 6.477 17.523 3 12 3z" />
                  </svg>
                  <span>카카오톡 상담 바로가기</span>
                </a>

                <p className="mt-2.5 text-[11px] text-[#5C4433] leading-relaxed">
                  카카오톡 상담이 어려우시면{' '}
                  <a
                    href="mailto:ares361@naver.com"
                    className="font-semibold text-[#3E2716] underline underline-offset-2 hover:text-[#5A3921]"
                  >
                    ares361@naver.com
                  </a>
                  으로 문의해 주세요.
                </p>
              </div>
            </div>

            {/* Email */}
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#E8DEC8] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[#5A3921]">
                    <Mail className="w-4 h-4" />
                    <span className="text-xs font-bold text-[#3E2716]">{CONTACT_CHANNELS.email.label}</span>
                  </div>
                  <span className="text-[11px] font-medium text-[#705847]">공식 이메일</span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="w-full text-left group focus:outline-none mb-1 cursor-pointer"
                  title="클릭하여 이메일 주소 복사하기"
                >
                  <span className="text-sm font-semibold text-[#3E2716] group-hover:underline font-mono block select-all">
                    {CONTACT_CHANNELS.email.value}
                  </span>
                </button>

                <div className="text-[11px] text-[#705847] leading-tight">
                  {CONTACT_CHANNELS.email.note}
                </div>

                {emailCopyStatus === 'copied' && (
                  <div className="mt-2.5 py-1 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>이메일 주소가 복사되었습니다.</span>
                  </div>
                )}

                {emailCopyStatus === 'failed' && (
                  <div className="mt-2.5 py-1.5 px-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-tight flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>클립보드 복사를 지원하지 않는 환경입니다. 위 이메일 주소를 직접 선택해서 복사해 주세요.</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="mt-3 pt-3 border-t border-[#E8DEC8] text-[11px] text-[#5A3921] hover:text-[#3E2716] font-semibold text-left flex items-center justify-between group transition-colors focus:outline-none cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  {emailCopyStatus === 'copied' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">이메일 주소가 복사되었습니다.</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>이메일 주소 복사하기</span>
                    </>
                  )}
                </span>
                <span className="text-[10px] text-[#705847] font-mono">COPY</span>
              </button>
            </div>
          </div>
        </div>

        {/* Form Container + Above-Form Notices & Recurring Packaging Guide */}
        <div className="max-w-4xl mx-auto space-y-5">
          {/* General 3-Paragraph Packaging Notice */}
          <div className="p-5 sm:p-6 rounded-xl bg-[#FAF5EC] border border-[#E8DEC8] text-xs sm:text-sm text-[#4A2E1B] space-y-1.5 leading-relaxed">
            <p>포장 작업 방식은 제품의 형태, 수량, 요청 사항에 따라 달라집니다.</p>
            <p>대지는 고객사에서 제작·준비해 주셔야 하며, OPP 봉투 등 부자재는 상담을 통해 안내드립니다.</p>
            <p>단순 보관이나 단순 택배 대행만 단독으로 진행하지 않습니다.</p>
          </div>

          {/* Recurring Packaging Consultation Guide (Scroll Target immediately above form inputs) */}
          <div
            id="recurring-packaging-guide"
            className="scroll-mt-24 p-5 sm:p-7 rounded-xl bg-[#FAF0CA] border border-[#E2CF91] space-y-2"
          >
            <h2 className="text-base sm:text-lg font-bold text-[#3E2716]">
              정기·반복 포장 안내
            </h2>
            <p className="text-xs sm:text-sm text-[#4A2E1B] leading-relaxed">
              매월 정해진 물량부터 신상품 출시·예약판매·행사 일정에 따른 수시 작업까지, 정기·반복 포장을 상담하실 수 있습니다.
            </p>
            <p className="text-xs sm:text-sm text-[#4A2E1B] leading-relaxed">
              굿즈 종류, 회차별 예상 수량, 희망 납품 일정을 아래 양식의 &apos;추가 요청사항&apos;에 함께 남겨주시면 진행 방식과 작업 범위를 협의합니다.
            </p>
            <p className="text-xs sm:text-sm font-medium text-[#3E2716] leading-relaxed">
              단, 단순 보관이나 택배 대행만 단독으로 진행하지 않습니다.
            </p>
          </div>

          {/* Form Box */}
          <div className="bg-white/95 border border-[#E8DEC8] rounded-2xl p-6 sm:p-10 shadow-xs">
            {isSubmitted ? (
              <div className="text-center py-10 space-y-6 animate-in fade-in duration-300">
                <div className="w-16 h-16 rounded-full bg-[#FAF0CA] text-[#5A3921] flex items-center justify-center mx-auto border border-[#E2CF91]">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-[#3E2716]">
                    견적 문의 내용이 정상 접수되었습니다.
                  </h3>
                  <p className="text-sm text-[#5C4433] max-w-md mx-auto">
                    접수해 주신 내용을 토대로 담당자가 검토 후 기재해 주신 연락처로 상담을 안내해 드리겠습니다.
                  </p>
                </div>

                <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-xl p-5 text-left text-xs font-mono text-[#4A2E1B] max-w-lg mx-auto whitespace-pre-line leading-relaxed">
                  {generateInquirySummary()}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5A3921] hover:bg-[#432918] text-[#FDFBF7] rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? '클립보드에 복사됨' : '견적 내용 텍스트 복사하기'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSubmitted(false);
                      setSelectedFile(null);
                      setSelectedFileName('');
                      setFileError('');
                      setFieldErrors({});
                      setErrorMessage('');
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                      setFormData({
                        inquiryType: initialInquiryType,
                        companyName: '',
                        contactName: '',
                        phone: '',
                        email: '',
                        goodsType: '',
                        estimatedQuantity: '',
                        goodsSize: '',
                        packagingMethod: '',
                        materialReady: 'needConsult',
                        targetSchedule: '',
                        fileNote: '',
                        additionalRequests: '',
                        agreePrivacy: false,
                      });
                    }}
                    className="px-5 py-2.5 bg-[#FDFBF7] border border-[#E8DEC8] text-[#4A2E1B] rounded-lg text-xs font-medium hover:bg-[#FAF5EC] cursor-pointer"
                  >
                    새로운 문의 작성하기
                  </button>
                </div>
              </div>
            ) : (
              <form
                name="quote-form"
                method="POST"
                data-netlify="true"
                data-netlify-honeypot="bot-field"
                encType="multipart/form-data"
                onSubmit={handleSubmit}
                noValidate
                className="space-y-8"
              >
                <input type="hidden" name="form-name" value="quote-form" />
                <input
                  type="hidden"
                  name="subject"
                  value={`[신나라패키지] 새 견적 문의 접수 (${formData.inquiryType})`}
                />
                <input type="hidden" name="[고객 정보] 문의 유형" value={formData.inquiryType} />
                <div className="hidden">
                  <label>
                    스팸 방지 필드 <input name="bot-field" />
                  </label>
                </div>

                {errorMessage && (
                  <div
                    ref={errorBannerRef}
                    role="alert"
                    className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{errorMessage}</span>
                  </div>
                )}

                {/* Inquiry Type Selector */}
                <div>
                  <span
                    id="quote-inquiry-type-label"
                    className="block text-xs font-semibold text-[#4A2E1B] mb-2"
                  >
                    문의 유형 <span className="text-[#8B4513]">*</span>
                  </span>
                  <div
                    role="group"
                    aria-labelledby="quote-inquiry-type-label"
                    className="grid grid-cols-2 gap-3"
                  >
                    {(['일반 포장', '정기·반복 포장'] as const).map((typeOption) => {
                      const isSelected = formData.inquiryType === typeOption;
                      return (
                        <button
                          key={typeOption}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, inquiryType: typeOption }))
                          }
                          aria-pressed={isSelected}
                          className={`px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#FAF0CA] border-[#5A3921] text-[#3E2716] font-bold shadow-xs'
                              : 'bg-[#FAF5EC]/60 border-[#E8DEC8] text-[#5C4433] hover:bg-[#FAF5EC] font-medium'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                            <span>{typeOption}</span>
                            {isSelected && <Check className="w-4 h-4 text-[#5A3921] shrink-0" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 1: Client Information */}
                <div>
                  <h3 className="text-base font-bold text-[#3E2716] mb-4 pb-2 border-b border-[#E8DEC8]">
                    1. 의뢰 담당자 정보
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="quote-companyName"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        업체명 또는 브랜드명 <span className="text-[#8B4513]">*</span>
                      </label>
                      <input
                        id="quote-companyName"
                        type="text"
                        name="companyName"
                        value={formData.companyName}
                        onChange={handleInputChange}
                        aria-invalid={Boolean(fieldErrors.companyName)}
                        aria-describedby={
                          fieldErrors.companyName ? 'quote-companyName-error' : undefined
                        }
                        placeholder="예: 굿즈스튜디오 / 개인 판매자명 / 미정"
                        className={`w-full px-3.5 py-2.5 border rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none transition-colors ${
                          fieldErrors.companyName
                            ? 'bg-rose-50/50 border-rose-500 focus:border-rose-600 focus:bg-white'
                            : 'bg-[#FAF5EC]/70 border-[#E8DEC8] focus:border-[#5A3921] focus:bg-white'
                        }`}
                        required
                      />
                      {fieldErrors.companyName && (
                        <p
                          id="quote-companyName-error"
                          role="alert"
                          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.companyName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-contactName"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        담당자 성함 <span className="text-[#8B4513]">*</span>
                      </label>
                      <input
                        id="quote-contactName"
                        type="text"
                        name="contactName"
                        value={formData.contactName}
                        onChange={handleInputChange}
                        aria-invalid={Boolean(fieldErrors.contactName)}
                        aria-describedby={
                          fieldErrors.contactName ? 'quote-contactName-error' : undefined
                        }
                        placeholder="예: 홍길동"
                        className={`w-full px-3.5 py-2.5 border rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none transition-colors ${
                          fieldErrors.contactName
                            ? 'bg-rose-50/50 border-rose-500 focus:border-rose-600 focus:bg-white'
                            : 'bg-[#FAF5EC]/70 border-[#E8DEC8] focus:border-[#5A3921] focus:bg-white'
                        }`}
                        required
                      />
                      {fieldErrors.contactName && (
                        <p
                          id="quote-contactName-error"
                          role="alert"
                          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.contactName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-phone"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        연락처 (전화번호)
                      </label>
                      <input
                        id="quote-phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={fieldErrors.phone ? 'quote-phone-error' : undefined}
                        placeholder="예: 010-1234-5678"
                        className={`w-full px-3.5 py-2.5 border rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none transition-colors ${
                          fieldErrors.phone
                            ? 'bg-rose-50/50 border-rose-500 focus:border-rose-600 focus:bg-white'
                            : 'bg-[#FAF5EC]/70 border-[#E8DEC8] focus:border-[#5A3921] focus:bg-white'
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p
                          id="quote-phone-error"
                          role="alert"
                          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.phone}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-email"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        이메일 주소
                      </label>
                      <input
                        id="quote-email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'quote-email-error' : undefined}
                        placeholder="예: your@company.com"
                        className={`w-full px-3.5 py-2.5 border rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none transition-colors ${
                          fieldErrors.email
                            ? 'bg-rose-50/50 border-rose-500 focus:border-rose-600 focus:bg-white'
                            : 'bg-[#FAF5EC]/70 border-[#E8DEC8] focus:border-[#5A3921] focus:bg-white'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p
                          id="quote-email-error"
                          role="alert"
                          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 2: Goods & Packing Details */}
                <div>
                  <h3 className="text-base font-bold text-[#3E2716] mb-4 pb-2 border-b border-[#E8DEC8]">
                    2. 굿즈 및 포장 세부 사항
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="quote-goodsType"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        굿즈 종류 <span className="text-[#8B4513]">*</span>
                      </label>
                      <input
                        id="quote-goodsType"
                        type="text"
                        name="goodsType"
                        value={formData.goodsType}
                        onChange={handleInputChange}
                        aria-invalid={Boolean(fieldErrors.goodsType)}
                        aria-describedby={
                          fieldErrors.goodsType ? 'quote-goodsType-error' : undefined
                        }
                        placeholder="예: 포토카드, 예약판매 특전, 굿즈 세트 / 미정"
                        className={`w-full px-3.5 py-2.5 border rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none transition-colors ${
                          fieldErrors.goodsType
                            ? 'bg-rose-50/50 border-rose-500 focus:border-rose-600 focus:bg-white'
                            : 'bg-[#FAF5EC]/70 border-[#E8DEC8] focus:border-[#5A3921] focus:bg-white'
                        }`}
                        required
                      />
                      {fieldErrors.goodsType && (
                        <p
                          id="quote-goodsType-error"
                          role="alert"
                          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.goodsType}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-estimatedQuantity"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        예상 작업 수량 <span className="text-[#8B4513]">*</span>
                      </label>
                      <input
                        id="quote-estimatedQuantity"
                        type="text"
                        name="estimatedQuantity"
                        value={formData.estimatedQuantity}
                        onChange={handleInputChange}
                        aria-invalid={Boolean(fieldErrors.estimatedQuantity)}
                        aria-describedby={
                          fieldErrors.estimatedQuantity
                            ? 'quote-estimatedQuantity-error'
                            : undefined
                        }
                        placeholder="예: 소량 개별 포장 100개부터 / 500세트 / 미정"
                        className={`w-full px-3.5 py-2.5 border rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none transition-colors ${
                          fieldErrors.estimatedQuantity
                            ? 'bg-rose-50/50 border-rose-500 focus:border-rose-600 focus:bg-white'
                            : 'bg-[#FAF5EC]/70 border-[#E8DEC8] focus:border-[#5A3921] focus:bg-white'
                        }`}
                        required
                      />
                      {fieldErrors.estimatedQuantity && (
                        <p
                          id="quote-estimatedQuantity-error"
                          role="alert"
                          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.estimatedQuantity}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-goodsSize"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        굿즈 크기 / 규격
                      </label>
                      <input
                        id="quote-goodsSize"
                        type="text"
                        name="goodsSize"
                        value={formData.goodsSize}
                        onChange={handleInputChange}
                        placeholder="예: 55×85mm 표준 / 미정"
                        className="w-full px-3.5 py-2.5 bg-[#FAF5EC]/70 border border-[#E8DEC8] rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none focus:border-[#5A3921] focus:bg-white transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="quote-packagingMethod"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        원하는 포장 방식
                      </label>
                      <input
                        id="quote-packagingMethod"
                        type="text"
                        name="packagingMethod"
                        value={formData.packagingMethod}
                        onChange={handleInputChange}
                        placeholder="예: 개별 포장 / 세트 포장 / 분류 포장 / 미정"
                        className="w-full px-3.5 py-2.5 bg-[#FAF5EC]/70 border border-[#E8DEC8] rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none focus:border-[#5A3921] focus:bg-white transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="quote-materialReady"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        포장재(부자재) 준비 여부
                      </label>
                      <select
                        id="quote-materialReady"
                        name="materialReady"
                        value={formData.materialReady}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-[#FAF5EC]/70 border border-[#E8DEC8] rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none focus:border-[#5A3921] focus:bg-white transition-colors"
                      >
                        <option value="needConsult">상담 시 적합한 자재 추천 요청</option>
                        <option value="ready">고객사에서 직접 포장재를 제공하여 입고</option>
                        <option value="sinnaraSupplied">신나라패키지 표준 포장재(OPP/슬리브) 사용 희망</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="quote-targetSchedule"
                        className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                      >
                        희망 작업 일정 / 납품 기한
                      </label>
                      <input
                        id="quote-targetSchedule"
                        type="text"
                        name="targetSchedule"
                        value={formData.targetSchedule}
                        onChange={handleInputChange}
                        placeholder="예: 2026년 12월 중 납품 희망 / 미정"
                        className="w-full px-3.5 py-2.5 bg-[#FAF5EC]/70 border border-[#E8DEC8] rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none focus:border-[#5A3921] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  {/* File Attachment Slot */}
                  <div className="mt-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1.5">
                      <label
                        htmlFor="quote-file-input"
                        className="block text-xs font-semibold text-[#4A2E1B] cursor-pointer"
                      >
                        참고 이미지 또는 발주 파일 첨부
                      </label>
                      <span className="text-[11px] font-medium text-[#705847]">
                        허용 확장자: JPG, PNG, WebP, PDF, ZIP · 최대 7MB
                      </span>
                    </div>
                    <div
                      className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center transition-colors focus-within:ring-2 focus-within:ring-[#5A3921]/30 ${
                        fileError
                          ? 'border-rose-400 bg-rose-50/60'
                          : 'border-[#D8C6A8] hover:border-[#5A3921] bg-[#FAF5EC]/50'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        id="quote-file-input"
                        type="file"
                        name="file"
                        onChange={handleFileChange}
                        aria-invalid={Boolean(fileError)}
                        aria-describedby={fileError ? 'quote-file-error' : undefined}
                        className="sr-only"
                        accept=".jpg,.jpeg,.png,.webp,.pdf,.zip,image/jpeg,image/png,image/webp,application/pdf,application/zip"
                      />
                      {selectedFileName ? (
                        <div className="flex items-center justify-between gap-3 w-full max-w-md text-xs font-semibold text-[#4A2E1B]">
                          <label
                            htmlFor="quote-file-input"
                            className="flex items-center gap-2 min-w-0 cursor-pointer"
                          >
                            <FileCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                            <span className="truncate">선택된 파일: {selectedFileName}</span>
                          </label>
                          <button
                            type="button"
                            onClick={handleClearFile}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#E8DEC8] text-[11px] text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>해제</span>
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor="quote-file-input"
                          className="w-full flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-center cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FDFBF7] border border-[#D8C6A8] text-xs font-semibold text-[#3E2716]">
                            <UploadCloud className="w-4 h-4 text-[#5A3921]" />
                            <span>파일 선택 (선택)</span>
                          </span>
                          <span className="text-[11px] sm:text-xs text-[#705847]">
                            JPG, PNG, WebP, PDF, ZIP · 최대 7MB (1개)
                          </span>
                        </label>
                      )}
                    </div>
                    {fileError && (
                      <div
                        id="quote-file-error"
                        role="alert"
                        className="mt-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{fileError}</span>
                      </div>
                    )}
                  </div>

                  {/* Additional Requests */}
                  <div className="mt-4">
                    <label
                      htmlFor="quote-additionalRequests"
                      className="block text-xs font-semibold text-[#4A2E1B] mb-1.5"
                    >
                      추가 요청사항
                    </label>
                    {formData.inquiryType === '정기·반복 포장' && (
                      <p className="text-[11px] sm:text-xs text-[#5A3921] bg-[#FAF0CA]/70 border border-[#E2CF91] rounded-lg px-3 py-2 mb-2 leading-relaxed">
                        정기·반복 포장 상담 시 <strong>예상 작업 주기</strong>, <strong>회차별 예상 수량</strong>, <strong>첫 납품 희망일</strong>을 아래 칸에 함께 적어주세요.
                      </p>
                    )}
                    <textarea
                      id="quote-additionalRequests"
                      rows={4}
                      name="additionalRequests"
                      value={formData.additionalRequests}
                      onChange={handleInputChange}
                      placeholder="정기·반복 포장 시(예상 작업 주기, 회차별 예상 수량, 첫 납품 희망일) 또는 퀵서비스 납품(납품 장소, 희망 시간) 및 검수 요청 사항이 있다면 자유롭게 적어주세요. (미정 입력 가능)"
                      className="w-full px-3.5 py-2.5 bg-[#FAF5EC]/70 border border-[#E8DEC8] rounded-lg text-xs sm:text-sm text-[#3E2716] focus:outline-none focus:border-[#5A3921] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* Section 3: Privacy Consent */}
                <div
                  className={`p-4 rounded-xl border transition-colors ${
                    fieldErrors.agreePrivacy
                      ? 'bg-rose-50/50 border-rose-400'
                      : 'bg-[#FAF5EC] border-[#E8DEC8]'
                  }`}
                >
                  <label htmlFor="quote-agree-privacy" className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      id="quote-agree-privacy"
                      type="checkbox"
                      name="agreePrivacy"
                      checked={formData.agreePrivacy}
                      onChange={handleInputChange}
                      aria-invalid={Boolean(fieldErrors.agreePrivacy)}
                      aria-describedby={
                        fieldErrors.agreePrivacy ? 'quote-agree-privacy-error' : undefined
                      }
                      className="mt-0.5 rounded text-[#5A3921] focus:ring-[#5A3921]"
                      required
                    />
                    <div className="text-xs text-[#4A2E1B] leading-relaxed">
                      <span className="font-semibold text-[#3E2716]">개인정보 수집 및 이용 동의 (필수):</span> 견적 상담 및 작업 일정 조율을 위해 기재된 업체명, 담당자명, 연락처, 이메일을 수집하며 상담 목적 종료 시까지 안전하게 보관됩니다.
                    </div>
                  </label>
                  {fieldErrors.agreePrivacy && (
                    <p
                      id="quote-agree-privacy-error"
                      role="alert"
                      className="mt-2 text-xs text-rose-600 flex items-center gap-1"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.agreePrivacy}</span>
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 bg-[#5A3921] hover:bg-[#432918] active:bg-[#351F11] disabled:opacity-60 disabled:cursor-not-allowed text-[#FDFBF7] font-bold rounded-xl shadow-xs hover:shadow transition-all text-sm sm:text-base flex items-center justify-center gap-2 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#5A3921]/40"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>견적 접수 전송 중...</span>
                      </>
                    ) : (
                      <>
                        <span>견적 문의 접수하기</span>
                        <Send className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Frequently Asked Questions (Below Quote Form) */}
          <section
            id="quote-faq"
            aria-labelledby="quote-faq-heading"
            className="scroll-mt-24 pt-6"
          >
            <div className="bg-[#FAF5EC] border border-[#E8DEC8] rounded-2xl p-6 sm:p-10">
              <div className="mb-6 pb-4 border-b border-[#E8DEC8]">
                <span className="text-xs font-mono font-bold tracking-widest text-[#705847] uppercase block mb-1.5">
                  FAQ
                </span>
                <h2
                  id="quote-faq-heading"
                  className="text-xl sm:text-2xl font-bold text-[#3E2716] tracking-tight"
                >
                  자주 묻는 질문
                </h2>
              </div>

              <div className="divide-y divide-[#E8DEC8]">
                {/* FAQ 1 */}
                <div className="py-5 first:pt-1">
                  <h3 className="text-sm sm:text-base font-bold text-[#3E2716] mb-2">
                    Q. 굿즈는 언제 보내면 되나요?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed mb-3">
                    견적 문의와 상담을 통해 굿즈 구성, 포장 방식, 견적 및 작업 가능 일정을 먼저 협의·확정한 뒤에 발송해 주셔야 합니다. 입고 시에는 분실 및 오배송 방지를 위해 받는 사람 란에 [업체명 / 의뢰 건명 / 신나라패키지]를 기재해 인천광역시 부평구 주부토로 236 인천테크노밸리 U1 센터 D동 615호로 보내주시면 됩니다. (단순 보관이나 단순 택배 대행만 단독으로는 진행하지 않습니다.)
                  </p>
                  <a
                    href="/notices/hvfzBUDcGIOGzK485pM5"
                    onClick={(e) => {
                      if (onOpenNotice) {
                        e.preventDefault();
                        onOpenNotice('hvfzBUDcGIOGzK485pM5');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#5A3921] hover:text-[#3E2716] underline underline-offset-4 transition-colors"
                  >
                    <span>굿즈 입고·퀵서비스 납품 안내 보기</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>

                {/* FAQ 2 */}
                <div className="py-5">
                  <h3 className="text-sm sm:text-base font-bold text-[#3E2716] mb-2">
                    Q. OPP 봉투나 박스는 제가 준비해야 하나요?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
                    대지는 고객사에서 직접 제작·준비해 주셔야 합니다. OPP 봉투, 슬리브, 출고용 박스 등 부자재 준비 여부는 포장 방식과 규격에 따라 다르므로 상담 시 안내드리며, 고객사에서 직접 준비해 입고하시거나 신나라패키지 표준 포장재(OPP/슬리브) 사용 및 적합한 자재 추천을 상담하실 수 있습니다.
                  </p>
                </div>

                {/* FAQ 3 */}
                <div className="py-5">
                  <h3 className="text-sm sm:text-base font-bold text-[#3E2716] mb-2">
                    Q. 포장 완료까지 얼마나 걸리나요?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
                    작업 소요 기간은 굿즈 종류, 수량(소량 개별 포장 100개부터 상담 가능), 구성품 수, 포장 방식, 부자재 준비 상태 및 스튜디오 작업 일정에 따라 달라집니다. 견적 양식에 희망 작업 일정이나 납품 기한을 남겨주시면 확인 후 예상 완료 및 출고 일정을 협의해 안내해 드립니다. (작업 완료 후 퀵서비스 납품도 별도 비용·일정 협의로 진행 가능합니다.)
                  </p>
                </div>

                {/* FAQ 4 */}
                <div className="py-5 last:pb-1">
                  <h3 className="text-sm sm:text-base font-bold text-[#3E2716] mb-2">
                    Q. 수량이나 구성품, 포장 방식, 납품 희망일이 바뀌면 어떻게 하나요?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed mb-3">
                    굿즈를 발송하시기 전에 기존 상담 채널(카카오톡 채널, 전화 010-4591-0334, 이메일 ares361@naver.com)로 먼저 알려주시기 바랍니다. 작업 사양 및 납품 일정 변경에 관한 자세한 안내는 아래 공지에서 확인하실 수 있습니다.
                  </p>
                  <a
                    href="/notices/ZahAfFWLE3qeOJdF7B8R"
                    onClick={(e) => {
                      if (onOpenNotice) {
                        e.preventDefault();
                        onOpenNotice('ZahAfFWLE3qeOJdF7B8R');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#5A3921] hover:text-[#3E2716] underline underline-offset-4 transition-colors"
                  >
                    <span>포장 사양 및 납품 일정 변경 안내 공지 보기</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
