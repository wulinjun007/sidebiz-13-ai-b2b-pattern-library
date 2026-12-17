/* 方向 13 · 20 张模式卡的自绘界面缩略图（纯 HTML/CSS，随卡片宽度缩放，无产品截图） */
(function () {
  'use strict';

  var lockSvg = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>';

  var T = {
    'chat-stream': function () {
      return '' +
        '<div class="s-ui ui-chat-stream">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><span class="s-label">报销助手</span><span class="s-chip accent"><i class="s-dot"></i>正在生成</span></div>' +
            '<div class="s-user-bubble">差旅报销需要哪些材料？</div>' +
            '<div class="s-ai-bubble">' +
              '<div class="s-row"><span class="s-av ai">AI</span><span class="s-xs s-muted">回答中 · 1.2 秒</span></div>' +
              '<p>需要提交发票、行程单和审批单。单笔超过 <b>5 万元</b> 时，还需财务负责人二级审批<span class="s-caret"></span></p>' +
            '</div>' +
          '</div>' +
          '<div class="s-row s-between s-composer">' +
            '<span class="s-muted s-sm">继续追问…</span>' +
            '<span class="s-btn dark"><i class="s-stop-sq"></i>停止生成</span>' +
          '</div>' +
        '</div>';
    },

    'chat-followup': function () {
      return '' +
        '<div class="s-ui ui-chat-followup">' +
          '<div class="s-row s-between s-ctx">' +
            '<div class="s-row s-ctx-chips"><span class="s-chip accent">报销办法.pdf <i class="s-x">×</i></span><span class="s-chip accent">2026 差旅标准 <i class="s-x">×</i></span></div>' +
            '<span class="s-chip">新话题</span>' +
          '</div>' +
          '<div class="s-card">' +
            '<div class="s-row s-top"><span class="s-av ai">AI</span><p class="s-sm">根据《报销办法》第 4.2 条，单笔超过 5 万元需要二级审批。</p></div>' +
          '</div>' +
          '<div class="s-suggest">' +
            '<div class="s-label s-muted s-xs">接着问</div>' +
            '<div class="s-chip">需要哪些附件？</div>' +
            '<div class="s-chip">审批要几天？</div>' +
            '<div class="s-chip">可以加急吗？</div>' +
          '</div>' +
          '<div class="s-input s-row s-between"><span>继续追问…</span><span class="s-send">↑</span></div>' +
        '</div>';
    },

    'wait-staged': function () {
      return '' +
        '<div class="s-ui ui-wait-staged">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><b>正在核对制度</b><span class="s-chip accent">00:12</span></div>' +
            '<div class="s-steps">' +
              '<div class="s-step done"><span class="s-check">✓</span><span>检索制度文件</span><span class="s-xs s-muted">3 份</span></div>' +
              '<div class="s-step done"><span class="s-check">✓</span><span>核对差旅标准</span><span class="s-xs s-muted">已匹配</span></div>' +
              '<div class="s-step active"><span class="s-spin"></span><span class="s-bold">计算可报销金额</span><span class="s-xs s-muted">进行中</span></div>' +
              '<div class="s-step"><span class="s-hollow"></span><span class="s-muted">生成结论</span><span></span></div>' +
            '</div>' +
            '<div class="s-progress"><i style="width:62%"></i></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">步骤可见，等待不靠一个转圈</span><span class="s-xs s-bold">62%</span></div>' +
        '</div>';
    },

    'wait-background': function () {
      return '' +
        '<div class="s-ui ui-wait-background">' +
          '<div class="s-card">' +
            '<div class="s-row s-between"><span class="s-label s-muted">报销单汇总</span><span class="s-chip accent">后台运行</span></div>' +
            '<div class="s-row s-bg-row">' +
              '<div class="s-ring"><span>68%</span></div>' +
              '<div class="s-col s-grow"><b>正在汇总 8 张单据</b><span class="s-muted s-xs">可以离开此页，完成后会通知你</span></div>' +
            '</div>' +
            '<div class="s-progress"><i style="width:68%"></i></div>' +
          '</div>' +
          '<div class="s-card s-toast-card">' +
            '<span class="s-check">✓</span>' +
            '<div class="s-col s-grow"><b>汇总完成</b><span class="s-muted s-xs">8 张单据 · 合计 284,300 元</span></div>' +
            '<span class="s-btn ghost">查看</span>' +
          '</div>' +
        '</div>';
    },

    'edit-inline': function () {
      return '' +
        '<div class="s-ui ui-edit-inline">' +
          '<div class="s-toolbar s-row"><span class="s-chip accent">改写</span><span class="s-chip">更短</span><span class="s-chip">表格</span><span class="s-chip">更正式</span></div>' +
          '<div class="s-card s-grow">' +
            '<div class="s-label s-muted s-xs">AI 草稿 · 第 2 段</div>' +
            '<p class="s-diff-p">本年度差旅住宿标准为每晚 <del>800 元</del> <ins>600 元</ins>，超出部分由个人承担。<span class="s-caret"></span></p>' +
            '<div class="s-row s-diff-tags"><span class="s-chip red">− 200 元</span><span class="s-chip green">+ 依据 2026 新标准</span></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">只修改选中的这一句</span><span class="s-row"><span class="s-btn ghost">拒绝</span><span class="s-btn accent">接受改写</span></span></div>' +
        '</div>';
    },

    'edit-versions': function () {
      return '' +
        '<div class="s-ui ui-edit-versions">' +
          '<div class="s-row s-between"><b>3 个版本</b><span class="s-chip accent">当前 V2</span></div>' +
          '<div class="s-versions">' +
            '<div class="s-ver"><div class="s-row s-between"><b>V1</b><span class="s-xs s-muted">10:24</span></div><p>可直接提交财务审批。</p><span class="s-ver-line"></span><span class="s-ver-line short"></span></div>' +
            '<div class="s-ver active"><div class="s-row s-between"><b>V2</b><span class="s-chip accent">当前</span></div><p>超过 5 万元需财务负责人二级审批。</p><span class="s-ver-line"></span><span class="s-ver-line short"></span></div>' +
            '<div class="s-ver"><div class="s-row s-between"><b>V3</b><span class="s-xs s-muted">10:31</span></div><p>建议先由部门负责人确认金额。</p><span class="s-ver-line"></span><span class="s-ver-line short"></span></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">每次修改生成新版本，可随时回退</span><span class="s-row"><span class="s-btn ghost">回退到 V1</span><span class="s-btn accent">对比差异</span></span></div>' +
        '</div>';
    },

    'cite-inline': function () {
      return '' +
        '<div class="s-ui ui-cite-inline">' +
          '<div class="s-split">' +
            '<div class="s-card s-answer">' +
              '<div class="s-row"><span class="s-av ai">AI</span><b>报销规则</b></div>' +
              '<p>超过 5 万元的报销需要二级审批<sup class="s-cite on">1</sup>；审批结果在两个工作日内通知<sup class="s-cite">2</sup>。</p>' +
              '<div class="s-row s-answer-foot"><span class="s-chip">2 个来源</span><span class="s-muted s-xs">点角标查看原文</span></div>' +
            '</div>' +
            '<div class="s-card s-sources">' +
              '<div class="s-label s-muted s-xs">来源面板</div>' +
              '<div class="s-src active"><b>1</b><div><b>报销管理办法</b><span>§4.2 · 超过 5 万元需二级审批</span></div></div>' +
              '<div class="s-src"><b>2</b><div><b>审批时效说明</b><span>2 个工作日内通知结果</span></div></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    },

    'cite-confidence': function () {
      return '' +
        '<div class="s-ui ui-cite-confidence">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><div class="s-row"><span class="s-av ai">AI</span><b>请核对制度原文</b></div><span class="s-chip amber">中等置信</span></div>' +
            '<p>差旅住宿标准为每晚 <b>600 元</b>，一线城市可上浮 <b>20%</b>。<sup class="s-cite">1</sup></p>' +
            '<div class="s-meter"><span>置信度</span><div class="s-meter-bar"><i style="width:62%"></i></div><b>62%</b></div>' +
            '<div class="s-row s-between"><span class="s-muted s-xs">涉及金额和制度条款，建议核对来源</span><span class="s-btn ghost">核对来源</span></div>' +
          '</div>' +
        '</div>';
    },

    'retry-error': function () {
      return '' +
        '<div class="s-ui ui-retry-error">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><div class="s-row"><span class="s-av ai">AI</span><b>回答已中断</b></div><span class="s-chip red">出错</span></div>' +
            '<p class="s-partial">需要提交发票、行程单和审批单。单笔超过 5 万元时…</p>' +
            '<div class="s-alert"><span class="s-alert-ic">!</span><div><b>生成中断</b><span>已保留 12 个字，重试不会从头开始</span></div></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">finishReason = error</span><span class="s-row"><span class="s-btn ghost">继续生成</span><span class="s-btn accent">重试</span></span></div>' +
        '</div>';
    },

    'retry-refusal': function () {
      return '' +
        '<div class="s-ui ui-retry-refusal">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><div class="s-row"><span class="s-av ai">AI</span><b>这个请求无法直接处理</b></div><span class="s-chip">边界说明</span></div>' +
            '<p class="s-sm">我不能查看其他员工的报销明细。可以改为查询你本人有权限的记录。</p>' +
            '<div class="s-alt"><span>查询我的报销记录</span><span>→</span></div>' +
            '<div class="s-alt"><span>查看差旅制度</span><span>→</span></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">给出替代路径，而不是只说不</span><span class="s-btn ghost">联系管理员</span></div>' +
        '</div>';
    },

    'approve-agent': function () {
      return '' +
        '<div class="s-ui ui-approve-agent">' +
          '<div class="s-card s-grow s-modal-card">' +
            '<div class="s-row s-between"><div class="s-row"><span class="s-ai-badge">AI</span><b>请求代填 3 张报销单</b></div><span class="s-chip accent">待确认</span></div>' +
            '<div class="s-list">' +
              '<div class="s-list-row"><span>员工101 · 财务</span><b>¥30,000</b></div>' +
              '<div class="s-list-row"><span>员工104 · 财务</span><b>¥53,757</b></div>' +
              '<div class="s-list-row"><span>员工107 · 财务</span><b>¥32,514</b></div>' +
            '</div>' +
            '<div class="s-row s-between"><span class="s-muted s-xs">将写入 3 条记录 · 10 分钟内可撤回</span><span class="s-row"><span class="s-btn ghost">取消</span><span class="s-btn accent">确认并执行</span></span></div>' +
          '</div>' +
        '</div>';
    },

    'approve-flow': function () {
      return '' +
        '<div class="s-ui ui-approve-flow">' +
          '<div class="s-card s-grow">' +
            '<div class="s-stepper">' +
              '<div class="s-node done"><span>✓</span><em>提交</em></div>' +
              '<i class="s-link done"></i>' +
              '<div class="s-node active"><span>2</span><em>财务审批</em></div>' +
              '<i class="s-link"></i>' +
              '<div class="s-node"><span>3</span><em>出纳打款</em></div>' +
            '</div>' +
            '<div class="s-reject">' +
              '<div class="s-label s-muted s-xs">驳回理由（必填）</div>' +
              '<div class="s-row s-between s-reject-input"><span>缺少发票附件</span><span class="s-chip">快捷理由</span></div>' +
            '</div>' +
            '<div class="s-row s-between"><span class="s-chip accent">待财务审批 · 第 2 天</span><span class="s-row"><span class="s-btn ghost">驳回</span><span class="s-btn accent">通过</span></span></div>' +
          '</div>' +
        '</div>';
    },

    'perm-denied': function () {
      return '' +
        '<div class="s-ui ui-perm-denied">' +
          '<div class="s-card s-grow s-perm">' +
            '<div class="s-lock">' + lockSvg + '</div>' +
            '<b>需要财务管理员权限</b>' +
            '<p class="s-sm s-muted">当前账号可以查看，不能导出报销明细。</p>' +
            '<div class="s-row s-perm-chips"><span class="s-chip">查看</span><span class="s-chip accent">导出 · 需要申请</span></div>' +
            '<div class="s-row"><span class="s-btn ghost">联系管理员</span><span class="s-btn accent">申请权限</span></div>' +
          '</div>' +
        '</div>';
    },

    'batch-select': function () {
      return '' +
        '<div class="s-ui ui-batch-select">' +
          '<div class="s-card s-grow s-table-card">' +
            '<div class="s-row s-between"><b>待审批报销</b><span class="s-chip accent">已选 8 条</span></div>' +
            '<div class="s-scope"><b>全选仅作用于当前筛选结果</b><span>8 / 共 100 条</span></div>' +
            '<div class="s-trow head"><span class="s-cb on">✓</span><span>申请人</span><span>部门</span><span>金额</span></div>' +
            '<div class="s-trow"><span class="s-cb on">✓</span><span>员工101</span><span>财务</span><span>¥30,000</span></div>' +
            '<div class="s-trow"><span class="s-cb on">✓</span><span>员工104</span><span>财务</span><span>¥53,757</span></div>' +
            '<div class="s-trow"><span class="s-cb on">✓</span><span>员工107</span><span>财务</span><span>¥32,514</span></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">全选 = 当前筛选范围，不是全部数据</span><span class="s-btn accent">批量通过 8 条</span></div>' +
        '</div>';
    },

    'batch-progress': function () {
      return '' +
        '<div class="s-ui ui-batch-progress">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><b>批量通过 8 条</b><span class="s-chip accent">6 / 8 完成</span></div>' +
            '<div class="s-progress"><i style="width:75%"></i></div>' +
            '<div class="s-result done"><span class="s-check">✓</span><span>6 条已通过</span><span class="s-xs s-muted">完成</span></div>' +
            '<div class="s-result fail"><span class="s-x">×</span><div><b>员工104 · 金额超限</b><span>未通过，其他 6 条不受影响</span></div></div>' +
            '<div class="s-result"><span class="s-spin"></span><span>1 条处理中…</span></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-chip accent">10 秒内可撤销</span><span class="s-btn ghost">撤销</span></div>' +
        '</div>';
    },

    'table-filter': function () {
      return '' +
        '<div class="s-ui ui-table-filter">' +
          '<div class="s-row s-between s-filter-row"><div class="s-row s-filter-chips"><span class="s-chip accent">部门：财务 <i class="s-x">×</i></span><span class="s-chip accent">金额 &gt; 30,000 <i class="s-x">×</i></span><span class="s-chip">+ 筛选</span></div><span class="s-xs s-muted">共 8 条</span></div>' +
          '<div class="s-card s-grow s-table-card">' +
            '<div class="s-trow head"><span>申请人</span><span>部门</span><span>金额</span></div>' +
            '<div class="s-trow"><span>员工101</span><span>财务</span><span>¥30,000</span></div>' +
            '<div class="s-trow"><span>员工104</span><span>财务</span><span>¥53,757</span></div>' +
            '<div class="s-trow"><span>员工107</span><span>财务</span><span>¥32,514</span></div>' +
          '</div>' +
          '<div class="s-row s-between"><span class="s-muted s-xs">条件可见 · 可清除 · 可分享</span><span class="s-btn ghost">复制筛选链接</span></div>' +
        '</div>';
    },

    'table-view': function () {
      return '' +
        '<div class="s-ui ui-table-view">' +
          '<div class="s-view-wrap">' +
            '<div class="s-view-side">' +
              '<div class="s-view-tab active">我的视图</div>' +
              '<div class="s-view-tab">待审批 <span>8</span></div>' +
              '<div class="s-view-tab">已导出</div>' +
              '<div class="s-view-tab muted">+ 新建视图</div>' +
            '</div>' +
            '<div class="s-card s-view-main">' +
              '<div class="s-row s-between"><b>列设置</b><span class="s-chip accent">已保存</span></div>' +
              '<div class="s-col-row"><span class="s-cb on">✓</span><span>申请人</span></div>' +
              '<div class="s-col-row"><span class="s-cb on">✓</span><span>部门</span></div>' +
              '<div class="s-col-row"><span class="s-cb on">✓</span><span>金额</span></div>' +
              '<div class="s-col-row"><span class="s-cb"></span><span class="s-muted">审批人</span></div>' +
              '<div class="s-row s-between s-view-foot"><span class="s-xs s-muted">保存列顺序与筛选</span><span class="s-btn accent">另存为视图</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    },

    'empty-first': function () {
      return '' +
        '<div class="s-ui ui-empty-first">' +
          '<div class="s-empty-top">' +
            '<div class="s-mark-4"><i></i><i></i><i></i><i></i></div>' +
            '<b>今天想查什么？</b>' +
            '<span class="s-sm s-muted">从一个具体问题开始，或试试下面这些</span>' +
          '</div>' +
          '<div class="s-prompts">' +
            '<div class="s-prompt"><span>差旅报销需要哪些材料？</span><span>↗</span></div>' +
            '<div class="s-prompt"><span>超过 5 万元的审批要多久？</span><span>↗</span></div>' +
            '<div class="s-prompt"><span>帮我检查一张报销单</span><span>↗</span></div>' +
          '</div>' +
          '<div class="s-input s-row s-between"><span>输入问题…</span><span class="s-send">↑</span></div>' +
        '</div>';
    },

    'empty-no-result': function () {
      return '' +
        '<div class="s-ui ui-empty-no-result">' +
          '<div class="s-row s-between s-filter-row"><div class="s-row s-filter-chips"><span class="s-chip accent">部门：财务 <i class="s-x">×</i></span><span class="s-chip accent">金额 &gt; 80,000 <i class="s-x">×</i></span></div><span class="s-xs s-muted">共 0 条</span></div>' +
          '<div class="s-card s-grow s-empty-body">' +
            '<div class="s-zero">0</div>' +
            '<b>没有符合条件的结果</b>' +
            '<span class="s-sm s-muted">当前筛选：金额 &gt; 80,000。去掉后还有 8 条。</span>' +
            '<div class="s-row"><span class="s-btn ghost">去掉金额条件</span><span class="s-btn accent">清除全部筛选</span></div>' +
          '</div>' +
        '</div>';
    },

    'empty-kb': function () {
      return '' +
        '<div class="s-ui ui-empty-kb">' +
          '<div class="s-card s-grow">' +
            '<div class="s-row s-between"><div class="s-row"><span class="s-av ai">AI</span><b>知识库还没有内容</b></div><span class="s-chip">未接入</span></div>' +
            '<p class="s-sm s-muted">接入公司文档后，AI 才能按制度回答问题。</p>' +
            '<div class="s-sources-grid">' +
              '<div class="s-source-tile"><span class="s-src-ic">↗</span><b>网盘</b><em>接入文件夹</em></div>' +
              '<div class="s-source-tile"><span class="s-src-ic">+</span><b>Wiki</b><em>同步空间</em></div>' +
              '<div class="s-source-tile"><span class="s-src-ic">+</span><b>工单</b><em>导入历史</em></div>' +
            '</div>' +
            '<div class="s-row s-between"><span class="s-muted s-xs">未接入时，不假装知道答案</span><span class="s-btn accent">接入数据源</span></div>' +
          '</div>' +
        '</div>';
    }
  };

  window.THUMBS = T;
})();
