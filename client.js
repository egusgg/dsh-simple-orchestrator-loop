/**
 * Browser half: the Simple orchestrator loop's page in Settings.
 *
 * The page is always present and edits only the `simple-orchestrator-loop-settings` Host
 * entry, which nothing outside this mode consumes. Values are volatile, so a
 * save reaches the next prompt assembly and the next delegation without a
 * restart.
 *
 * @module @egusgg/dsh-simple-orchestrator-loop/client
 */

window.__ModuleLoader__.load({
  id: '@egusgg/dsh-simple-orchestrator-loop',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace owned by this page. */
    const NS = 'settings.simple-orchestrator-loop'
    /** Host entry id, which is also the settings namespace. */
    const SETTINGS = 'simple-orchestrator-loop-settings'
    /** Every field the page edits, in reset order. */
    const FIELDS = [
      'maxVerifyLoops',
      'implementorProvider',
      'implementorModel',
      'implementorReasoning',
      'reviewerProvider',
      'reviewerModel',
      'reviewerReasoning',
      'implementorInstructions',
      'reviewerInstructions',
    ]

    const EN = {
      nav: 'Loop',
      title: 'Simple orchestrator loop',
      intro: 'These settings belong to the Simple orchestrator loop. Sessions started with another mode never read them.',
      loopTitle: 'Fix/verify loop',
      loopLabel: 'Maximum verify rounds per task',
      loopHint: 'After this many failed reviewer rounds the orchestrator stops and asks you what to do. 1–5.',
      modelsTitle: 'Subagent models',
      modelsHint: 'Empty means the child inherits the orchestrator session’s model.',
      implementor: 'Implementor',
      reviewer: 'Reviewer',
      provider: 'Provider',
      model: 'Model',
      reasoning: 'Reasoning',
      inherit: 'Inherit from session',
      modelDefault: 'Model default',
      unavailable: '(currently unavailable)',
      instructionsTitle: 'Role instructions',
      instructionsHint: 'Appended to that child’s system prompt.',
      implementorHint: 'What the implementor is responsible for and what it must report back.',
      reviewerHint: 'What the reviewer checks, what counts as a finding, and the rule that it never edits tracked code.',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved.',
      rejected: 'The deployment did not accept these values; they are left for you to correct.',
      reset: 'Reset to defaults',
      resetDone: 'Restored the defaults.',
      loading: 'Loading settings…',
      unavailableSettings: 'This settings entry is not active, so it cannot be configured right now.',
      readOnly: 'This deployment stores settings read-only.',
      catalogLoading: 'Loading model catalog…',
      catalogError: 'The model catalog is unavailable; models keep their stored values.',
      invalidLoop: 'Verify rounds must be a whole number from 1 to 5.',
      invalidRoute: 'Choose both a provider and a model, or neither.',
      invalidReasoning: 'Choose a model before a reasoning effort.',
    }

    const CSS = `
      .sol-page { display: flex; flex-direction: column; gap: 28px; max-width: 760px; padding: 4px 0 24px; color: var(--dsw-alias-label-primary); }
      .sol-head { display: flex; flex-direction: column; gap: 6px; }
      .sol-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.4; }
      .sol-intro { margin: 0; font-size: 13px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
      .sol-field { display: flex; flex-direction: column; gap: 6px; padding: 18px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
      .sol-field:first-of-type { border-top: 0; padding-top: 0; }
      .sol-control { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .sol-label { font-size: 13px; font-weight: 500; }
      .sol-hint { font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
      .sol-row { display: flex; gap: 12px; flex-wrap: wrap; }
      .sol-row > * { flex: 1 1 160px; min-width: 150px; }
      .sol-input, .sol-select, .sol-textarea {
        width: 100%; box-sizing: border-box; border-radius: 8px;
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; padding: 8px 10px;
      }
      .sol-input:focus, .sol-select:focus, .sol-textarea:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
      .sol-input:disabled, .sol-select:disabled, .sol-textarea:disabled { color: var(--dsw-alias-state-idle-primary); }
      .sol-textarea { min-height: 132px; resize: vertical; line-height: 1.55; }
      .sol-role { display: flex; flex-direction: column; gap: 12px; padding: 16px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
      .sol-role:first-of-type { border-top: 0; padding-top: 0; }
      .sol-role-title { margin: 0; font-size: 13px; font-weight: 600; }
      .sol-status { font-size: 12px; line-height: 1.5; }
      .sol-status[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
      .sol-status[data-tone="ok"] { color: var(--dsw-alias-state-success-primary); }
      .sol-status[data-tone="muted"] { color: var(--dsw-alias-label-secondary); }
      .sol-actions { display: flex; align-items: center; gap: 10px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 18px; }
      .sol-button { font: inherit; font-size: 13px; border-radius: 8px; padding: 7px 14px; cursor: pointer; border: 1px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-primary); }
      .sol-button:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
      .sol-button:disabled { cursor: default; opacity: 0.4; }
      .sol-button[data-kind="primary"] { background: var(--dsw-alias-label-primary); border-color: transparent; color: var(--dsw-alias-bg-layer-3); }
      .sol-button[data-kind="primary"]:hover:not(:disabled) { border-color: transparent; opacity: 0.88; }
    `

    /** Assigned by apply before the first render. */
    let form
    /** The browser plugin context, for the model catalog. */
    let browserCtx

    /** Read the shared form, re-rendering on every accepted snapshot. */
    function useSnapshot() {
      const [snapshot, setSnapshot] = React.useState(() => form.getSnapshot())
      React.useEffect(() => {
        setSnapshot(form.getSnapshot())
        return form.subscribe(() => { setSnapshot(form.getSnapshot()) })
      }, [])
      return snapshot
    }

    /** Load the Host model catalog once for the selects. */
    function useCatalog() {
      const [catalog, setCatalog] = React.useState({ status: 'loading', groups: [] })
      React.useEffect(() => {
        let cancelled = false
        browserCtx.remote.models.catalog().then(
          response => {
            if (cancelled) return
            setCatalog(response.ok
              ? { status: 'ready', groups: response.value.groups }
              : { status: 'error', groups: [] })
          },
          () => { if (!cancelled) setCatalog({ status: 'error', groups: [] }) },
        )
        return () => { cancelled = true }
      }, [])
      return catalog
    }

    /** Normalize a raw settings section into the page's field values. */
    function normalize(value) {
      const source = value !== null && typeof value === 'object' ? value : {}
      return {
        maxVerifyLoops: typeof source.maxVerifyLoops === 'number' ? source.maxVerifyLoops : 2,
        implementorProvider: typeof source.implementorProvider === 'string' ? source.implementorProvider : '',
        implementorModel: typeof source.implementorModel === 'string' ? source.implementorModel : '',
        implementorReasoning: typeof source.implementorReasoning === 'string' ? source.implementorReasoning : '',
        reviewerProvider: typeof source.reviewerProvider === 'string' ? source.reviewerProvider : '',
        reviewerModel: typeof source.reviewerModel === 'string' ? source.reviewerModel : '',
        reviewerReasoning: typeof source.reviewerReasoning === 'string' ? source.reviewerReasoning : '',
        implementorInstructions: typeof source.implementorInstructions === 'string' ? source.implementorInstructions : '',
        reviewerInstructions: typeof source.reviewerInstructions === 'string' ? source.reviewerInstructions : '',
      }
    }

    /** Model entries for one provider, plus the stored value when the catalog lost it. */
    function modelOptions(catalog, provider, stored, t) {
      const group = catalog.groups.find(candidate => candidate.id === provider)
      const models = group === undefined ? [] : group.models
      const options = [{ value: '', label: t('inherit') }]
      for (const model of models) options.push({ value: model.id, label: model.name })
      if (stored !== '' && !models.some(model => model.id === stored)) {
        options.push({ value: stored, label: `${stored} ${t('unavailable')}` })
      }
      return options
    }

    /** Reasoning efforts offered by the selected model, plus the stored value when the catalog lost it. */
    function reasoningOptions(catalog, provider, model, stored, t) {
      const group = catalog.groups.find(candidate => candidate.id === provider)
      const entry = group === undefined ? undefined : group.models.find(candidate => candidate.id === model)
      const efforts = entry === undefined || entry.reasoning === undefined ? [] : entry.reasoning.efforts
      const options = [{ value: '', label: t('modelDefault') }]
      for (const effort of efforts) options.push({ value: effort.id, label: effort.name })
      if (stored !== '' && !efforts.some(effort => effort.id === stored)) {
        options.push({ value: stored, label: `${stored} ${t('unavailable')}` })
      }
      return options
    }

    /** Provider entries, plus the stored value when the catalog lost it. */
    function providerOptions(catalog, stored, t) {
      const options = [{ value: '', label: t('inherit') }]
      for (const group of catalog.groups) options.push({ value: group.id, label: group.name })
      if (stored !== '' && !catalog.groups.some(group => group.id === stored)) {
        options.push({ value: stored, label: `${stored} ${t('unavailable')}` })
      }
      return options
    }

    /** One labelled control inside a row: no divider and no row padding of its own. */
    function Control(props) {
      return h('div', { className: 'sol-control' },
        h('label', { className: 'sol-label', htmlFor: props.id }, props.label),
        props.children,
        props.hint === undefined ? null : h('p', { className: 'sol-hint' }, props.hint))
    }

    /** One role's provider, model, and instructions. */
    function RoleEditor(props) {
      const { id, title, hint, t, catalog, shown, disabled, onChange } = props
      const providerId = `${id}-provider`
      const modelId = `${id}-model`
      const reasoningId = `${id}-reasoning`
      const instructionsId = `${id}-instructions`
      const catalogReady = catalog.status === 'ready'
      const reasoningAvailable = reasoningOptions(catalog, shown[`${id}Provider`], shown[`${id}Model`], shown[`${id}Reasoning`], t).length > 1
      return h('section', { className: 'sol-role' },
        h('h3', { className: 'sol-role-title' }, title),
        h('div', { className: 'sol-row' },
          h(Control, { id: providerId, label: t('provider') },
            h('select', {
              className: 'sol-select',
              id: providerId,
              value: shown[`${id}Provider`],
              disabled: disabled || !catalogReady,
              onChange: event => onChange(`${id}Provider`, event.target.value, 'provider'),
            }, providerOptions(catalog, shown[`${id}Provider`], t).map(option =>
              h('option', { value: option.value, key: option.value }, option.label)))),
          h(Control, { id: modelId, label: t('model') },
            h('select', {
              className: 'sol-select',
              id: modelId,
              value: shown[`${id}Model`],
              disabled: disabled || !catalogReady,
              onChange: event => onChange(`${id}Model`, event.target.value, 'model'),
            }, modelOptions(catalog, shown[`${id}Provider`], shown[`${id}Model`], t).map(option =>
              h('option', { value: option.value, key: option.value }, option.label)))),
          h(Control, { id: reasoningId, label: t('reasoning') },
            h('select', {
              className: 'sol-select',
              id: reasoningId,
              value: shown[`${id}Reasoning`],
              disabled: disabled || !catalogReady || !reasoningAvailable,
              onChange: event => onChange(`${id}Reasoning`, event.target.value),
            }, reasoningOptions(catalog, shown[`${id}Provider`], shown[`${id}Model`], shown[`${id}Reasoning`], t).map(option =>
              h('option', { value: option.value, key: option.value }, option.label))))),
        h('div', { className: 'sol-control' },
          h('label', { className: 'sol-label', htmlFor: instructionsId }, t('instructionsTitle')),
          h('textarea', {
            className: 'sol-textarea',
            id: instructionsId,
            value: shown[`${id}Instructions`],
            disabled,
            onChange: event => onChange(`${id}Instructions`, event.target.value),
          }),
          h('p', { className: 'sol-hint' }, `${hint} ${t('instructionsHint')}`)),
      )
    }

    /** The settings page. */
    function SimpleOrchestratorLoopPage(props) {
      const t = props.t
      const snapshot = useSnapshot()
      const catalog = useCatalog()
      const [draft, setDraft] = React.useState(null)
      const [pending, setPending] = React.useState(false)
      const [note, setNote] = React.useState(null)

      const ready = snapshot.status === 'ready' && snapshot.value !== undefined
      const current = ready ? normalize(snapshot.value) : null
      const shown = current === null ? null : { ...current, ...(draft ?? {}) }
      const writable = snapshot.writable === true
      const disabled = !ready || !writable || pending
      const same = key => current !== null
        && String(current[key] ?? '') === String((draft ?? {})[key] ?? current[key] ?? '')
      const dirty = current !== null && draft !== null && Object.keys(draft).some(key => !same(key))

      /** Edit one field; a provider clears the model, and a model clears the reasoning effort. */
      const change = (key, value, reset) => {
        setNote(null)
        setDraft(previous => {
          const next = { ...(previous ?? {}), [key]: value }
          if (reset === 'provider' || reset === 'model') {
            const role = key.startsWith('implementor') ? 'implementor' : 'reviewer'
            if (reset === 'provider') next[`${role}Model`] = ''
            next[`${role}Reasoning`] = ''
          }
          return next
        })
      }

      const invalid = () => {
        if (shown === null) return null
        const loops = Number(shown.maxVerifyLoops)
        if (!Number.isInteger(loops) || loops < 1 || loops > 5) return 'invalidLoop'
        for (const id of ['implementor', 'reviewer']) {
          const provider = shown[`${id}Provider`]
          const model = shown[`${id}Model`]
          const reasoning = shown[`${id}Reasoning`]
          if ((provider === '') !== (model === '')) return 'invalidRoute'
          if (model === '' && reasoning !== '') return 'invalidReasoning'
        }
        return null
      }

      const save = async () => {
        const failure = invalid()
        if (failure !== null) { setNote(failure); return }
        if (current === null || draft === null || snapshot.status !== 'ready') return
        const operations = Object.keys(draft)
          .filter(key => !same(key))
          .map(key => ({
            op: 'set',
            path: [key],
            value: key === 'maxVerifyLoops' ? Number(shown[key]) : shown[key],
          }))
        if (operations.length === 0) return
        setPending(true)
        setNote(null)
        const accepted = await form.mutate(operations, snapshot.revision)
        setPending(false)
        if (accepted) { setDraft(null); setNote('saved') } else setNote('rejected')
      }

      const reset = async () => {
        if (snapshot.status !== 'ready') return
        setPending(true)
        setNote(null)
        const accepted = await form.mutate(
          FIELDS.map(field => ({ op: 'unset', path: [field] })),
          snapshot.revision,
        )
        setPending(false)
        if (accepted) { setDraft(null); setNote('resetDone') } else setNote('rejected')
      }

      const noteText = note === null ? null : t(note)
      const noteTone = note === 'saved' || note === 'resetDone' ? 'ok' : note === null ? 'muted' : 'error'

      const body = []
      if (snapshot.status === 'loading') {
        body.push(h('p', { className: 'sol-hint', key: 'loading' }, t('loading')))
      } else if (snapshot.status === 'unavailable' || shown === null) {
        body.push(h('p', { className: 'sol-hint', key: 'unavailable' }, t('unavailableSettings')))
      } else {
        body.push(
          h('section', { className: 'sol-field', key: 'loop' },
            h('label', { className: 'sol-label', htmlFor: 'sol-loops' }, t('loopLabel')),
            h('input', {
              className: 'sol-input',
              id: 'sol-loops',
              type: 'number',
              min: 1,
              max: 5,
              step: 1,
              value: String(shown.maxVerifyLoops),
              disabled,
              onChange: event => change('maxVerifyLoops', event.target.value),
            }),
            h('p', { className: 'sol-hint' }, t('loopHint'))),
          h('section', { className: 'sol-field', key: 'models-head' },
            h('h3', { className: 'sol-role-title' }, t('modelsTitle')),
            h('p', { className: 'sol-hint' }, catalog.status === 'loading'
              ? t('catalogLoading')
              : catalog.status === 'error' ? t('catalogError') : t('modelsHint'))),
          RoleEditor({
            id: 'implementor',
            title: t('implementor'),
            hint: t('implementorHint'),
            t,
            catalog,
            shown,
            disabled,
            onChange: change,
          }),
          RoleEditor({
            id: 'reviewer',
            title: t('reviewer'),
            hint: t('reviewerHint'),
            t,
            catalog,
            shown,
            disabled,
            onChange: change,
          }),
          h('div', { className: 'sol-actions', key: 'actions' },
            h('button', {
              type: 'button',
              className: 'sol-button',
              'data-kind': 'primary',
              disabled: disabled || !dirty,
              onClick: save,
            }, pending ? t('saving') : t('save')),
            h('button', {
              type: 'button',
              className: 'sol-button',
              disabled,
              onClick: reset,
            }, t('reset')),
            noteText === null ? null : h('span', { className: 'sol-status', 'data-tone': noteTone }, noteText),
            writable ? null : h('span', { className: 'sol-status', 'data-tone': 'muted' }, t('readOnly'))),
        )
      }

      return h('div', { className: 'sol-page' },
        h('style', null, CSS),
        h('header', { className: 'sol-head' },
          h('h2', { className: 'sol-title' }, t('title')),
          h('p', { className: 'sol-intro' }, t('intro'))),
        body)
    }

    /** Settings navigation glyph. */
    function SimpleOrchestratorLoopIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 16
      const tint = props.active === true ? 'var(--dsw-alias-brand-primary)' : 'currentColor'
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: 8, cy: 8, r: 5.6, stroke: tint, strokeWidth: 1.3 }),
        h('circle', { cx: 8, cy: 8, r: 1.9, fill: tint }))
    }

    return {
      inject: ['slots', 'locale', 'configForms', 'remote', 'remote.session', 'remote.models'],
      apply(ctx) {
        browserCtx = ctx
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'simple-orchestrator-loop: locale')
        const t = ctx.locale.bind(NS)
        form = ctx.configForms.get(SETTINGS)
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'simple-orchestrator-loop',
          order: 20,
          label: () => t('nav'),
          locale: NS,
        }, SimpleOrchestratorLoopPage))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'simple-orchestrator-loop',
        }, SimpleOrchestratorLoopIcon))
      },
    }
  },
})
