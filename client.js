/*
 * 顾问（Advisor）— DSH 客户端半（浏览器半）。
 *
 * 单文件、懒加载 CJS 工厂、无构建步骤。职责：
 *   1. 「顾问」设置页（settings.section + settings.section.icon）；
 *   2. 模型菜单的「顾问」行与详情面板（每会话选择）。
 *
 * 样式基准：复制宿主原语的 markup/CSS 并改名到 adv- 前缀——
 *   settings-form（SettingsForm/fields）、Switch、GeneralSection 卡片、
 *   DeveloperToolsRow 开关行、Agent Teams 的菜单行/面板。只用 --dsw-alias-* token。
 * 不 require 任何 DSH Client 包；监听器/样式都在 ctx.effect 或组件卸载里释放。
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-advisor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useId, useState, useSyncExternalStore } = React

    // 列表选中对勾（原生 Menu 同款），各面板复用。
    const CHECK_ICON = h('svg', {
      viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
    }, h('path', { d: 'M3 8.5l3.2 3.2L13 5' }))

    /* ───────────────────────── 常量 ───────────────────────── */

    const NS = 'settings.advisor'
    const SECTION_ID = 'advisor'
    const ENTRY_ID = 'advisor'
    const SECTION_ORDER = 85

    /* ───────────────────────── 本地化字典 ───────────────────────── */

    const ZH = {
      'nav': '顾问',
      'loading': '正在加载设置…',
      'unavailable': '顾问插件未启用或不可用。请在插件页启用 @local/dsh-advisor。',
      'save': '保存',
      'saving': '保存中…',
      'saveFailed': '保存失败，设置未更改。',
      'readOnly': '当前配置为只读，无法编辑。',
      'page.title': '顾问',
      'group.general': '常规',
      'enableLabel': '启用顾问',
      'enableHint': '全局开关。顾问按对话启用：在输入框模型菜单 → 顾问里为当前对话选定顾问模型后才生效，默认关闭。',
      'footerHint': '提示：想让顾问看某个具体问题，直接写在消息里，例如「动手前先问问顾问，这个方案有没有遗漏」。每会话的单独选择在输入框的模型菜单 → 顾问里设置。',
      'pane.enableHint': '为当前对话启用顾问，默认关闭。',
      'pane.model': '模型',
      'pane.modelPlaceholder': '选择模型',
      'pane.effort': '思考强度',
      'pane.effort.default': '模型默认',
      'pane.catalogFailed': '模型列表加载失败',
      'pane.catalogLoading': '正在加载模型列表…',
      'tool.title': '咨询顾问',
      'tool.advice': '顾问建议',
      'tool.running': '正在咨询顾问',
      'tool.failed': '顾问调用失败',
      'tool.stopped': '顾问调用已取消',
      'tool.expand': '展开顾问建议',
      'tool.collapse': '收起顾问建议',
      'error.noConnection': '无法连接到 Host',
    }
    const EN = {
      'nav': 'Advisor',
      'loading': 'Loading settings…',
      'unavailable': 'The advisor plugin is disabled or unavailable. Enable @local/dsh-advisor on the Plugins page.',
      'save': 'Save',
      'saving': 'Saving…',
      'saveFailed': 'Save failed; settings unchanged.',
      'readOnly': 'The configuration is read-only and cannot be edited.',
      'page.title': 'Advisor',
      'group.general': 'General',
      'enableLabel': 'Enable advisor',
      'enableHint': 'Global switch. The advisor is opt-in per conversation: it activates only after you pick an advisor model for the conversation in the composer model menu → Advisor; off by default.',
      'footerHint': 'Tip: to ask the advisor about a specific question, write it in your message. Per-conversation overrides live in the composer model menu → Advisor.',
      'pane.enableHint': 'Enable the advisor for this conversation; off by default.',
      'pane.model': 'Model',
      'pane.modelPlaceholder': 'Select a model',
      'pane.effort': 'Reasoning effort',
      'pane.effort.default': 'Model default',
      'pane.catalogFailed': 'Failed to load models',
      'pane.catalogLoading': 'Loading models…',
      'tool.title': 'Advisor',
      'tool.advice': 'Advisor advice',
      'tool.running': 'Consulting the advisor',
      'tool.failed': 'Advisor call failed',
      'tool.stopped': 'Advisor call cancelled',
      'tool.expand': 'Show advisor advice',
      'tool.collapse': 'Hide advisor advice',
      'error.noConnection': 'Cannot connect to Host',
    }

    /* ───────────────────────── 模块级运行时状态 ───────────────────────── */

    let ctxRef = null
    let formRef = null
    let translate = (key) => key
    const t = (key, params) => translate(key, params)

    /* ───────────────────────── 样式（宿主原语同款，adv- 前缀） ───────────────────────── */

    const CSS = [
      // GeneralSection：页面骨架
      '.adv-section{display:flex;flex-direction:column;gap:28px;width:100%;min-width:0;padding:8px 0;color:var(--dsw-alias-label-primary)}',
      '.adv-title{margin:0 0 -4px;font-size:18px;line-height:28px;font-weight:500}',
      '.adv-group{display:flex;flex-direction:column;gap:10px;min-width:0}',
      '.adv-group-title{margin:0;font-size:13px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}',
      '.adv-card{min-width:0;padding:0 16px;border:.5px solid var(--dsw-alias-settings-card-stroke);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-settings-card-fill)}',
      // DeveloperToolsRow：开关行
      '.adv-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2)}',
      '.adv-toggle-row:last-child{border-bottom:none}',
      '.adv-toggle-title{font-size:14px;line-height:20px}',
      '.adv-toggle-desc{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.adv-hint{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}',
      // SettingsForm：底部保存
      '.adv-footer{display:flex;align-items:center;gap:8px;padding-top:16px}',
      '.adv-failed{flex:1;min-width:0;margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-error)}',
      '.adv-save{appearance:none;border:1px solid transparent;border-radius:var(--dsw-radius-md);padding:5px 14px;font:inherit;font-size:13px;line-height:1.5;cursor:pointer;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3)}',
      '.adv-save:disabled{opacity:.4;cursor:default}',
      '.adv-save:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}',
      // Switch：原生开关
      '.adv-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3);cursor:pointer}',
      '.adv-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary)}',
      '.adv-switch:disabled{cursor:default;opacity:.5}',
      '.adv-switch:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}',
      '.adv-thumb{display:block;width:16px;height:16px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-primary-foreground);transition:transform 120ms ease}',
      '.adv-switch[aria-checked="false"] .adv-thumb{background:var(--dsw-alias-switch-thumb)}',
      '.adv-switch[aria-checked="true"] .adv-thumb{transform:translateX(16px)}',
      // 模型菜单根部的顾问控件行
      '.adv-pane{display:flex;flex-direction:column;min-width:0;padding:4px 0}',
      '.adv-pane-switch-row{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:34px;padding:4px 8px}',
      '.adv-pane-line-label{flex:none;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}',
      // 原生模型菜单同款：行（cell）+ 展开列表（option/group/check）
      '.adv-cell{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;height:34px;padding:0 8px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;text-align:left;outline:none}',
      '.adv-cell:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}',
      '@media (hover:hover){.adv-cell:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}',
      '.adv-cell:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}',
      '.adv-cell-label{flex:0 0 auto;white-space:nowrap}',
      '.adv-cell-value{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;color:var(--dsw-alias-label-tertiary)}',
      '.adv-cell-chevron{flex:0 0 auto;width:12px;height:12px;color:var(--dsw-alias-label-tertiary)}',
      '.adv-pane-list{padding:2px 0}',
      '.adv-list-status{padding:6px 8px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}',
      '.adv-group + .adv-group{margin-top:3px}',
      '.adv-group-heading{padding:4px 7px 2px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;font-weight:500}',
      '.adv-option{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:5px 7px;border:0;border-radius:var(--dsw-radius-md);outline:none;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.adv-option:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}',
      '@media (hover:hover){.adv-option:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}',
      '.adv-option:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}',
      '.adv-option-name{flex:1;min-width:0;overflow:hidden;font-size:13px;line-height:18px;font-weight:400;text-overflow:ellipsis;white-space:nowrap}',
      '.adv-check{display:grid;place-items:center;flex:0 0 14px;color:var(--dsw-alias-label-primary)}',
      '.adv-check svg{width:14px;height:14px}',
      '.adv-pane-error{margin:0;padding:0 8px;font-size:12px;line-height:1.5;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}',
      // 顾问工具行（tool.call.toolview key=advisor）：DisclosureRow + ToolRow 同款 24px 行
      '.adwt-root{display:flex;flex-direction:column;width:100%;min-width:0}',
      '.adwt-header{display:flex;align-items:center;min-width:0}',
      '.adwt-row{flex:1 1 auto;position:relative;overflow:hidden;display:flex;align-items:center;height:calc(24px + var(--dsh-content-font-delta,0px));min-width:0;color:var(--dsw-alias-label-tertiary);transition:color 100ms ease}',
      '.adwt-row[data-expandable]{cursor:pointer}',
      '@media (hover:hover){.adwt-row:hover{color:var(--dsw-alias-label-secondary)}}',
      '.adwt-leading{position:relative;flex:none;width:calc(16px + var(--dsh-content-font-delta,0px));height:calc(16px + var(--dsh-content-font-delta,0px));display:inline-flex;align-items:center;justify-content:center;margin-right:6px;color:inherit}',
      '.adwt-leading svg{width:calc(14px + var(--dsh-content-font-delta,0px));height:calc(14px + var(--dsh-content-font-delta,0px))}',
      '.adwt-icon{display:inline-flex;opacity:1;transition:opacity 100ms ease}',
      '.adwt-chevron{position:absolute;inset:0;margin:auto;opacity:0;transition:opacity 100ms ease}',
      '@media (hover:hover){.adwt-row:hover .adwt-icon{opacity:0}.adwt-row:hover .adwt-chevron{opacity:1}}',
      '.adwt-title{flex:none;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:inherit}',
      '.adwt-sep{flex:none;width:2px;height:2px;border-radius:1px;margin:0 8px;background:var(--dsw-alias-label-caption)}',
      '.adwt-summary{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}',
      '.adwt-body{display:flex;flex-direction:column}',
      '.adwt-card{margin:4px 0 6px 4px;padding:10px 14px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);color:var(--dsw-alias-label-secondary);font-size:var(--dsh-content-font-size-secondary,13px);line-height:20px;max-height:360px;overflow-y:auto;overflow-wrap:anywhere}',
      '.adwt-card strong{font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.adwt-line{white-space:pre-wrap}',
      '.adwt-gap{height:6px}',
      '.adwt-heading{font-weight:600;color:var(--dsw-alias-label-primary);white-space:pre-wrap}',
      '.adwt-code{font-family:var(--ds-font-family-code);font-size:12px;padding:1px 4px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-layer-3)}',
      '.adwt-visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
      // 运行中微光（TextShimmer 同款）
      '.adwt-shimmer{position:relative;display:inline-grid;flex:1 1 auto;min-width:0;max-width:100%;vertical-align:top;color:inherit}',
      '.adwt-shimmer-content{display:flex;align-items:center;min-width:0;width:100%}',
      '.adwt-shimmer-decoration{position:absolute;inset:0;overflow:clip;pointer-events:none;user-select:none}',
      '.adwt-shimmer-sweep{position:absolute;inset:0;overflow:hidden;color:var(--dsw-alias-label-shimmer);mask-image:linear-gradient(105deg,transparent 0%,black 40% 60%,transparent 100%);transform:translateX(-100%);animation:adwt-shimmer-sweep 1.5s steps(48,end) .3s infinite}',
      '.adwt-shimmer-sweep *{color:inherit !important}',
      '.adwt-shimmer-highlight{width:100%;height:100%;transform:translateX(100%);animation:adwt-shimmer-highlight 1.5s steps(48,end) .3s infinite}',
      '@keyframes adwt-shimmer-sweep{0%{transform:translateX(-100%)}66.6667%,100%{transform:translateX(100%)}}',
      '@keyframes adwt-shimmer-highlight{0%{transform:translateX(100%)}66.6667%,100%{transform:translateX(-100%)}}',
      '@media (prefers-reduced-motion:reduce){.adwt-shimmer-decoration{display:none}.adwt-shimmer-sweep,.adwt-shimmer-highlight{animation:none}}',
    ].join('\n')

    function StyleTag() {
      return h('style', { 'data-dsh-advisor': '' }, CSS)
    }

    /* ───────────────────────── 基础控件（宿主原语同款） ───────────────────────── */

    function Switch({ checked, onChange, label, disabled, describedBy }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        'aria-describedby': describedBy,
        disabled: disabled === true,
        className: 'adv-switch',
        onClick: () => { onChange(!checked) },
      }, h('span', { className: 'adv-thumb' }))
    }

    /** 设置导航图标：审阅气泡 + 对勾，跟随当前颜色。 */
    function SectionIcon({ size }) {
      const edge = typeof size === 'number' && size > 0 ? size : 16
      return h('svg', {
        width: edge, height: edge, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', focusable: 'false',
      },
        h('path', { d: 'M6.5 2h6a1.5 1.5 0 0 1 1.5 1.5v4', opacity: .45 }),
        h('rect', { x: 1.5, y: 5, width: 11, height: 8.5, rx: 2 }),
        h('path', { d: 'M4.3 9.3l2 2 3.5-3.8' }))
    }

    /* ───────────────────────── 设置页 ───────────────────────── */

    function AdvisorSettingsPage() {
      const form = formRef
      const subscribe = useCallback((listener) => form.subscribe(listener), [form])
      const getSnapshot = useCallback(() => form.getSnapshot(), [form])
      const snap = useSyncExternalStore(subscribe, getSnapshot)
      const headingId = useId()
      const [enabled, setEnabled] = useState(() => (snap.value ?? {}).enabled !== false)
      const [failed, setFailed] = useState(false)
      const [saving, setSaving] = useState(false)
      const [, setLocaleTick] = useState(0)

      useEffect(() => {
        const locale = ctxRef && ctxRef.locale
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(() => { setLocaleTick((value) => value + 1) })
      }, [])

      const base = (snap.value ?? {}).enabled !== false
      const dirty = enabled !== base

      // 别处改动且本地无未保存修改时，跟随最新值。
      useEffect(() => { if (!dirty) setEnabled(base) }, [base, dirty])

      const save = async () => {
        if (!dirty || saving) return
        setSaving(true)
        setFailed(false)
        try {
          const ok = await form.mutate([{ op: 'set', path: ['enabled'], value: enabled }], snap.revision)
          setFailed(!ok)
        } catch {
          setFailed(true)
        } finally {
          setSaving(false)
        }
      }

      if (snap.status === 'loading') {
        return h('div', { className: 'adv-section' }, h(StyleTag), h('p', { className: 'adv-hint', role: 'status' }, t('loading')))
      }
      if (snap.status === 'unavailable') {
        return h('div', { className: 'adv-section' }, h(StyleTag), h('p', { className: 'adv-hint', role: 'status' }, t('unavailable')))
      }

      const disabled = !snap.writable || saving
      const hintId = `${headingId}-enabled-hint`

      return h('div', { className: 'adv-section' },
        h(StyleTag),
        h('h2', { className: 'adv-title' }, t('page.title')),
        !snap.writable ? h('p', { className: 'adv-hint', role: 'status' }, t('readOnly')) : null,
        h('section', { className: 'adv-group', 'aria-labelledby': `${headingId}-general` },
          h('h3', { id: `${headingId}-general`, className: 'adv-group-title' }, t('group.general')),
          h('div', { className: 'adv-card' },
            h('div', { className: 'adv-toggle-row' },
              h('div', null,
                h('div', { className: 'adv-toggle-title' }, t('enableLabel')),
                h('div', { className: 'adv-toggle-desc', id: hintId }, t('enableHint'))),
              h(Switch, {
                checked: enabled,
                disabled,
                label: t('enableLabel'),
                describedBy: hintId,
                onChange: (next) => { setEnabled(next); setFailed(false) },
              })))),
        h('p', { className: 'adv-hint' }, t('footerHint')),
        h('div', { className: 'adv-footer' },
          failed ? h('p', { className: 'adv-failed', role: 'status' }, t('saveFailed')) : null,
          h('button', {
            type: 'button',
            className: 'adv-save',
            disabled: !dirty || saving || !snap.writable,
            onClick: () => { void save() },
          }, saving ? t('saving') : t('save'))))
    }

    /* ───────────────────────── 每会话选择（模型菜单） ───────────────────────── */

    async function rpc(endpoint, payload) {
      const connection = ctxRef && ctxRef.get('connection')
      if (!connection || !connection.rpc || typeof connection.rpc.call !== 'function') {
        return { ok: false, error: { code: 'no-connection', message: t('error.noConnection') } }
      }
      try {
        return await connection.rpc.call('/advisor', endpoint, payload)
      } catch (err) {
        return { ok: false, error: { code: 'rpc-failed', message: err instanceof Error ? err.message : String(err) } }
      }
    }

    function isSubagentSession(props) {
      const addressedChild = props.useSession((snapshot) => snapshot.subagent !== null)
      const listedChild = props.useSessions((state) => state.byId[props.sessionId]?.origin === 'subagent')
      return addressedChild || listedChild
    }

    /** 模型菜单根部的顾问控件：开关 inline；模型/思考强度行钻取到可滚动原生列表。 */
    function AdvisorControls(props) {
      if (isSubagentSession(props)) return null
      const selection = props.useProjection('advisor')
      if (selection === undefined) return null
      return h(AdvisorControlsBody, {
        selection,
        sessionId: props.sessionId,
        locked: props.locked,
        reportFailure: props.reportFailure,
        openPane: props.openPane,
      })
    }

    function AdvisorControlsBody({ selection, sessionId, locked, reportFailure, openPane }) {
      const [draft, setDraft] = useState(selection)
      const [error, setError] = useState('')
      const [catalog, setCatalog] = useState(null)
      const [efforts, setEfforts] = useState([])
      const [, setLocaleTick] = useState(0)
      const fieldId = useId()

      useEffect(() => {
        const locale = ctxRef && ctxRef.locale
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(() => { setLocaleTick((value) => value + 1) })
      }, [])

      // 选择经投影流回；本地草稿跟随最新已保存值。
      useEffect(() => { setDraft(selection) }, [selection])

      useEffect(() => {
        let cancelled = false
        void rpc('models/list', {}).then((result) => {
          if (cancelled) return
          if (result.ok) setCatalog(result.value.groups)
          else setError(`${t('pane.catalogFailed')}: ${result.error.message}`)
        })
        return () => { cancelled = true }
      }, [])

      useEffect(() => {
        if (draft.mode !== 'custom' || !draft.provider || !draft.model) { setEfforts([]); return undefined }
        let cancelled = false
        void rpc('models/efforts', { provider: draft.provider, model: draft.model }).then((result) => {
          if (!cancelled && result.ok) setEfforts(result.value.efforts)
        })
        return () => { cancelled = true }
      }, [draft.mode, draft.provider, draft.model])

      // 即时写入：乐观更新草稿，失败回滚到已保存值。
      const write = async (next) => {
        setDraft(next)
        setError('')
        const result = await rpc('selection/write', { sessionId, selection: next })
        if (!result.ok) {
          setDraft(selection)
          setError(result.error.message)
          if (typeof reportFailure === 'function') reportFailure(result.error.message)
        }
      }

      const groups = catalog ?? []
      const on = draft.mode === 'custom'
      const disabled = locked
      const modelLabel = (() => {
        if (!draft.model) return t('pane.modelPlaceholder')
        for (const group of groups) {
          const found = group.models.find((entry) => entry.id === draft.model)
          if (found) return found.name
        }
        return draft.model
      })()
      const effortLabel = draft.reasoningEffort
        ? (efforts.find((entry) => entry.id === draft.reasoningEffort)?.name ?? draft.reasoningEffort)
        : t('pane.effort.default')

      const cell = (label, value, paneKey) => h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'adv-cell',
        'data-model-menu-pane': paneKey,
        disabled,
        onClick: () => { openPane({ key: paneKey, title: label }) },
      },
        h('span', { className: 'adv-cell-label' }, label),
        h('span', { className: 'adv-cell-value' }, value),
        h('svg', {
          className: 'adv-cell-chevron', width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': 'true', focusable: 'false',
        }, h('path', { d: 'M6 3.5l4.5 4.5L6 12.5' })))

      return h('div', { className: 'adv-pane' },
        h(StyleTag),
        h('div', { className: 'adv-pane-switch-row' },
          h('div', null,
            h('div', { className: 'adv-pane-line-label' }, t('nav')),
            h('div', { className: 'adv-toggle-desc', id: `${fieldId}-hint` }, t('pane.enableHint'))),
          h(Switch, {
            checked: on,
            disabled,
            label: t('nav'),
            describedBy: `${fieldId}-hint`,
            onChange: (next) => {
              void write({
                mode: next ? 'custom' : 'off',
                provider: next ? draft.provider : null,
                model: next ? draft.model : null,
                reasoningEffort: next ? draft.reasoningEffort : null,
              })
            },
          })),
        on
          ? h(React.Fragment, null,
              cell(t('pane.model'), modelLabel, 'advisor-model'),
              cell(t('pane.effort'), effortLabel, 'advisor-effort'))
          : null,
        error !== '' ? h('p', { className: 'adv-pane-error', role: 'alert' }, error) : null)
    }

    /** 模型列表面板：原生样式可滚动列表（宿主 scrollable 容器），选中即写入并返回。 */
    function AdvisorModelPane(props) {
      if (isSubagentSession(props)) return null
      const selection = props.useProjection('advisor')
      const [catalog, setCatalog] = useState(null)
      const [error, setError] = useState('')
      const [, setLocaleTick] = useState(0)
      useEffect(() => {
        const locale = ctxRef && ctxRef.locale
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(() => { setLocaleTick((value) => value + 1) })
      }, [])
      useEffect(() => {
        let cancelled = false
        void rpc('models/list', {}).then((result) => {
          if (cancelled) return
          if (result.ok) setCatalog(result.value.groups)
          else setError(result.error.message)
        })
        return () => { cancelled = true }
      }, [])
      const groups = catalog ?? []
      const modelValue = selection?.provider && selection?.model ? `${selection.provider}/${selection.model}` : ''
      const pick = async (provider, model) => {
        const result = await rpc('selection/write', {
          sessionId: props.sessionId,
          selection: {
            mode: 'custom',
            provider,
            model,
            reasoningEffort: null,
          },
        })
        if (result.ok) props.dismiss()
        else if (typeof props.reportFailure === 'function') props.reportFailure(result.error.message)
      }
      return h('div', { className: 'adv-pane-list' },
        h(StyleTag),
        error !== '' ? h('p', { className: 'adv-pane-error', role: 'alert' }, error) : null,
        catalog === null
          ? h('div', { className: 'adv-list-status' }, t('pane.catalogLoading'))
          : groups.map((group) => h('div', { className: 'adv-group', key: group.provider },
              h('div', { className: 'adv-group-heading' }, group.name),
              group.models.map((entry) => {
                const selected = modelValue === `${group.provider}/${entry.id}`
                return h('button', {
                  type: 'button',
                  role: 'menuitemradio',
                  'aria-checked': selected,
                  className: 'adv-option',
                  key: `${group.provider}/${entry.id}`,
                  disabled: props.locked,
                  onClick: () => { void pick(group.provider, entry.id) },
                },
                  h('span', { className: 'adv-option-name' }, entry.name),
                  h('span', { className: 'adv-check' }, selected ? CHECK_ICON : null))
              }))))
    }

    /** 思考强度列表面板：原生样式可滚动列表，选中即写入并返回。 */
    function AdvisorEffortPane(props) {
      if (isSubagentSession(props)) return null
      const selection = props.useProjection('advisor')
      const [efforts, setEfforts] = useState([])
      const [, setLocaleTick] = useState(0)
      useEffect(() => {
        const locale = ctxRef && ctxRef.locale
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(() => { setLocaleTick((value) => value + 1) })
      }, [])
      useEffect(() => {
        if (!selection?.provider || !selection?.model) { setEfforts([]); return undefined }
        let cancelled = false
        void rpc('models/efforts', { provider: selection.provider, model: selection.model }).then((result) => {
          if (!cancelled && result.ok) setEfforts(result.value.efforts)
        })
        return () => { cancelled = true }
      }, [selection?.provider, selection?.model])
      const pick = async (effort) => {
        const result = await rpc('selection/write', {
          sessionId: props.sessionId,
          selection: {
            mode: 'custom',
            provider: selection.provider,
            model: selection.model,
            reasoningEffort: effort,
          },
        })
        if (result.ok) props.dismiss()
        else if (typeof props.reportFailure === 'function') props.reportFailure(result.error.message)
      }
      const option = (key, label, selected, effort) => h('button', {
        type: 'button',
        role: 'menuitemradio',
        'aria-checked': selected,
        className: 'adv-option',
        key,
        disabled: props.locked,
        onClick: () => { void pick(effort) },
      },
        h('span', { className: 'adv-option-name' }, label),
        h('span', { className: 'adv-check' }, selected ? CHECK_ICON : null))
      return h('div', { className: 'adv-pane-list' },
        h(StyleTag),
        option('', t('pane.effort.default'), !selection?.reasoningEffort, null),
        efforts.map((entry) => option(entry.id, entry.name, selection?.reasoningEffort === entry.id, entry.id)))
    }

    /* ───────────────────────── 顾问工具行（tool.call.toolview） ───────────────────────── */

    /** 运行中微光文本（宿主 TextShimmer 同款结构）。 */
    function Shimmer({ active, children }) {
      return h('span', { className: 'adwt-shimmer' },
        h('span', { className: 'adwt-shimmer-content' }, children),
        active
          ? h('span', { className: 'adwt-shimmer-decoration', 'aria-hidden': 'true' },
              h('span', { className: 'adwt-shimmer-sweep' },
                h('span', { className: 'adwt-shimmer-content adwt-shimmer-highlight' }, children)))
          : null)
    }

    /** 极简行内标记：**加粗** 与 `代码`。 */
    function inlineParts(text) {
      const parts = []
      const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
      let last = 0
      let match
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) parts.push(text.slice(last, match.index))
        const token = match[0]
        if (token.startsWith('**')) parts.push(h('strong', { key: parts.length }, token.slice(2, -2)))
        else parts.push(h('code', { key: parts.length, className: 'adwt-code' }, token.slice(1, -1)))
        last = match.index + token.length
      }
      if (last < text.length) parts.push(text.slice(last))
      return parts
    }

    /** 把顾问建议的纯文本排成可读的行（保留空行与标题）。 */
    function renderAdvice(text) {
      return text.split(/\r?\n/).map((line, index) => {
        const trimmed = line.trim()
        if (trimmed === '') return h('div', { key: index, className: 'adwt-gap' })
        const heading = /^#{1,6}\s+(.*)$/.exec(trimmed)
        if (heading !== null) return h('div', { key: index, className: 'adwt-heading' }, inlineParts(heading[1]))
        return h('div', { key: index, className: 'adwt-line' }, inlineParts(line))
      })
    }

    const ADVISOR_GLYPH = h('svg', {
      viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
    },
      h('path', { d: 'M6.5 2h6a1.5 1.5 0 0 1 1.5 1.5v4', opacity: 0.45 }),
      h('rect', { x: 1.5, y: 5, width: 11, height: 8.5, rx: 2 }),
      h('path', { d: 'M4.3 9.3l2 2 3.5-3.8' }))

    const CHEVRON_DOWN = h('svg', {
      viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
    }, h('path', { d: 'M3.5 6l4.5 4.5L12.5 6' }))

    const CHEVRON_UP = h('svg', {
      viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
    }, h('path', { d: 'M3.5 10l4.5-4.5L12.5 10' }))

    /**
     * 顾问工具专属行：进行中显示「咨询顾问 · 顾问模型名」（微光）；完成后点开
     * 展开完整建议。数据只来自已记录的调用/结果切片与本会话的顾问选择投影。
     */
    function AdvisorToolView(props) {
      const { phase, block, useDisclosure, useProjection, t } = props
      const selection = useProjection('advisor')
      const { expanded, toggle } = useDisclosure()

      const settled = phase === 'result'
      const running = !settled
      const model = settled
        ? (block.meta !== null && typeof block.meta === 'object' && typeof block.meta.model === 'string' ? block.meta.model : null)
        : (selection?.mode === 'custom' && typeof selection.model === 'string' ? selection.model : null)
      const failed = settled && block.isError === true
      const stopped = settled && block.error?.code === 'interrupted'
      const state = running ? 'running' : stopped ? 'stopped' : failed ? 'error' : 'ok'

      let advice = ''
      if (settled) {
        advice = block.content
          .filter((item) => item.type === 'text')
          .map((item) => item.text)
          .join('\n')
          .trim()
        if (advice === '' && block.error !== undefined) {
          advice = `${block.error.name}: ${block.error.code}${block.error.reason === undefined ? '' : ` — ${block.error.reason}`}`
        }
      }
      const expandable = settled && advice !== ''
      const open = expanded && expandable
      const title = t('tool.title')
      const status = running ? t('tool.running') : failed ? t('tool.failed') : stopped ? t('tool.stopped') : null

      const row = h('div', {
        className: 'adwt-row',
        'data-expandable': expandable ? '' : undefined,
        ...(expandable ? {
          role: 'button',
          tabIndex: 0,
          'aria-expanded': open,
          'aria-label': `${title}${model === null ? '' : ` · ${model}`} ${open ? t('tool.collapse') : t('tool.expand')}`,
          onClick: toggle,
          onKeyDown: (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            toggle()
          },
        } : {}),
      },
        h('span', { className: 'adwt-leading' },
          open
            ? CHEVRON_UP
            : h(React.Fragment, null,
                h('span', { className: 'adwt-icon' }, ADVISOR_GLYPH),
                expandable ? h('span', { className: 'adwt-chevron' }, CHEVRON_DOWN) : null)),
        h(Shimmer, { active: running },
          h('span', { className: 'adwt-title' }, title),
          model === null
            ? null
            : h(React.Fragment, null,
                h('span', { className: 'adwt-sep', 'aria-hidden': 'true' }),
                h('span', { className: 'adwt-summary' }, model))))

      return h('div', { className: 'adwt-root', 'data-inspect-scope': '', 'data-tool': 'advisor', 'data-state': state },
        h(StyleTag),
        status === null ? null : h('span', { className: 'adwt-visually-hidden' }, status),
        h('div', { className: 'adwt-header' }, row),
        open
          ? h('div', { className: 'adwt-body' },
              h('div', { className: 'adwt-card', role: 'region', 'aria-label': t('tool.advice') }, renderAdvice(advice)))
          : null)
    }

    /* ───────────────────────── 插件入口 ───────────────────────── */

    return {
      inject: ['slots', 'locale', 'configForms'],
      apply(ctx) {
        ctxRef = ctx
        translate = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'advisor: zh dictionary')
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'advisor: en dictionary')
        formRef = ctx.configForms.get(ENTRY_ID)

        // Host 提供 advisor 命名空间时才挂设置页；插件停用/卸载时页面随之消失。
        ctx.effect(() => ctx.configForms.whileServed([ENTRY_ID], () => {
          const offSection = ctx.slots.inject('settings.section', () => ctx.slots.register({
            name: 'settings.section',
            id: SECTION_ID,
            order: SECTION_ORDER,
            label: () => t('nav'),
          }, AdvisorSettingsPage))
          const offIcon = ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
            name: 'settings.section.icon',
            id: SECTION_ID,
          }, SectionIcon))
          return () => { offSection(); offIcon() }
        }), 'advisor: settings page')

        // 模型菜单根部：顾问开关 inline；模型/思考强度行钻取到可滚动原生列表。投影缺席时自动隐藏。
        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options',
          id: 'advisor',
          locale: NS,
        }, AdvisorControls))
        ctx.slots.inject('conversation.input.model.pane', () => ctx.slots.register({
          name: 'conversation.input.model.pane',
          key: 'advisor-model',
          locale: NS,
        }, AdvisorModelPane))
        ctx.slots.inject('conversation.input.model.pane', () => ctx.slots.register({
          name: 'conversation.input.model.pane',
          key: 'advisor-effort',
          locale: NS,
        }, AdvisorEffortPane))

        // 顾问工具行：进行中「咨询顾问 · 模型名」，完成后展开完整建议。
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'advisor',
          locale: NS,
        }, AdvisorToolView))
      },
    }
  },
})
