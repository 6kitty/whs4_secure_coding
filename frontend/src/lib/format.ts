export const formatPrice = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const statusLabel: Record<string, string> = {
  ON_SALE: '판매중', RESERVED: '예약중', SOLD: '판매완료', BLOCKED: '차단됨',
};
export function apiError(e: unknown): string {
  const err = e as { response?: { data?: { message?: string; details?: { message: string }[] } } };
  const d = err.response?.data;
  if (d?.details?.length) return d.details.map((x) => x.message).join(', ');
  return d?.message ?? '요청 처리 중 오류가 발생했습니다.';
}
