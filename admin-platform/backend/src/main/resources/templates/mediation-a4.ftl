海州市旅游投诉调解协议书
文号：${docNo}
生成日期：${createdAt}
案件编号：${caseNo}

一、双方当事人
投诉人：${complainantName}
被投诉人：${respondentName}

二、争议事项摘要
${disputeSummary}

三、调解协议条款
<#list terms as term>
${term?index + 1}. ${term}
</#list>

四、约定退赔金额
人民币 ${refundAmountFormatted} 元

五、签章状态
当前状态：${signedStatus}
<#if touristSignedAt??>
游客确认时间：${touristSignedAt}
</#if>

[演示样例 · 不构成法律意见]
