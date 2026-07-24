// 64비트 BIGINT 금액 컬럼을 JSON 응답에서 number로 직렬화한다.
// (JSON.stringify는 BigInt를 기본적으로 직렬화하지 못해 예외가 발생하므로 전역 toJSON을 지정)
// 실사용 금액은 Number.MAX_SAFE_INTEGER(2^53) 미만이라 정밀도 손실이 없다.
// 저장은 64비트라 32비트 오버플로가 사라지고, 전송은 number라 프론트엔드 변경이 불필요하다.
(BigInt.prototype as unknown as { toJSON: () => number }).toJSON = function (this: bigint): number {
  return Number(this);
};

export {};
