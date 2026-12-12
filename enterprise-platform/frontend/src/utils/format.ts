import type { SettlementPlan } from '../types/enterprise';

export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export function generateReceiptNo(caseId: string): string {
  const suffix = caseId.replace(/[^0-9]/g, '').slice(-4) || '0000';
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  return `HZ-RESP-${ymd}-${suffix}`;
}

export function getSettlementPlanLabel(plan: SettlementPlan): string {
  switch (plan) {
    case 'full_refund':
      return '全额退赔';
    case 'partial_refund':
      return '部分退赔';
    case 'reject':
      return '拒绝退赔';
  }
}
