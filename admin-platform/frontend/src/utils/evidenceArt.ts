import type { EvidenceKind } from '../types/case';
import { tokens } from '../styles/tokens';

/**
 * Generates clean, offline SVG data-URI previews for mock evidence attachments.
 * Zero external CDN dependencies.
 */
export function getEvidencePreviewUrl(kind: EvidenceKind, title: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 18);

  const templates: Record<EvidenceKind, string> = {
    hotel_room: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="${tokens.subtle}"/>
        <rect x="24" y="24" width="352" height="200" rx="8" fill="${tokens.surface}" stroke="${tokens.lineStrong}"/>
        <rect x="44" y="46" width="144" height="110" rx="4" fill="${tokens.brand50}" stroke="${tokens.brand200}"/>
        <text x="116" y="98" text-anchor="middle" fill="${tokens.brand600}" font-size="13" font-family="Microsoft YaHei, sans-serif">预订页：海景落地窗</text>
        <text x="116" y="118" text-anchor="middle" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">38㎡ · 180° 海景</text>
        <rect x="212" y="46" width="144" height="110" rx="4" fill="${tokens.dangerBg}" stroke="${tokens.dangerLine}"/>
        <text x="284" y="98" text-anchor="middle" fill="${tokens.danger}" font-size="13" font-family="Microsoft YaHei, sans-serif">实拍：无窗内景房</text>
        <text x="284" y="118" text-anchor="middle" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">朝向天井 · 采光受阻</text>
        <line x1="188" y1="101" x2="212" y2="101" stroke="${tokens.ink2}" stroke-dasharray="3 3"/>
        <text x="44" y="196" fill="${tokens.ink}" font-size="12" font-family="Microsoft YaHei, sans-serif">现场对比凭证 · 水印时间 2026-12-05 15:42</text>
        <text x="24" y="264" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">${safeTitle}（演示模拟图）</text>
      </svg>`,
    ota_order: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="${tokens.canvas}"/>
        <rect x="32" y="20" width="336" height="224" rx="10" fill="${tokens.surface}" stroke="${tokens.lineStrong}"/>
        <rect x="32" y="20" width="336" height="40" rx="10" fill="${tokens.brand50}"/>
        <text x="52" y="45" fill="${tokens.brand900}" font-size="13" font-weight="600" font-family="Microsoft YaHei, sans-serif">OTA 订单详情截图 · 演示模拟</text>
        <text x="52" y="88" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">订单编号：OTA-20261204-88921</text>
        <text x="52" y="114" fill="${tokens.ink}" font-size="13" font-family="Microsoft YaHei, sans-serif">实付金额：¥ 1,680.00（已支付）</text>
        <line x1="52" y1="134" x2="348" y2="134" stroke="${tokens.line}"/>
        <text x="52" y="160" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">平台规则提示：距离入住不足 24 小时</text>
        <rect x="52" y="178" width="160" height="32" rx="6" fill="${tokens.warningBg}" stroke="${tokens.warningLine}"/>
        <text x="64" y="199" fill="${tokens.warning}" font-size="12" font-family="Microsoft YaHei, sans-serif">平台拟扣除 80% 违约金</text>
        <text x="32" y="274" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">${safeTitle}</text>
      </svg>`,
    receipt: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="${tokens.subtle}"/>
        <rect x="68" y="18" width="264" height="236" rx="6" fill="${tokens.surface}" stroke="${tokens.lineStrong}"/>
        <text x="200" y="48" text-anchor="middle" fill="${tokens.ink}" font-size="14" font-weight="600" font-family="Microsoft YaHei, sans-serif">消费结算小票（模拟）</text>
        <line x1="88" y1="62" x2="312" y2="62" stroke="${tokens.lineStrong}" stroke-dasharray="4 3"/>
        <text x="88" y="90" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">商户：云山翠玉轩工艺品店</text>
        <text x="88" y="114" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">时间：2026-12-06 11:20:09</text>
        <text x="88" y="142" fill="${tokens.ink}" font-size="12" font-family="Microsoft YaHei, sans-serif">商品：天然翡翠手镯 × 1</text>
        <text x="88" y="168" fill="${tokens.danger}" font-size="15" font-weight="600" font-family="Microsoft YaHei, sans-serif">合计实收：¥ 4,800.00</text>
        <line x1="88" y1="186" x2="312" y2="186" stroke="${tokens.lineStrong}" stroke-dasharray="4 3"/>
        <text x="88" y="212" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">支付方式：扫码支付 · 凭证号 #9041</text>
        <text x="200" y="278" text-anchor="middle" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">${safeTitle}</text>
      </svg>`,
    chat: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="${tokens.canvas}"/>
        <rect x="40" y="22" width="320" height="222" rx="10" fill="${tokens.surface}" stroke="${tokens.lineStrong}"/>
        <rect x="58" y="44" width="210" height="44" rx="8" fill="${tokens.subtle}"/>
        <text x="70" y="64" fill="${tokens.ink}" font-size="12" font-family="Microsoft YaHei, sans-serif">商家/导游：不买满额度车不发，</text>
        <text x="70" y="80" fill="${tokens.ink}" font-size="12" font-family="Microsoft YaHei, sans-serif">行程合同里写着要配合进店。</text>
        <rect x="140" y="106" width="202" height="44" rx="8" fill="${tokens.brand50}"/>
        <text x="152" y="126" fill="${tokens.brand900}" font-size="12" font-family="Microsoft YaHei, sans-serif">游客：报名时承诺纯玩无强制，</text>
        <text x="152" y="142" fill="${tokens.brand900}" font-size="12" font-family="Microsoft YaHei, sans-serif">我已保留沟通记录并向文旅投诉。</text>
        <rect x="58" y="168" width="220" height="44" rx="8" fill="${tokens.subtle}"/>
        <text x="70" y="188" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">沟通时间：2026-12-06 10:48</text>
        <text x="70" y="204" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">（聊天记录取证截图 · 演示模拟）</text>
        <text x="40" y="274" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">${safeTitle}</text>
      </svg>`,
    contract: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="${tokens.subtle}"/>
        <rect x="56" y="18" width="288" height="236" rx="6" fill="${tokens.surface}" stroke="${tokens.lineStrong}"/>
        <text x="200" y="50" text-anchor="middle" fill="${tokens.ink}" font-size="14" font-weight="600" font-family="Microsoft YaHei, sans-serif">电子旅游服务合同（节选）</text>
        <line x1="76" y1="64" x2="324" y2="64" stroke="${tokens.line}"/>
        <rect x="76" y="80" width="248" height="10" rx="3" fill="${tokens.line}"/>
        <rect x="76" y="100" width="210" height="10" rx="3" fill="${tokens.line}"/>
        <rect x="76" y="124" width="248" height="40" rx="6" fill="${tokens.brand50}" stroke="${tokens.brand200}"/>
        <text x="88" y="148" fill="${tokens.brand600}" font-size="12" font-family="Microsoft YaHei, sans-serif">第六条：行程明确标注“全程无强制购物”</text>
        <rect x="76" y="180" width="180" height="10" rx="3" fill="${tokens.line}"/>
        <text x="76" y="220" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">签署方：游客与海州星辰国际旅行社</text>
        <text x="200" y="278" text-anchor="middle" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">${safeTitle}</text>
      </svg>`,
    ticket: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="${tokens.canvas}"/>
        <rect x="44" y="34" width="312" height="190" rx="10" fill="${tokens.surface}" stroke="${tokens.lineStrong}"/>
        <rect x="44" y="34" width="312" height="44" rx="10" fill="${tokens.successBg}"/>
        <text x="64" y="61" fill="${tokens.success}" font-size="13" font-weight="600" font-family="Microsoft YaHei, sans-serif">景区/游船电子票务凭证（模拟）</text>
        <text x="64" y="108" fill="${tokens.ink}" font-size="13" font-family="Microsoft YaHei, sans-serif">核销状态：未核销 / 停航异常</text>
        <text x="64" y="136" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">购票渠道：官方小程序 · 2 张联票</text>
        <text x="64" y="164" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">票面金额：¥ 360.00</text>
        <text x="64" y="198" fill="${tokens.brand600}" font-size="12" font-family="Microsoft YaHei, sans-serif">电子票号：HZ-TK-202612-3049</text>
        <text x="44" y="264" fill="${tokens.ink2}" font-size="12" font-family="Microsoft YaHei, sans-serif">${safeTitle}</text>
      </svg>`,
  };

  const svg = templates[kind].trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
