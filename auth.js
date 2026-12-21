/*
 * 马原研习社 · 本机独立账号
 *
 * 账号和密码摘要只保存在当前浏览器的 localStorage 中，没有服务器、邮箱或手机号。
 * 密码使用 PBKDF2-SHA-256 加随机盐保存；学习数据按账号 ID 分命名空间。
 * 这是同一台设备上的学习记录隔离，不是服务器级安全边界，也无法跨设备同步。
 */
(() => {
  'use strict'

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

  const ACCOUNTS_KEY = 'my3auth.accounts.v1'
  const ACTIVE_KEY = 'my3auth.active.v1'
  const FLASH_KEY = 'my3auth.flash.v1'
  const ITERATIONS = 210000
  const LEGACY = ['banks', 'active', 'history', 'session']
  const enc = new TextEncoder()

  const storage = {
    accounts() {
      try {
        const list = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]')
        return Array.isArray(list) ? list.filter(a => a && a.id && a.login && a.salt && a.hash) : []
      } catch {
        return []
      }
    },
    saveAccounts(list) {
      try {
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
      } catch {
        throw new Error('浏览器本地存储不可用或空间不足，账号未能保存')
      }
    }
  }

  function publicAccount(a) {
    return { id: a.id, username: a.username, createdAt: a.createdAt }
  }

  function current() {
    try {
      const id = localStorage.getItem(ACTIVE_KEY)
      const account = storage.accounts().find(a => a.id === id)
      return account ? publicAccount(account) : null
    } catch {
      return null
    }
  }

  function toB64(bytes) {
    return btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''))
  }

  function fromB64(value) {
    return Uint8Array.from(atob(value), c => c.charCodeAt(0))
  }

  function randomBytes(length) {
    const bytes = new Uint8Array(length)
    crypto.getRandomValues(bytes)
    return bytes
  }

  function randomHex(length) {
    return Array.from(randomBytes(length), b => b.toString(16).padStart(2, '0')).join('')
  }

  async function derive(password, salt, iterations) {
    if (!globalThis.crypto?.subtle) {
      throw new Error('当前浏览器环境不支持本机账号的安全校验，请使用新版浏览器并通过 HTTPS 访问')
    }
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      key,
      256
    )
    return new Uint8Array(bits)
  }

  function sameHash(a, b) {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
    return diff === 0
  }

  function loginKey(value) {
    return String(value || '').normalize('NFKC').trim().toLowerCase()
  }

  function validUsername(raw) {
    const name = String(raw || '').normalize('NFKC').trim()
    const length = [...name].length
    if (length < 2 || length > 20) throw new Error('账号名需要 2–20 个字符')
    if (!/^[\p{L}\p{N}_][\p{L}\p{N}_.-]*$/u.test(name)) {
      throw new Error('账号名只能包含中文、字母、数字、下划线、点和短横线，且需以文字或数字开头')
    }
    return name
  }

  function validPassword(password, confirm) {
    if (typeof password !== 'string' || password.length < 6) throw new Error('密码至少需要 6 位')
    if ([...password].length > 128) throw new Error('密码最多 128 个字符')
    if (password !== password.trim()) throw new Error('密码首尾不能包含空格')
    if (password !== confirm) throw new Error('两次输入的密码不一致')
  }

  async function verifyAccount(account, password) {
    const salt = fromB64(account.salt)
    const actual = await derive(password, salt, account.iterations || ITERATIONS)
    return sameHash(actual, fromB64(account.hash))
  }

  function dataPrefix(id) {
    return `my3u.${id}.`
  }

  function removeAccountKeys(id) {
    const prefix = dataPrefix(id), remove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(prefix)) remove.push(key)
    }
    remove.forEach(key => localStorage.removeItem(key))
  }

  function legacyKeys() {
    return LEGACY.map(name => 'my3' + name).filter(key => localStorage.getItem(key) !== null)
  }

  function migrateLegacy(id) {
    const copied = []
    try {
      for (const name of LEGACY) {
        const oldKey = 'my3' + name, value = localStorage.getItem(oldKey)
        if (value === null) continue
        localStorage.setItem(dataPrefix(id) + name, value)
        copied.push([oldKey, dataPrefix(id) + name])
      }
      copied.forEach(([oldKey]) => localStorage.removeItem(oldKey))
    } catch {
      copied.forEach(([, newKey]) => localStorage.removeItem(newKey))
      throw new Error('升级前的学习记录未能转入账号，请检查浏览器存储空间')
    }
  }

  function setFlash(message) {
    try {
      sessionStorage.setItem(FLASH_KEY, message)
    } catch {
      // 刷新后的欢迎提示不是必要功能。
    }
  }

  function takeFlash() {
    try {
      const message = sessionStorage.getItem(FLASH_KEY)
      sessionStorage.removeItem(FLASH_KEY)
      return message || ''
    } catch {
      return ''
    }
  }

  async function register({ username, password, confirm, claimLegacy = true }) {
    const name = validUsername(username)
    validPassword(password, confirm)
    const accounts = storage.accounts()
    if (accounts.some(a => a.login === loginKey(name))) {
      throw new Error('这个账号名已被本机其他账号使用，请换一个或直接登录')
    }

    const id = randomHex(12)
    const salt = randomBytes(16)
    const hash = await derive(password, salt, ITERATIONS)
    const account = {
      id,
      username: name,
      login: loginKey(name),
      salt: toB64(salt),
      hash: toB64(hash),
      iterations: ITERATIONS,
      createdAt: Date.now(),
      lastLoginAt: Date.now()
    }
    const legacyClaimed = Boolean(claimLegacy && legacyKeys().length)
    storage.saveAccounts([...accounts, account])
    try {
      localStorage.setItem(ACTIVE_KEY, id)
      if (legacyClaimed) migrateLegacy(id)
    } catch (err) {
      try {
        removeAccountKeys(id)
        if (localStorage.getItem(ACTIVE_KEY) === id) localStorage.removeItem(ACTIVE_KEY)
        storage.saveAccounts(accounts)
      } catch {
        // 保留原始错误，让用户知道未能保存。
      }
      throw err
    }
    setFlash(legacyClaimed ? `账号已创建，升级前的学习记录已转入「${name}」` : `账号已创建，欢迎你，${name}`)
    location.reload()
  }

  async function login(rawUsername, password) {
    if (!rawUsername || !password) throw new Error('请输入账号名和密码')
    const accounts = storage.accounts()
    const index = accounts.findIndex(a => a.login === loginKey(rawUsername))
    if (index < 0) throw new Error('账号名或密码不正确')
    const account = accounts[index]
    if (!(await verifyAccount(account, password))) throw new Error('账号名或密码不正确')
    account.lastLoginAt = Date.now()
    storage.saveAccounts(accounts)
    try {
      localStorage.setItem(ACTIVE_KEY, account.id)
    } catch {
      throw new Error('无法保存登录状态，请检查浏览器本地存储')
    }
    setFlash(`欢迎回来，${account.username}`)
    location.reload()
  }

  function logout(message = '已退出登录，学习记录仍独立保存在本机') {
    try {
      localStorage.removeItem(ACTIVE_KEY)
    } catch {
      // 刷新后仍会回到登录页。
    }
    setFlash(message)
    location.reload()
  }

  async function changePassword(oldPassword, newPassword, confirm) {
    const accounts = storage.accounts(), id = localStorage.getItem(ACTIVE_KEY)
    const index = accounts.findIndex(a => a.id === id)
    if (index < 0) throw new Error('当前登录状态已失效，请重新登录')
    const account = accounts[index]
    if (!(await verifyAccount(account, oldPassword))) throw new Error('当前密码不正确')
    validPassword(newPassword, confirm)
    if (newPassword === oldPassword) throw new Error('新密码不能与当前密码相同')
    const salt = randomBytes(16)
    const hash = await derive(newPassword, salt, ITERATIONS)
    accounts[index] = {
      ...account,
      salt: toB64(salt),
      hash: toB64(hash),
      iterations: ITERATIONS,
      passwordChangedAt: Date.now()
    }
    storage.saveAccounts(accounts)
    return true
  }

  async function removeAccount(password) {
    const accounts = storage.accounts(), id = localStorage.getItem(ACTIVE_KEY)
    const account = accounts.find(a => a.id === id)
    if (!account) throw new Error('当前登录状态已失效，请重新登录')
    if (!(await verifyAccount(account, password))) throw new Error('密码不正确，账号未删除')
    storage.saveAccounts(accounts.filter(a => a.id !== id))
    try {
      removeAccountKeys(id)
      localStorage.removeItem(ACTIVE_KEY)
    } catch {
      throw new Error('账号已移除，但部分本地数据未能清理，请在浏览器设置中清除本站数据')
    }
    setFlash(`本机账号「${account.username}」及其学习数据已删除`)
    location.reload()
  }

  // 同一浏览器的其他标签页切换账号后，本页同步刷新，避免继续向旧账号写入。
  window.addEventListener('storage', event => {
    if (event.key === ACTIVE_KEY) location.reload()
  })

  window.MayuanAuth = {
    activeKey: ACTIVE_KEY,
    current,
    register,
    login,
    logout,
    changePassword,
    removeAccount,
    takeFlash
  }

  const gate = document.getElementById('accountGate')
  if (!gate) return

  if (current()) {
    document.body.classList.remove('auth-locked')
    gate.hidden = true
    return
  }

  document.body.classList.add('auth-locked')
  gate.hidden = false

  const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  let accounts = storage.accounts()
  let mode = accounts.length ? 'login' : 'register'
  let notice = takeFlash()
  let busy = false

  function knownAccounts() {
    return accounts
      .slice()
      .sort((a, b) => (b.lastLoginAt || b.createdAt || 0) - (a.lastLoginAt || a.createdAt || 0))
      .slice(0, 3)
  }

  function render() {
    const isLogin = mode === 'login'
    const hasLegacy = Boolean(legacyKeys().length)
    accounts = storage.accounts()
    const known = knownAccounts()
    gate.innerHTML = `
      <section class="auth-shell">
        <header class="auth-top">
          <div class="auth-top-brand"><span class="auth-mini-seal" aria-hidden="true">研</span><span>马原研习社</span></div>
          <span class="auth-top-note">本机独立账号 · 学习数据不上传</span>
        </header>
        <div class="auth-stage">
          <section class="auth-brand" aria-label="马原研习社介绍">
            <p class="auth-kicker"><span aria-hidden="true">★</span> 马克思主义基本原理 · 线上研习</p>
            <div class="auth-title">
              <span class="auth-watermark" aria-hidden="true">真</span>
              <h1 id="authTitle">马原<span>研习社</span></h1>
              <span class="auth-title-seal" aria-hidden="true">求是</span>
            </div>
            <p class="auth-slogan">学而时习之，不亦说乎。</p>
            <p class="auth-lead">把书本读薄，把真理学透。在一次次作答与回望里，让知识真正长在自己身上。</p>
            <blockquote class="auth-quote">
              <span class="auth-quote-mark" aria-hidden="true">“</span>
              <p>问题在于改变世界。</p>
              <cite>—— 马克思《关于费尔巴哈的提纲》</cite>
            </blockquote>
            <div class="auth-facts" aria-label="题库概况">
              <div><b>981</b><span>道课程练习题</span></div>
              <div><b>08</b><span>个章节全覆盖</span></div>
              <div><b>04</b><span>种常考题型</span></div>
            </div>
          </section>
          <section class="auth-card" aria-label="${isLogin ? '登录账号' : '创建账号'}">
            <div class="auth-card-head">
              <span class="auth-overline">${isLogin ? '欢迎回来' : '新同学，你好'}</span>
              <h2>${isLogin ? '登录研习社' : '创建本机账号'}</h2>
              <p>${isLogin ? '输入账号名和密码，回到属于你的学习进度。' : '一个账号，一份独立的学习记录。'}</p>
            </div>
            <div class="auth-tabs" role="tablist" aria-label="账号入口">
              <button type="button" role="tab" aria-selected="${isLogin}" class="${isLogin ? 'active' : ''}" data-auth-mode="login">登录</button>
              <button type="button" role="tab" aria-selected="${!isLogin}" class="${!isLogin ? 'active' : ''}" data-auth-mode="register">创建账号</button>
            </div>
            ${notice ? `<div class="auth-notice" role="status">${esc(notice)}</div>` : ''}
            <form id="authForm" class="auth-form" novalidate>
              <label class="auth-field" for="authUsername">
                <span>账号名</span>
                <div class="auth-input"><input id="authUsername" name="username" type="text" maxlength="20" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="输入账号名" required></div>
              </label>
              ${!isLogin ? '<p class="auth-field-hint">2–20 位，支持中文、字母、数字、下划线、点和短横线</p>' : ''}
              <label class="auth-field" for="authPassword">
                <span>密码</span>
                <div class="auth-input"><input id="authPassword" name="password" type="password" maxlength="128" autocomplete="${isLogin ? 'current-password' : 'new-password'}" placeholder="${isLogin ? '输入密码' : '至少 6 位'}" required><button type="button" class="pw-toggle" data-pw="authPassword" aria-label="显示密码">显示</button></div>
              </label>
              ${!isLogin ? '<label class="auth-field" for="authConfirm"><span>确认密码</span><div class="auth-input"><input id="authConfirm" name="confirm" type="password" maxlength="128" autocomplete="new-password" placeholder="再输入一次密码" required><button type="button" class="pw-toggle" data-pw="authConfirm" aria-label="显示确认密码">显示</button></div></label>' : ''}
              ${!isLogin && hasLegacy ? '<label class="legacy-claim"><input type="checkbox" id="claimLegacy" checked><span>把升级前保存在本机的学习记录转入这个账号</span></label>' : ''}
              <p class="auth-error" id="authError" role="alert" aria-live="assertive"></p>
              <button type="submit" class="auth-submit">${isLogin ? '登录并继续学习' : '创建账号并开始学习'}<span aria-hidden="true">→</span></button>
              ${isLogin ? '<div class="auth-form-foot"><button type="button" class="auth-link" data-auth-forgot>忘记密码？</button><span>记录只保存在这个浏览器</span></div>' : ''}
            </form>
            ${isLogin && known.length ? `<div class="known-accounts"><div class="known-title"><span>本机已有账号</span><small>点击填入账号名</small></div>${known.map(a => `<button type="button" class="known-account" data-auth-fill="${esc(a.username)}"><span class="known-avatar">${esc([...a.username][0] || '学')}</span><span><b>${esc(a.username)}</b><small>上次登录 ${new Date(a.lastLoginAt || a.createdAt).toLocaleDateString('zh-CN')}</small></span><em aria-hidden="true">→</em></button>`).join('')}</div>` : ''}
            ${!isLogin ? '<p class="auth-terms">创建账号即表示你了解：这是保存在本机的学习账号，不绑定手机或邮箱。</p>' : ''}
            <div class="auth-local"><span class="auth-local-icon" aria-hidden="true">独</span><div><b>一人一号，数据独立保存在本机</b><span>请使用只用于本机的密码，不要复用微信、邮箱等重要账号的密码。</span></div></div>
          </section>
        </div>
        <footer class="auth-footer"><span>马原研习社 · 学而时习 · 知行合一</span><span>仅供课程学习交流，答案请以任课教师和教材为准</span></footer>
      </section>`

    const form = document.getElementById('authForm')
    const error = document.getElementById('authError')
    const submit = form.querySelector('.auth-submit')
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (busy) return
      error.textContent = ''
      const username = form.username.value, password = form.password.value
      const confirm = isLogin ? password : form.confirm.value
      busy = true
      submit.disabled = true
      submit.firstChild.textContent = isLogin ? '正在核对账号…' : '正在创建账号…'
      try {
        if (isLogin) await login(username, password)
        else await register({ username, password, confirm, claimLegacy: Boolean(document.getElementById('claimLegacy')?.checked) })
      } catch (err) {
        busy = false
        submit.disabled = false
        submit.firstChild.textContent = isLogin ? '登录并继续学习' : '创建账号并开始学习'
        error.textContent = err?.message || '操作失败，请稍后重试'
      }
    })
    const focusField = isLogin ? form.username : form.username
    focusField.focus({ preventScroll: true })
  }

  gate.addEventListener('click', event => {
    if (busy) return
    const modeButton = event.target.closest('[data-auth-mode]')
    if (modeButton) {
      mode = modeButton.dataset.authMode
      notice = ''
      render()
      return
    }
    const toggle = event.target.closest('[data-pw]')
    if (toggle) {
      const input = document.getElementById(toggle.dataset.pw)
      const show = input.type === 'password'
      input.type = show ? 'text' : 'password'
      toggle.textContent = show ? '隐藏' : '显示'
      toggle.setAttribute('aria-label', show ? '隐藏密码' : '显示密码')
      input.focus({ preventScroll: true })
      return
    }
    const fill = event.target.closest('[data-auth-fill]')
    if (fill) {
      const username = document.getElementById('authUsername'), password = document.getElementById('authPassword')
      username.value = fill.dataset.authFill
      password.focus({ preventScroll: true })
      document.getElementById('authError').textContent = ''
      return
    }
    if (event.target.closest('[data-auth-forgot]')) {
      notice = '本机账号不绑定手机或邮箱，忘记密码后无法找回。如果仍处于登录状态，可以在「我的账号 → 修改密码」中更换；否则只能清除本站数据后重新注册，原学习记录也会一并删除。'
      render()
    }
  })

  render()
})()
