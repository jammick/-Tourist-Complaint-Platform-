import type { ComplaintCategory, HaizhouDistrict } from '../types/complaint';
import { formatDateOnly } from './format';

export interface ExtractionResult {
  title: string;
  category: ComplaintCategory;
  district: HaizhouDistrict;
  respondentName: string;
  incidentDate: string;
  claimAmount: string;
  demands: string;
  extractedFields: string[];
}

export function extractFromNarrative(narrative: string): ExtractionResult {
  const text = narrative.trim();
  const extractedFields: string[] = [];

  // 1. District detection
  let district: HaizhouDistrict = '海州区';
  if (text.includes('云山')) {
    district = '云山区';
    extractedFields.push('district');
  } else if (text.includes('滨湖')) {
    district = '滨湖区';
    extractedFields.push('district');
  } else if (text.includes('海州')) {
    district = '海州区';
    extractedFields.push('district');
  }

  // 2. Category detection
  let category: ComplaintCategory = '酒店住宿';
  if (
    text.includes('OTA') ||
    text.includes('联票') ||
    text.includes('门票') ||
    text.includes('未核销') ||
    text.includes('退票') ||
    text.includes('平台')
  ) {
    category = '景区门票与OTA';
    extractedFields.push('category');
  } else if (
    text.includes('导游') ||
    text.includes('低价团') ||
    text.includes('旅行社') ||
    text.includes('强制购物') ||
    text.includes('跟团')
  ) {
    category = '旅行社与导游';
    extractedFields.push('category');
  } else if (
    text.includes('游船') ||
    text.includes('观光车') ||
    text.includes('索道') ||
    text.includes('大巴') ||
    text.includes('交通')
  ) {
    category = '旅游交通';
    extractedFields.push('category');
  } else if (
    text.includes('海鲜') ||
    text.includes('排档') ||
    text.includes('餐厅') ||
    text.includes('特产') ||
    text.includes('玉器')
  ) {
    category = '餐饮购物';
    extractedFields.push('category');
  } else if (
    text.includes('酒店') ||
    text.includes('海景房') ||
    text.includes('民宿') ||
    text.includes('客房') ||
    text.includes('入住')
  ) {
    category = '酒店住宿';
    extractedFields.push('category');
  }

  // 3. Amount detection
  const amountMatches = text.match(/(\d+(?:\.\d{1,2})?)\s*(?:元|块|RMB)/g);
  let claimAmount = '';
  if (amountMatches && amountMatches.length > 0) {
    const nums = amountMatches
      .map((item) => parseFloat(item.replace(/[^\d.]/g, '')))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (nums.length > 0) {
      claimAmount = String(Math.max(...nums));
      extractedFields.push('claimAmount');
    }
  }

  // 4. Respondent name detection
  let respondentName = '';
  const merchantPatterns = [
    /海州[\u4e00-\u9fa5]{2,14}(?:酒店|度假村|旅行社|国际旅行社|景区|平台|客栈|民宿|商城|排档)/,
    /云山[\u4e00-\u9fa5]{2,14}(?:酒店|度假村|旅行社|景区|索道|平台|客栈|民宿)/,
    /滨湖[\u4e00-\u9fa5]{2,14}(?:酒店|度假村|旅行社|景区|游船|平台|客栈|民宿)/,
    /[\u4e00-\u9fa5]{2,10}(?:大酒店|度假酒店|精品酒店|国际旅行社|旅行社|旅游平台|风景名胜区|游船公司)/,
  ];
  for (const pattern of merchantPatterns) {
    const match = text.match(pattern);
    if (match) {
      respondentName = match[0];
      extractedFields.push('respondentName');
      break;
    }
  }
  if (!respondentName) {
    if (category === '酒店住宿') {
      respondentName = '海州湾蔚蓝海岸度假酒店';
    } else if (category === '景区门票与OTA') {
      respondentName = '悠游行旅游平台';
    } else if (category === '旅行社与导游') {
      respondentName = '海州悦途国际旅行社';
    } else {
      respondentName = `${district}涉事商户`;
    }
  }

  // 5. Title synthesis
  let title = '';
  if (text.includes('海景房') || text.includes('货不对板')) {
    title = '酒店“海景房”与宣传严重不符且拒绝退差价';
  } else if (text.includes('联票') || text.includes('未核销')) {
    title = 'OTA 景区联票未核销遭平台拒绝退款';
  } else if (text.includes('强制购物') || text.includes('低价团')) {
    title = '低价跟团游导游诱导并强制进店购物';
  } else if (text.length > 0) {
    const firstSentence = text.split(/[。！？\n]/)[0]?.trim() ?? '';
    title =
      firstSentence.length > 26
        ? `${firstSentence.slice(0, 26)}…`
        : firstSentence || `${category}服务质量纠纷`;
  } else {
    title = `${category}消费纠纷`;
  }
  extractedFields.push('title');

  // 6. Demands synthesis
  let demands = '希望退还相关费用并督促商家规范经营。';
  if (text.includes('退差价') || text.includes('海景房')) {
    demands = claimAmount
      ? `要求退还房费差价及相关费用 ${claimAmount} 元，并就虚假房型宣传致歉。`
      : '要求退还房费差价并就房型宣传与实际不符作出说明。';
    extractedFields.push('demands');
  } else if (text.includes('未核销') || text.includes('拒退')) {
    demands = claimAmount
      ? `要求全额退还未使用联票款项 ${claimAmount} 元，取消不合理扣费条款。`
      : '要求全额退还未使用门票款项，取消霸王拒退条款。';
    extractedFields.push('demands');
  } else if (text.includes('强制购物') || text.includes('玉器') || text.includes('玉镯')) {
    demands = claimAmount
      ? `要求退货并全额退还消费金额 ${claimAmount} 元，给出合理致歉与改进承诺。`
      : '要求安排商品退货退款，并对行程服务沟通作出书面说明。';
    extractedFields.push('demands');
  }

  return {
    title,
    category,
    district,
    respondentName,
    incidentDate: formatDateOnly(),
    claimAmount: claimAmount || (category === '酒店住宿' ? '680' : ''),
    demands,
    extractedFields,
  };
}
