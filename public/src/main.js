import '@phosphor-icons/web/regular';
import './style.css';

function updateFeedback(input, feedback, message = '', error = false) {
  if (error) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  feedback.classList.toggle('error', error);
  feedback.textContent = message;
}

function readHttpUrl(value) {
  const link = value.trim();
  if (!/^https?:\/\//i.test(link)) return;
  try {
    const url = new URL(link);
    if (!url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

function readMagnetUrl(value) {
  const link = value.trim();
  if (!/^magnet:\?/i.test(link) || /\s/.test(link)) return;
  const topics = new URLSearchParams(link.slice('magnet:?'.length)).getAll('xt');
  const hasTorrentHash = topics.some((topic) => (
    /^urn:btih:(?:[a-f0-9]{40}|[a-z2-7]{32})$/i.test(topic)
    || /^urn:btmh:1220[a-f0-9]{64}$/i.test(topic)
  ));
  if (hasTorrentHash) return link;
}

function activateLink(href, download = false) {
  const link = document.createElement('a');
  link.href = href;
  if (download) {
    link.download = '';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  document.body.append(link);
  link.click();
  link.remove();
}

function bindDownloadForm(id, readUrl, type, invalid, pending, download = false) {
  const form = document.getElementById(id + '-form');
  const input = document.getElementById(id + '-url');
  const feedback = document.getElementById(id + '-feedback');
  input.addEventListener('input', () => updateFeedback(input, feedback));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const url = readUrl(input.value);
    if (!url) {
      updateFeedback(input, feedback, invalid, true);
      input.focus();
      return;
    }
    activateLink(url, download);
    recordDownload(type);
    updateFeedback(input, feedback, pending);
  });
}

bindDownloadForm('http', readHttpUrl, 'HTTP 下载',
  '请输入有效的 HTTP 或 HTTPS 文件链接。', '请在浏览器中查看文件或下载进度。', true);
bindDownloadForm('magnet', readMagnetUrl, '磁力链接',
  '请输入包含有效文件哈希的磁力链接。', '请在 BitTorrent 客户端中查看下载进度。');

const historyTable = document.querySelector('#history-table');
const historyList = document.querySelector('#history-list');
const historyEmpty = document.querySelector('#history-empty');
const historyKey = 'filetransfer-download-history';
const downloadTypes = ['HTTP 下载', '磁力链接'];
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' });
const downloadHistory = loadHistory();

function loadHistory() {
  try {
    const records = JSON.parse(localStorage.getItem(historyKey));
    if (Array.isArray(records)) {
      return records.filter((record) => downloadTypes.includes(record?.type)
        && Number.isFinite(record?.time) && Math.abs(record.time) <= 8.64e15).slice(0, 20);
    }
  } catch {
    // Keep the page usable in browsers that restrict local storage.
  }
  return [];
}

function renderHistory() {
  historyList.replaceChildren();
  historyTable.hidden = downloadHistory.length === 0;
  historyEmpty.hidden = !historyTable.hidden;
  for (const record of downloadHistory) {
    const row = historyList.insertRow();
    row.insertCell().textContent = record.type;
    row.insertCell().textContent = dateFormat.format(record.time);
  }
}

function recordDownload(type) {
  downloadHistory.unshift({ type, time: Date.now() });
  downloadHistory.splice(20);
  try {
    localStorage.setItem(historyKey, JSON.stringify(downloadHistory));
  } catch {
    // This session still shows requests made while the page is open.
  }
  renderHistory();
}

const links = document.querySelectorAll('[data-page]');

function renderPage() {
  const page = window.location.hash === '#cloud' ? 'cloud' : 'downloads';
  for (const link of links) {
    const selected = link.dataset.page === page;
    document.getElementById(link.dataset.page).hidden = !selected;
    if (selected) {
      link.setAttribute('aria-current', 'page');
      document.title = 'FileTransfer · ' + link.textContent;
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

window.addEventListener('hashchange', renderPage);
document.querySelector('#new-download').addEventListener('click', () => document.querySelector('#http-url').focus());
const accountDialog = document.querySelector('#login-dialog');
const loginOpen = document.querySelector('#login-open');
const accountMenu = document.querySelector('#account-menu');
const accountName = document.querySelector('#account-name');
const loginPanel = document.querySelector('#login-panel');
const registerPanel = document.querySelector('#register-panel');
const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');
const registerResult = document.querySelector('#register-result');
const loginResult = document.querySelector('#login-result');
const registerOpen = document.querySelector('#register-open');
const backToLogin = document.querySelector('#back-to-login');

let accountRevision = 0;

function showAccount(username) {
  accountRevision += 1;
  accountName.textContent = username;
  accountName.title = username;
  accountMenu.open = false;
  accountMenu.hidden = !username;
  loginOpen.hidden = Boolean(username);
}

async function restoreAccount() {
  const revision = accountRevision;
  try {
    const response = await fetch('/api/v1/auth/me', { cache: 'no-store' });
    if (!response.ok) return;

    const result = await response.json();
    if (accountRevision === revision && typeof result?.username === 'string' && result.username) {
      showAccount(result.username);
    }
  } catch {
    // The page keeps its current account display if the session check fails.
  }
}

document.querySelector('#logout').addEventListener('click', () => {
  showAccount('');
  loginOpen.focus();
});

document.addEventListener('click', (event) => {
  if (accountMenu.open && !accountMenu.contains(event.target)) accountMenu.open = false;
});

accountMenu.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && accountMenu.open) {
    accountMenu.open = false;
    accountMenu.querySelector('summary').focus();
  }
});

function setPasswordVisibility(button, visible) {
  const input = document.getElementById(button.getAttribute('aria-controls'));
  input.type = visible ? 'text' : 'password';
  button.setAttribute('aria-pressed', String(visible));
  const icon = button.querySelector('i');
  icon.classList.toggle('ph-eye', !visible);
  icon.classList.toggle('ph-eye-slash', visible);
}

function hidePasswords(container) {
  for (const button of container.querySelectorAll('.password-toggle[aria-pressed="true"]')) {
    setPasswordVisibility(button, false);
  }
}

for (const button of accountDialog.querySelectorAll('.password-toggle')) {
  button.addEventListener('click', () => {
    setPasswordVisibility(button, button.getAttribute('aria-pressed') !== 'true');
  });
}

accountDialog.addEventListener('close', () => hidePasswords(accountDialog));

function showAccountPanel(registering) {
  hidePasswords(accountDialog);
  accountDialog.setAttribute('aria-label', registering ? '注册 FileTransfer 账号' : '登录 FileTransfer');
  loginPanel.hidden = registering;
  registerPanel.hidden = !registering;
}

function bindAccountForm(form, feedback, action) {
  const submit = form.querySelector('button[type="submit"]');
  let successTimer;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    clearTimeout(successTimer);
    feedback.classList.remove('is-success');

    const { username, password, confirmPassword } = form.elements;
    const credentials = { username: username.value, password: password.value };
    const error = action.validate?.(credentials, confirmPassword?.value);
    if (error) {
      feedback.classList.add('is-error');
      feedback.textContent = error;
      return;
    }

    submit.disabled = true;
    feedback.classList.remove('is-error');
    feedback.textContent = action.pending;
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      const result = await response.json().catch(() => null);
      const error = typeof result?.error === 'string' ? result.error : '';
      const message = typeof result?.message === 'string' ? result.message : '';
      const succeeded = !error && Boolean(message);
      feedback.classList.toggle('is-error', !succeeded);
      feedback.textContent = error || message || action.invalidResult;
      if (succeeded) {
        form.reset();
        hidePasswords(form);
        showAccount(credentials.username);
        feedback.classList.add('is-success');
        successTimer = setTimeout(() => {
          feedback.classList.remove('is-success');
          feedback.textContent = '';
          if (accountDialog.open && !form.closest('[hidden]')) accountDialog.close();
        }, 1000);
      }
    } catch {
      feedback.classList.add('is-error');
      feedback.textContent = action.connectionError;
    } finally {
      submit.disabled = false;
    }
  });
  return submit;
}

