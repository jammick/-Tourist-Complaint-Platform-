涉旅消费争议协商和解协议书
协议编号：${docNo}
生成日期：${createdAt}
工单编号：${caseNo}

一、协商双方
消费者（甲方）：${complainantName}
涉事经营企业（乙方）：${respondentName}

二、争议事实摘要
${disputeSummary}

三、协商达成条款
<#list terms as term>
${term?index + 1}. ${term}
</#list>

四、约定退赔/补偿金额
人民币 ${refundAmountFormatted} 元

五、签署确认状态
当前状态：${signedStatus}
<#if touristSignedAt??>
消费者签字确认时间：${touristSignedAt}
</#if>

[演示样例 · 双方自主协商协议]
