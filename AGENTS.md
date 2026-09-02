# BillingFixPro

## Invoice Tracker Functional Rebuild - 2026-09-02
- Rebuilt `/tools/invoice-tracker.html` from a mislabeled invoice generator into a browser-local accounts-receivable review tool with open/past-due/paid summaries, five due-date aging buckets, remaining-balance math, owner and next-action evidence, edit/delete/status workflows, CSV export, weekly-review copy, and explicitly synthetic demo records.
- Dedicated behavior is in `assets/js/invoice-tracker.js`; do not replace it with the generic invoice-generator script or the unused historical status-machine snippet.
- Input validation rejects duplicate invoice numbers, due dates before issue dates, invalid amounts, and paid amounts above the invoice amount. User content is rendered with DOM text nodes rather than HTML.
- Desktop and 390px Chrome QA verified the `$5,950` demo open balance, `$4,700` past-due balance, all aging buckets, persistence, CSV, clipboard output, date validation, no injected elements, one H1, and zero horizontal overflow.
- The page now states the local-storage and third-party-resource boundary instead of promising complete privacy or security. It does not send reminders or replace the accounting system.
- Hold the revised URL stable through 2026-09-16 except for verified production defects. A technical pass is not an AdSense approval or content-value determination.

## Maintenance Verification - 2026-08-30
- BPO tool revision `6013dc6` is live: complete text export, input/ceiling/date validation, stale-output invalidation, clipboard fallback and mobile layout fixes.
- Dedicated behavior is in `assets/js/bpo-workflow.js`; do not restore the unused legacy BPO validation block or overwrite with a generic invoice script.
- Run `node C:\Users\Administrator\pm-worker\verify-bpo-workflow.js --live --label=after-live` for real browser QA. All 25 checks passed and production HTML/script hashes matched locally.
- Maintain this URL through 2026-09-13 except verified defects. This is a maintenance correction, not proof of ranking impact or AdSense readiness.
- System-query intent fit, release-ledger capability and broad FAQ claims remain pending editorial review. Evidence: `C:\Users\Administrator\pm-worker\outputs\seo-evidence-2026-08-30\optimization-report.md`.

## 基础信息
- 域名：billingfixpro.com
- 主题：发票、收款、付款跟踪与小企业账单流程
- 主色：`#0891b2`
- GA4：`G-TPVMTCEC3E`
- AdSense：`ca-pub-1638874323475457`
- 部署：GitHub Pages，`master` 分支

## 当前审核面
- 2026-07-24 重建为 25 个可收录页面，其中包含 6 篇独立的流程指南，并保留 6 个已完成深度升级的工具页。
- 其余批量工具、旧博客和旧搜索指南继续保持 `noindex`，并移除 AdSense。
- 6 篇指南的中位字数约 599，均有独立流程、检查清单、决策表、来源和免责声明。
- 首页只保留一个“Billing workflow library”内容入口，避免多个重复目录稀释核心审核面。
- 观察期：2026-07-24 至 2026-08-07。观察期内不做大规模页面发布。

## 首批已发布指南
- `blog/invoice-best-practices.html`
- `blog/estimate-vs-invoice.html`
- `blog/accounts-receivable-aging.html`
- `blog/late-payment-reminders.html`
- `blog/receipt-management-guide.html`
- `blog/partial-payment-invoices.html`

## 发布规则
- 内容发布脚本：`C:\Users\Administrator\pm-worker\billingfixpro-release-guides.js`
- 收录白名单：`C:\Users\Administrator\pm-worker\adsense-preflight-remediate.js`
- 发布前必须通过：
  - `node C:\Users\Administrator\pm-worker\adsense-release-gate.js billingfixpro`
  - `node C:\Users\Administrator\pm-worker\adsense-semantic-audit.js C:\Users\Administrator\billingfixpro`
- 手机页面不得横向溢出；每个可收录页面只能有一个 H1。
- `payment-history` 有专属逻辑，禁止被旧批量脚本覆盖。

## 下一步
- [ ] 观察 Search Console 抓取与索引变化到 2026-08-07
- [ ] 观察 AdSense 状态，不在观察期重复提交
- [ ] 根据真实搜索词选择第二批内容，不批量放行旧模板页
- [ ] 第二批优先考虑支付跟踪、发票编号和周期账单，但必须先完成独立重写

## Rush Billing Search Opportunity - 2026-08-10
- Refocused `tools/rush-invoice.html` on the observed `rush billing` query while preserving the existing canonical URL and public index surface.
- Replaced the arbitrary 25/50/100-only selector with a documented percentage input and explicitly stated that no universal rush-fee percentage exists.
- Added approver and rush-delivery evidence to the generated invoice, repaired complete plain-text copying, removed corrupted button labels, and added worked fee examples plus focused internal links.
- Desktop and 390px browser tests verified a $1,000 base with a 35% fee produces a $350 surcharge and $1,350 total. Approval and delivery values appear in the result; no script errors or horizontal overflow were found.
- Both release gates pass. Commit `0745836` is live, and the page, homepage card, and sitemap return HTTP 200. Hold the URL stable through 2026-08-24 unless a production defect appears.