const loginSubmit = bindAccountForm(loginForm, loginResult, {
  pending: '正在验证…',
  invalidResult: '登录服务未返回有效结果',
  connectionError: '无法连接登录服务，请确认 Go 后端已启动。',
});

bindAccountForm(registerForm, registerResult, {
  validate({ username, password }, confirmPassword) {
    if (!username || !password) return '密码或用户名为空';
    if (!confirmPassword) return '请再次输入密码';
    const byteLength = new TextEncoder().encode(password).length;
    if (byteLength < 6) return '密码长度不能小于6';
    if (byteLength > 72) return '密码长度超出限制';
    if (!(/[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password))) {
      return '密码需要包含大小写英文字母和数字';
    }
    if (password !== confirmPassword) return '两次输入的密码不一致';
  },
  pending: '正在注册…',
  invalidResult: '注册服务未返回有效结果',
  connectionError: '无法连接注册服务，请确认 Go 后端已启动。',
});

loginOpen.addEventListener('click', () => {
  if (!loginSubmit.disabled) {
    loginResult.textContent = '';
  }
  showAccountPanel(false);
  accountDialog.showModal();
});

registerOpen.addEventListener('click', () => {
  showAccountPanel(true);
  backToLogin.focus({ preventScroll: true });
});

backToLogin.addEventListener('click', () => {
  showAccountPanel(false);
  registerOpen.focus({ preventScroll: true });
});

renderPage();
renderHistory();
restoreAccount();
