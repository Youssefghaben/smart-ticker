/* STS 1.9 (update 2026-11-19, owner's list item 6) — Arabic for the remaining English text
 * Headers, buttons and the explanation notes of the new windows; panels translate their whole content in Arabic mode
 * (STS.i18n.tree, 00-sts-core.js), so every exact English string below appears in Arabic. Symbol codes, keyboard
 * shortcuts, PRO Script code and indicator abbreviations (RSI, MACD …) stay as they are, as in the Arabic PRO 12.
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  STS.i18n.add({
    'Short name': 'الاسم المختصر', 'Short Name': 'الاسم المختصر', '⤢ Panes': '⤢ المؤشرات', '⤢ Chart': '⤢ الرسم', 'No data yet': 'لا توجد بيانات بعد', 'No alerts yet.': 'لا توجد تنبيهات بعد.',
    'No indicators on the chart yet.': 'لا توجد مؤشرات على الرسم بعد.', 'Open Pro Chart once to run the scanner.': 'افتح الرسم البياني مرة واحدة لتشغيل الماسح.', 'Open Pro Chart once.': 'افتح الرسم البياني مرة واحدة.',
    'Cash in = value traded at the offer (buyers lifting), cash out = value traded at the bid. Right-click a stock for its windows.': 'السيولة الداخلة = القيمة المنفذة على سعر العرض (المشترون يرفعون السعر)، والسيولة الخارجة = القيمة المنفذة على سعر الطلب. انقر بزر الفأرة الأيمن على السهم لنوافذه.',
    'Change the columns of a feed with Edit: the table changes with it. Save the feed set as a template to use it again.': 'غيّر أعمدة المصدر بزر تعديل فيتغير الجدول معه. احفظ مجموعة المصادر كقالب لاستخدامها مرة أخرى.',
    'Click a stock to show it in every linked window, double-click for its Detail quote, right-click for more.': 'انقر السهم لعرضه في كل النوافذ المرتبطة، وانقر مرتين لعرض السعر التفصيلي، وانقر بالزر الأيمن للمزيد.',
    'Click a stock to show it in every linked window, double-click for its Detail quote, right-click for more. "Most trades" appears once live trades arrive.': 'انقر السهم لعرضه في كل النوافذ المرتبطة، وانقر مرتين لعرض السعر التفصيلي، وانقر بالزر الأيمن للمزيد. تظهر قائمة "الأكثر صفقات" عند وصول الصفقات المباشرة.',
    'DFN has not sent the index values yet (sign in to the DFN Client API). Breadth and turnover are from the stocks on the board.': 'لم ترسل DFN قيم المؤشرات بعد (سجّل الدخول إلى واجهة DFN). اتساع السوق والقيمة محسوبة من الأسهم المعروضة.',
    'Every feed becomes an Excel table (STS_Watch, STS_Portfolio …) on its own sheet, updated every second. Use =XLOOKUP("1120", STS_Watch[Symbol], STS_Watch[Last]), PivotTables, Power Query (From Table) or Power BI on them.': 'يصبح كل مصدر جدول إكسل (STS_Watch و STS_Portfolio …) في ورقة خاصة به ويُحدَّث كل ثانية. استخدم ‎=XLOOKUP("1120", STS_Watch[Symbol], STS_Watch[Last])‎ أو الجداول المحورية أو Power Query (من جدول) أو Power BI.',
    'Excel opens (or uses the workbook you have open) and fills the "STS Live" sheet every second. Keep the small live-link window open.': 'يفتح إكسل (أو يستخدم المصنف المفتوح) ويملأ ورقة "STS Live" كل ثانية. أبقِ نافذة الرابط المباشر الصغيرة مفتوحة.',
    'No live trades yet. Connect the DFN Client API to see the liquidity flow.': 'لا توجد صفقات مباشرة بعد. اتصل بواجهة DFN لعرض تدفق السيولة.',
    'Pick a file here (Documents\\STS_Live.csv). The app writes the live prices into it every second while it is open.': 'اختر ملفاً هنا (Documents\\STS_Live.csv). يكتب التطبيق الأسعار المباشرة فيه كل ثانية ما دام مفتوحاً.',
    'Pick a folder here, for example Documents\\STS Live (make it in the picker). The app writes one file per feed into it while it is open.': 'اختر مجلداً هنا، مثل Documents\\STS Live (أنشئه من نافذة الاختيار). يكتب التطبيق ملفاً لكل مصدر فيه ما دام مفتوحاً.',
    'Point your formulas, pivots and charts at the "STS Live" sheet, for example =VLOOKUP("1120",\'STS Live\'!A:S,3,FALSE) for the last price of 1120. They update live.': 'اجعل معادلاتك وجداولك المحورية ورسومك تعتمد على ورقة "STS Live"، مثل ‎=VLOOKUP("1120",\'STS Live\'!A:S,3,FALSE)‎ لآخر سعر للرمز 1120. تتحدث مباشرة.',
    'Relative volume = today\'s volume ÷ the stock\'s average daily volume of the last 20 sessions (loads from DFN history, a few stocks a second). Pace = volume per minute in the last 15 minutes ÷ its average per minute this session (from the live trades). Highlighted: relative volume ≥ 1.5× or pace ≥ 2×.': 'الكمية النسبية = كمية اليوم ÷ متوسط الكمية اليومية للسهم في آخر 20 جلسة (يُحمَّل من تاريخ DFN، بضعة أسهم في الثانية). الوتيرة = الكمية في الدقيقة خلال آخر 15 دقيقة ÷ متوسطها في الدقيقة هذه الجلسة (من الصفقات المباشرة). المميَّز: كمية نسبية ≥ 1.5× أو وتيرة ≥ 2×.',
    'Saudi Exchange buttons open the official company pages (profile, board, shareholders, financials, corporate actions, announcements). The DFN live feed used by this app does not carry these details. AI answers come from the AI model, not from DFN: check them on Saudi Exchange.': 'تفتح أزرار تداول السعودية صفحات الشركة الرسمية (الملف، مجلس الإدارة، المساهمون، القوائم المالية، الإجراءات، الإعلانات). بث DFN المستخدم هنا لا يتضمن هذه التفاصيل. إجابات الذكاء الاصطناعي من النموذج وليست من DFN: تحقق منها في موقع تداول السعودية.',
    'Start the Excel live link: Start menu › DirectFN › Excel live link (installed with Smart Ticker), or save it with the button below and right-click it › Run with PowerShell.': 'شغّل رابط إكسل المباشر: قائمة ابدأ › DirectFN › Excel live link (مثبت مع Smart Ticker)، أو احفظه بالزر أدناه ثم انقر بالزر الأيمن › Run with PowerShell.',
    'Start the Excel live link: Start menu › DirectFN › Excel live link (or save it below, right-click › Run with PowerShell). It asks Excel for the same folder the first time.': 'شغّل رابط إكسل المباشر: قائمة ابدأ › DirectFN › Excel live link (أو احفظه أدناه ثم انقر بالزر الأيمن › Run with PowerShell). يطلب المجلد نفسه في المرة الأولى.',
    'The DFN live feed used by this app sends prices and trades, not news text. The buttons open the official Saudi Exchange pages; the events list is worked out from the live board and trades. AI answers come from the AI model: check them on Saudi Exchange.': 'بث DFN المستخدم هنا يرسل الأسعار والصفقات وليس نصوص الأخبار. تفتح الأزرار صفحات تداول السعودية الرسمية؛ وقائمة الأحداث محسوبة من الشاشة والصفقات المباشرة. إجابات الذكاء الاصطناعي من النموذج: تحقق منها في موقع تداول السعودية.',
    'Use the column keys shown next to each column (last, vol, tov, bid, ask, high, low, prev, net, cin …) with + − * / and brackets. Example: (high - low) / prev * 100': 'استخدم مفاتيح الأعمدة الظاهرة بجانب كل عمود (last و vol و tov و bid و ask و high و low و prev و net و cin …) مع + − * / والأقواس. مثال: ‎(high - low) / prev * 100‎',
    'Without the live link, Excel can still read the file: Data › From Text/CSV, then Query Properties › Refresh every 1 minute. The Excel live link needs no add-in and nothing to install in Excel.': 'بدون الرابط المباشر يمكن لإكسل قراءة الملف: بيانات › من نص/CSV، ثم خصائص الاستعلام › التحديث كل دقيقة. لا يحتاج الرابط المباشر إلى أي إضافة في إكسل.',
    'Issuer news, disclosures and exchange notices, official source.': 'أخبار المُصدرين والإفصاحات وإشعارات السوق، من المصدر الرسمي.', 'Disclosures, results, dividends and board decisions of this company.': 'إفصاحات الشركة ونتائجها وتوزيعاتها وقرارات مجلس إدارتها.',
    'Bars from DFN history (the same data as Pro Chart). Intraday intervals cover the days DFN keeps.': 'شموع من تاريخ DFN (نفس بيانات الرسم البياني). الفواصل اللحظية تغطي الأيام التي تحفظها DFN.',
    'Every trade of the symbol received this session (kept by the app through restarts on the same day).': 'كل صفقة للرمز وصلت في هذه الجلسة (يحفظها التطبيق عند إعادة التشغيل في اليوم نفسه).',
    'Real history': 'تاريخ حقيقي', 'Sample history': 'تاريخ تجريبي', 'Market Watch (as shown)': 'مراقبة السوق (كما تظهر)', 'Feed name': 'اسم المصدر', 'Excel table': 'جدول إكسل',
    'Relative volume': 'الكمية النسبية', 'Pace': 'الوتيرة', 'Avg volume 20D': 'متوسط الكمية 20 يوماً', 'Last 5 min': 'آخر 5 دقائق', 'Last 15 min': 'آخر 15 دقيقة', 'Most trades': 'الأكثر صفقات',
    'Cumulative buy': 'الشراء التراكمي', 'Cumulative sell': 'البيع التراكمي', 'Window settings': 'إعدادات النافذة', 'Detail quote': 'عرض السعر التفصيلي', 'Time and Sales': 'سجل الصفقات', 'Depth by price': 'العمق حسب السعر',
    'Order book': 'دفتر الأوامر', 'Cash flow': 'التدفق النقدي', 'Pro Chart': 'الرسم البياني المتقدم', 'Set alert…': 'تعيين تنبيه…', 'Add to My Watch': 'إضافة إلى قائمتي', 'Company information': 'معلومات الشركة',
    'Liquidity flow': 'تدفق السيولة', 'Download history…': 'تنزيل السجل…', 'Market overview': 'نظرة عامة على السوق', 'Top stocks': 'الأسهم الأبرز', 'News & announcements': 'الأخبار والإعلانات', 'Volume watcher': 'مراقب الكميات',
    'Live Excel tables': 'جداول إكسل المباشرة', 'Analysis manager': 'إدارة التحليلات', 'Display settings': 'إعدادات العرض', 'Multi-chart': 'رسوم متعددة', 'Auction order chart': 'مخطط أوامر المزاد',
    'Gainers': 'الأكثر ارتفاعاً', 'Losers': 'الأكثر انخفاضاً', 'Most active by value': 'الأكثر نشاطاً بالقيمة', 'Most active by volume': 'الأكثر نشاطاً بالكمية', 'Top cash in': 'أعلى سيولة داخلة', 'Top cash out': 'أعلى سيولة خارجة',
    'Index': 'المؤشر', 'Value': 'القيمة', 'Unchanged': 'دون تغيير', 'Events': 'الأحداث', 'Time': 'الوقت', 'Name': 'الاسم', 'Last': 'آخر سعر', 'Turnover': 'القيمة', 'Volume': 'الكمية', 'Symbol': 'الرمز',
  });
  // scanner: say whether the history behind a scan is real
  const VW = typeof VIEWS !== 'undefined' ? VIEWS : null;
  if (VW && VW.scanner && VW.scanner.cls) {
    const P = VW.scanner.cls.prototype; const rv = P.renderVals;
    P.renderVals = function () { const v = rv.apply(this, arguments); try { const R = this.__R; if (R && R.live) { const wait = R.n - R.realN - (R.failN || 0); const msg = (R.realN === R.n ? STS.i18n.t('Real history') + ' · DFN' : STS.i18n.t('Real history') + ' ' + R.realN + ' / ' + R.n + (wait > 0 ? ' · ' + STS.i18n.t('History loading') : '') + (R.failN ? ' · ' + R.failN + ' ' + STS.i18n.t('without DFN history (not scanned)') : '')); this.__histMsg = msg; } } catch (e) { /* none */ } return v; };
    STS.i18n.add({ 'History loading': 'جارٍ تحميل التاريخ', 'without DFN history (not scanned)': 'بدون تاريخ من DFN (لا تُفحص)' });
    // a small status line on the Scanner screen
    setInterval(() => {
      const sc = VW.scanner.inst; let tag = document.getElementById('sx-scan-hist');
      if (STS.view() !== 'scanner' || !sc || !sc.__histMsg) { if (tag) { tag.style.display = 'none'; } return; }
      if (!tag) { tag = STS.el('div', { id: 'sx-scan-hist', class: 'sx-badge', style: 'position:fixed;right:14px;bottom:8px;z-index:5' }); STS.layer().appendChild(tag); }
      tag.style.display = ''; tag.textContent = sc.__histMsg;
    }, 1500);
  }
})();

