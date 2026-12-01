import { PortfolioItem } from '../types';

interface CuratedCopyRule {
  rawDescription: string;
  title: string;
  packMethod: string;
  description: string;
  workMonth?: string;
  quantityLabel?: string;
}

/**
 * Curated public-facing copy for the 18 existing Firestore portfolio items.
 * Matched against rawDescription so if an admin edits an item in Firestore later,
 * their newly saved copy is used directly (with generic spacing cleanup).
 *
 * Items with ambiguous units (set count vs individual component count) intentionally
 * omit quantityLabel rather than guessing an unverified unit.
 */
const CURATED_PUBLIC_COPY: Record<string, CuratedCopyRule> = {
  '199KmJrdM1q8Dm9NQ7GO': {
    rawDescription:
      '2026년 6월 굿즈 3종을 한 세트로 구성해 고투명 OPP 봉투로 포장했습니다. 총 작업 수량은 18,600개를 포장 했습니다.',
    title: '굿즈 3종 세트 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '굿즈 3종을 한 세트로 구성해 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 6월',
  },
  XORFRofh0XdEyVGpiYNS: {
    rawDescription:
      '2025년 10월, 포토카드 5종 A·B 포장 작업을 진행했습니다. 작업 수량은 A와 B 각각 5,100개 를 포장 했습니다.',
    title: '포토카드 5종 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '포토카드 5종(A·B)을 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2025년 10월',
  },
  h1s6wgK9wfG4JxQXW98E: {
    rawDescription:
      '2026년 7월, 카드 스티커 포장 작업을 진행했습니다. 총 작업 수량은 14,400개 를 포장 했습니다.',
    title: '카드 스티커 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '카드 스티커를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 7월',
    quantityLabel: '14,400개',
  },
  mA71PMtKwYaWAabGpFmM: {
    rawDescription:
      '2026년 11월, 손거울 포장 작업을 진행했습니다. 총 작업 수량은 7,900개 를 포장 했습니다.',
    title: '손거울 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '손거울을 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 11월',
    quantityLabel: '7,900개',
  },
  U64gAid00VA15skpimjC: {
    rawDescription: '2026년 2월, 우승 트로피 2,000개를 포장했습니다.',
    title: '우승 트로피 포장',
    packMethod: '인형 박스 및 고투명 OPP 봉투 포장',
    description: '우승 트로피를 박스와 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 2월',
    quantityLabel: '2,000개',
  },
  SzdBwAyT5h0sX1t8VG6h: {
    rawDescription:
      '2026년 8월, 굿즈 4종을 포장했습니다. 품목별 작업 수량은 목걸이 2,770개, 팔찌 4,960개, 키링 1,900개, 헤어클립 1,200개 를 포장 했습니다.',
    title: '액세서리 및 키링 포장',
    packMethod: '박스 및 고투명 OPP 봉투 포장',
    description: '목걸이, 팔찌, 키링, 헤어클립 4종을 박스와 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 8월',
    quantityLabel: '목걸이 2,770개 · 팔찌 4,960개 · 키링 1,900개 · 헤어클립 1,200개',
  },
  qpmU0qrmU6z3PufrWEbe: {
    rawDescription:
      '2026년 9월, 포토카드와 부채 포장 작업을 진행했습니다. 작업 수량은 총 2,200개 를 포장 했습니다.',
    title: '포토카드·부채 포장',
    packMethod: '부채 박스 및 고투명 OPP 봉투 포장',
    description: '포토카드와 부채를 부채 박스와 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 9월',
  },
  x0hndYUOZGDR2EMBjtT3: {
    rawDescription: '2026년 10월, 포토카드 3,000장을 포장했습니다.',
    title: '포토카드 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '포토카드를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 10월',
    quantityLabel: '3,000장',
  },
  '60n1NLK6Thq9NIVEpq52': {
    rawDescription:
      '2026년 11월, 굿즈 보냉가방 1,800개를 포장했습니다. 보냉 가방 안에 커피 쿠키 두 상품 포장 했습니다.',
    title: '보냉가방 포장',
    packMethod: '',
    description: '보냉가방 안에 커피와 쿠키 두 상품을 함께 담아 포장했습니다.',
    workMonth: '2026년 11월',
    quantityLabel: '1,800개',
  },
  xjbN2vwXdoM3i0aXqsrg: {
    rawDescription: '2026년 6월, 굿즈 배지 4,500개를 포장했습니다.',
    title: '배지 포장 (2026년 6월)',
    packMethod: '고투명 OPP 봉투 포장',
    description: '배지를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 6월',
    quantityLabel: '4,500개',
  },
  MgBgJUJTMcn9G9B5iplK: {
    rawDescription: '2025년 11월, 굿즈 보조배터리 1,000개를 포장했습니다.',
    title: '보조배터리 포장',
    packMethod: '보조배터리 박스 포장',
    description: '보조배터리를 전용 박스로 포장했습니다.',
    workMonth: '2025년 11월',
    quantityLabel: '1,000개',
  },
  EJRQW2kl4ZMf2hQ0qqVf: {
    rawDescription: '2025년 12월, 굿즈 볼캡 550개, 더플백 910개, 후드집업 270개를 포장했습니다.',
    title: '볼캡·더플백·후드집업 포장',
    packMethod: '',
    description: '볼캡, 더플백, 후드집업을 포장했습니다.',
    workMonth: '2025년 12월',
    quantityLabel: '볼캡 550개 · 더플백 910개 · 후드집업 270개',
  },
  J9weEeBAJAJyKPeSciNG: {
    rawDescription: '2025년 10월, 굿즈 배지 2,120개를 포장했습니다.',
    title: '배지 포장 (2025년 10월)',
    packMethod: '고투명 OPP 봉투 포장',
    description: '배지를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2025년 10월',
    quantityLabel: '2,120개',
  },
  VTSbaoUBIYumyKY8kLuV: {
    rawDescription:
      '2026년 1월, 굿즈 스티커와 노트의 포장 작업을 진행했습니다. 기록된 작업 수량은 스티커 1,000, 노트 300개입니다.',
    title: '스티커·노트 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '스티커(5종 2세트 구성)와 노트를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 1월',
  },
  '6bG1avDX7KI9Eq3EIuCF': {
    rawDescription: '2026년 3월, 굿즈 팔찌 830개와 목걸이 1,530개를 포장했습니다.',
    title: '팔찌·목걸이 포장',
    packMethod: '박스 및 고투명 OPP 봉투 포장',
    description: '팔찌와 목걸이를 박스와 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 3월',
    quantityLabel: '팔찌 830개 · 목걸이 1,530개',
  },
  Bt8dYemqkdHdUPgcs9OU: {
    rawDescription:
      '2026년 9월, 엽서와 기타 굿즈의 포장 작업을 진행했습니다. 총 작업 수량은 9,900개 포장했습니다.',
    title: '엽서 외 굿즈 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '엽서와 기타 굿즈를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 9월',
  },
  '7Fx9ceV0CEPPg0GKAO7N': {
    rawDescription: '2026년 9월, 공연 굿즈 부채 1,000개를 포장했습니다.',
    title: '부채 포장',
    packMethod: '박스 포장',
    description: '부채를 박스로 포장했습니다.',
    workMonth: '2026년 9월',
    quantityLabel: '1,000개',
  },
  QZvPZezzmu9Mdwd2u59Z: {
    rawDescription:
      '2026년 7월, 공연 굿즈인 틴케이스와 디오라마를 각각 500개씩 포장했습니다.',
    title: '틴케이스·디오라마 포장',
    packMethod: '고투명 OPP 봉투 포장',
    description: '틴케이스와 디오라마를 고투명 OPP 봉투로 포장했습니다.',
    workMonth: '2026년 7월',
    quantityLabel: '틴케이스 500개 · 디오라마 500개',
  },
};

const cleanGenericSpacing = (text: string): string =>
  text
    .replace(/\s+/g, ' ')
    .replace(/([0-9]+)\s*(개|장|매|세트)\s+(를|을|이|가)/g, '$1$2$3')
    .replace(/포장\s+했습니다/g, '포장했습니다')
    .trim();

export const formatPublicPortfolioItem = (item: PortfolioItem): PortfolioItem => {
  const curated = CURATED_PUBLIC_COPY[item.id];
  if (curated && cleanGenericSpacing(item.description) === cleanGenericSpacing(curated.rawDescription)) {
    return {
      ...item,
      title: curated.title,
      packMethod: curated.packMethod,
      description: curated.description,
      workMonth: item.workMonth || curated.workMonth,
      quantityLabel: item.quantityLabel || curated.quantityLabel,
      // Explicitly strip customer photo URL from public portfolio items
      imageUrl: undefined,
    };
  }

  return {
    ...item,
    title: cleanGenericSpacing(item.title),
    packMethod: cleanGenericSpacing(item.packMethod),
    description: cleanGenericSpacing(item.description),
    imageUrl: undefined,
  };
};
