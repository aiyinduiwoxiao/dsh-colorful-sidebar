/*
 * 多彩左侧栏
 * Copyright (C) 2026 刘俊彦（字镇朴）
 *
 * 本文件是「多彩左侧栏」的一部分。
 *
 * 本程序是自由软件：你可以按照自由软件基金会发布的 GNU Affero 通用公共许可证
 * （第 3 版或你选择的任何更高版本）的条款重新分发和/或修改它。
 *
 * 本程序的分发是希望它有用，但不提供任何担保；甚至不包括对适销性或特定用途
 * 适用性的默示担保。详情请参阅 GNU Affero 通用公共许可证。
 *
 * 你应该已经随本程序收到一份 GNU Affero 通用公共许可证的副本。如果没有，
 * 请参阅 <https://www.gnu.org/licenses/>。
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
(function () {
  'use strict'

  var PACKAGE_NAME = 'dsh-colorful-sidebar'
  var NS = 'colorfulSidebar'
  var STORAGE_KEY = 'dsh.colorful-sidebar.workspace-colors.v1'
  var LEGACY_STORAGE_KEY = 'dsh.sidebar-enhance.workspace-colors.v1'
  var PALETTE = [
    { id: 'red', value: 'var(--dsw-alias-state-error-primary)' },
    { id: 'orange', value: 'var(--dsw-alias-state-warn-primary)' },
    { id: 'green', value: 'var(--dsw-alias-state-success-primary)' },
    { id: 'blue', value: 'var(--dsw-alias-state-business-primary)' },
    { id: 'violet', value: 'var(--dsw-alias-state-done-primary)' },
    { id: 'gray', value: 'var(--dsw-alias-state-idle-primary)' },
  ]

  function pad2(value) {
    return value < 10 ? '0' + value : String(value)
  }

  function dayStart(ms) {
    var d = new Date(ms)
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  }

  /** Last-activity tone: today / yesterday / this week (Mon-based) / earlier. */
  function activityBucket(updatedAt, nowMs) {
    var t = Number(updatedAt)
    if (!isFinite(t)) return 'earlier'
    var today = dayStart(nowMs)
    if (t >= today) return 'today'
    var yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    if (t >= yesterday.getTime()) return 'yesterday'
    var week = new Date(today)
    var offset = (week.getDay() + 6) % 7
    week.setDate(week.getDate() - offset)
    week.setHours(0, 0, 0, 0)
    if (t >= week.getTime()) return 'week'
    return 'earlier'
  }

  function parseColorMap(raw) {
    if (!raw) return {}
    try {
      var value = JSON.parse(raw)
      if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
      var out = {}
      for (var key in value) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) continue
        if (typeof value[key] === 'string' && value[key] !== '') out[key] = value[key]
      }
      return out
    } catch (_error) {
      return {}
    }
  }

  /** Read the current colors; migrate the key used before the plugin was renamed. */
  function readColorMap() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw !== null) return parseColorMap(raw)
      var legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacyRaw === null) return {}
      var legacy = parseColorMap(legacyRaw)
      writeColorMap(legacy)
      return legacy
    } catch (_error) {
      return {}
    }
  }

  function writeColorMap(map) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch (_error) {
      /* storage unavailable: colors remain in memory for this page only */
    }
  }

  function isColorValue(value) {
    var text = String(value === undefined || value === null ? '' : value).trim()
    if (text === '') return false
    try {
      if (typeof window !== 'undefined' && window.CSS && typeof window.CSS.supports === 'function') {
        return window.CSS.supports('color', text)
      }
    } catch (_error) { /* use the DOM probe below */ }
    if (typeof document !== 'undefined') {
      var probe = document.createElement('span')
      probe.style.color = ''
      probe.style.color = text
      return probe.style.color !== ''
    }
    return false
  }

  function findTitleElement(row) {
    var title = row.querySelector('[class*="_title"]')
    if (title) return title
    var projectText = row.querySelector('[class*="_projectText"]')
    if (projectText && projectText.firstElementChild) return projectText.firstElementChild
    return null
  }

  /** Apply persisted workspace colors and separators to the native sidebar DOM. */
  function applyWorkspaceDecorations() {
    if (typeof document === 'undefined') return
    var colors = readColorMap()
    var rows = document.querySelectorAll('[data-row-key^="workspace:"]')
    for (var index = 0; index < rows.length; index++) {
      var row = rows[index]
      var rowKey = row.getAttribute('data-row-key') || ''
      var workspaceId = rowKey.slice('workspace:'.length)
      var color = colors[workspaceId] || ''
      var title = findTitleElement(row)
      if (title) {
        if (color) title.style.color = color
        else title.style.removeProperty('color')
      }
      if (index > 0) {
        row.setAttribute('data-cs-separator', 'true')
        if (color) row.style.setProperty('--cs-ws-line', color)
        else row.style.removeProperty('--cs-ws-line')
      } else {
        row.removeAttribute('data-cs-separator')
        row.style.removeProperty('--cs-ws-line')
      }
    }
  }

  /** Remove the inline styles and attributes owned by this plugin. */
  function clearWorkspaceDecorations() {
    if (typeof document === 'undefined') return
    var rows = document.querySelectorAll('[data-row-key^="workspace:"]')
    for (var index = 0; index < rows.length; index++) {
      var row = rows[index]
      var title = findTitleElement(row)
      if (title) title.style.removeProperty('color')
      row.removeAttribute('data-cs-separator')
      row.style.removeProperty('--cs-ws-line')
    }
  }

  window.__ModuleLoader__.load({
    id: PACKAGE_NAME,
    factory: function (require) {
      var React = require('react')
      var h = React.createElement

      var zh = {
        'activity.today': '今天',
        'activity.yesterday': '昨天',
        'activity.week': '本周',
        'activity.earlier': '更早',
        'activity.label': '最后活动：{bucket}',
        'color.menu': '工作区颜色',
        'color.red': '红',
        'color.orange': '橙',
        'color.green': '绿',
        'color.blue': '蓝',
        'color.violet': '紫',
        'color.gray': '灰',
        'color.custom': '自定义颜色…',
        'color.clear': '清除颜色',
        'color.prompt': '输入 CSS 颜色（例如 #d64545）：',
        'color.invalid': '这个颜色值不可用。',
      }

      var en = {
        'activity.today': 'Today',
        'activity.yesterday': 'Yesterday',
        'activity.week': 'This week',
        'activity.earlier': 'Earlier',
        'activity.label': 'Last activity: {bucket}',
        'color.menu': 'Workspace color',
        'color.red': 'Red',
        'color.orange': 'Orange',
        'color.green': 'Green',
        'color.blue': 'Blue',
        'color.violet': 'Violet',
        'color.gray': 'Gray',
        'color.custom': 'Custom color…',
        'color.clear': 'Clear color',
        'color.prompt': 'Enter a CSS color (for example #d64545):',
        'color.invalid': 'That color value is not usable.',
      }

      var CSS = [
        '.cs-dot-wrap { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; }',
        '.cs-dot { display: inline-block; flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }',
        '.cs-dot[data-tone="today"] { background: var(--dsw-alias-state-success-primary); }',
        '.cs-dot[data-tone="yesterday"] { background: var(--dsw-alias-state-warn-primary); }',
        '.cs-dot[data-tone="week"] { background: var(--dsw-alias-state-business-primary); }',
        '.cs-dot[data-tone="earlier"] { background: var(--dsw-alias-state-idle-primary); }',
        '[data-row-key^="session:"]:has([data-session-schedule-mark]) .cs-dot-wrap { display: none; }',
        '[data-row-key^="workspace:"][data-cs-separator="true"] { position: relative; }',
        '[data-row-key^="workspace:"][data-cs-separator="true"]::before { content: ""; position: absolute; left: 8px; right: 8px; top: 0; height: 1px; border-radius: 1px; background: var(--cs-ws-line, var(--dsw-alias-border-l2)); opacity: 0.9; pointer-events: none; }',
      ].join('\n')

      function useObservable(source) {
        var subscribe = React.useCallback(function (listener) {
          return source.subscribe(listener)
        }, [source])
        var getSnapshot = React.useCallback(function () {
          return source.getSnapshot()
        }, [source])
        return React.useSyncExternalStore(subscribe, getSnapshot)
      }

      function useNow(intervalMs) {
        var state = React.useState(function () { return Date.now() })
        var now = state[0]
        var setNow = state[1]
        React.useEffect(function () {
          var timer = setInterval(function () { setNow(Date.now()) }, intervalMs)
          return function () { clearInterval(timer) }
        }, [intervalMs])
        return now
      }

      function ActivityDot(props) {
        var t = props.t
        var sessions = props.colorfulSessions
        var snap = useObservable(sessions.list)
        var now = useNow(60000)
        var row = snap && snap.byId ? snap.byId[props.sessionId] : null
        if (!row || row.blank || row.archived) return null
        var bucket = activityBucket(row.updatedAt, now)
        var label = t('activity.label', { bucket: t('activity.' + bucket) })
        return h('span', {
          className: 'cs-dot-wrap', title: label, role: 'img', 'aria-label': label,
        }, h('span', { className: 'cs-dot', 'data-tone': bucket }))
      }

      function colorIcon(value) {
        return function ColorDotIcon() {
          return h('svg', {
            width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false',
            style: { color: value },
          }, h('circle', { cx: 8, cy: 8, r: 4, fill: 'currentColor' }))
        }
      }

      function setWorkspaceColor(workspaceId, color) {
        var map = readColorMap()
        if (color) map[workspaceId] = color
        else delete map[workspaceId]
        writeColorMap(map)
        applyWorkspaceDecorations()
      }

      function promptCustomColor(workspaceId, current, t) {
        var raw = window.prompt(t('color.prompt'), current || '')
        if (raw === null) return
        var value = String(raw).trim()
        if (value === '') {
          setWorkspaceColor(workspaceId, '')
          return
        }
        if (!isColorValue(value)) {
          window.alert(t('color.invalid'))
          return
        }
        setWorkspaceColor(workspaceId, value)
      }

      function buildColorMenuItems(workspaceId, t) {
        var current = readColorMap()[workspaceId] || ''
        var actions = []
        for (var index = 0; index < PALETTE.length; index++) {
          (function (entry) {
            var checked = current === entry.value
            actions.push({
              id: 'color.' + entry.id,
              label: t('color.' + entry.id) + (checked ? ' ✓' : ''),
              icon: { key: 'colorful-sidebar.color.' + entry.id },
              run: function () { setWorkspaceColor(workspaceId, entry.value) },
            })
          })(PALETTE[index])
        }
        actions.push({
          id: 'color.custom',
          label: t('color.custom'),
          separatorBefore: true,
          run: function () { promptCustomColor(workspaceId, current, t) },
        })
        if (current !== '') {
          actions.push({
            id: 'color.clear',
            label: t('color.clear'),
            run: function () { setWorkspaceColor(workspaceId, '') },
          })
        }
        return actions
      }

      return {
        inject: ['slots', 'locale', 'contextMenus', 'sessions'],
        apply: function (ctx) {
          var t = ctx.locale.bind(NS)

          ctx.effect(function () {
            return ctx.locale.register(NS, { zh: zh, en: en })
          }, 'colorful-sidebar: dictionaries')

          ctx.effect(function () {
            var element = document.createElement('style')
            element.setAttribute('data-colorful-sidebar-style', '')
            element.textContent = CSS
            document.head.appendChild(element)
            return function () {
              if (element.parentNode) element.parentNode.removeChild(element)
            }
          }, 'colorful-sidebar: styles')

          ctx.effect(function () {
            var frame = 0
            function apply() {
              frame = 0
              applyWorkspaceDecorations()
            }
            function schedule() {
              if (frame !== 0) return
              frame = window.requestAnimationFrame(apply)
            }
            var observer = new MutationObserver(schedule)
            observer.observe(document.body, {
              childList: true, subtree: true, attributes: true, attributeFilter: ['data-row-key'],
            })
            function onStorage(event) {
              if (event.key === STORAGE_KEY || event.key === null) schedule()
            }
            window.addEventListener('storage', onStorage)
            applyWorkspaceDecorations()
            return function () {
              observer.disconnect()
              window.removeEventListener('storage', onStorage)
              if (frame !== 0) window.cancelAnimationFrame(frame)
              clearWorkspaceDecorations()
            }
          }, 'colorful-sidebar: workspace decoration')

          ctx.slots.inject('sidebar.session.row.leading', function () {
            return ctx.slots.register({
              name: 'sidebar.session.row.leading',
              id: 'colorful-sidebar-activity',
              order: 10,
              locale: NS,
              inject: function () { return { colorfulSessions: ctx.sessions } },
            }, ActivityDot)
          })

          for (var paletteIndex = 0; paletteIndex < PALETTE.length; paletteIndex++) {
            (function (entry) {
              ctx.slots.inject('contextMenu.icon', function () {
                return ctx.slots.register({
                  name: 'contextMenu.icon',
                  key: 'colorful-sidebar.color.' + entry.id,
                }, colorIcon(entry.value))
              })
            })(PALETTE[paletteIndex])
          }

          ctx.effect(function () {
            return ctx.contextMenus.register({
              id: 'colorful-sidebar.workspace-colors',
              target: 'workspace',
              order: 120,
              resolve: function (target) {
                if (!target || typeof target.workspaceId !== 'string' || target.workspaceId === '') return []
                return [{
                  id: 'setColor',
                  label: t('color.menu'),
                  children: buildColorMenuItems(target.workspaceId, t),
                }]
              },
            })
          }, 'colorful-sidebar: workspace color menu')
        },
      }
    },
  })
})()
