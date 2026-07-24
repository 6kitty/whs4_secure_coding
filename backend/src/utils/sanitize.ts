import sanitizeHtml from 'sanitize-html';

// 저장 전 사용자 텍스트에서 모든 태그 제거 (Stored XSS 방어).
// 출력 시 React가 기본 이스케이프하므로 이중 방어 구조.
export const stripTags = (input: string): string =>
  sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} }).trim();
