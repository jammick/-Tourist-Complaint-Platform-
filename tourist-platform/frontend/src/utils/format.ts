import type { HaizhouDistrict } from '../types/complaint';

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}****${digits.slice(7)}`;
  }
  if (digits.length >= 7) {
    return `${digits.slice(0, 3)}****${digits.slice(-2)}`;
  }
  return phone || '未填写';
}

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '待核定';
  }
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function formatDateOnly(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateCaseId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(10 + Math.random() * 89));
  return `HZ-${y}-${m}${d}${suffix}`;
}

export function getDepartmentByDistrict(district: HaizhouDistrict): {
  departmentName: string;
  departmentReason: string;
  departmentPhone: string;
} {
  switch (district) {
    case '海州区':
      return {
        departmentName: '海州区文化和旅游局旅游投诉受理中心',
        departmentReason:
          '事发地点与涉及商家位于海州区，由海州区文化和旅游局负责受理与调解，无需您重复跑腿。',
        departmentPhone: '0518-88012301',
      };
    case '云山区':
      return {
        departmentName: '云山区文化体育和旅游局投诉处理科',
        departmentReason:
          '涉及云山区景区及周边服务，按“就近属地处理”原则由云山区文旅部门统一跟进。',
        departmentPhone: '0518-88022301',
      };
    case '滨湖区':
      return {
        departmentName: '滨湖区文化和旅游局旅游质监所',
        departmentReason:
          '事发地在滨湖区旅游度假片区，由滨湖区旅游质监所负责核查并组织双方协商。',
        departmentPhone: '0518-88032301',
      };
  }
}
