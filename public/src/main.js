import '@phosphor-icons/web/regular';
import './style.css';

const httpInput = document.querySelector('#http-url');
const httpFeedback = document.querySelector('#http-feedback');
const magnetInput = document.querySelector('#magnet-url');
const magnetFeedback = document.querySelector('#magnet-feedback');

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

document.querySelector('#http-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const url = readHttpUrl(httpInput.value);
  if (!url) {
    updateFeedback(httpInput, httpFeedback, '请输入有效的 HTTP 或 HTTPS 文件链接。', true);
    httpInput.focus();
    return;
  }
  activateLink(url, true);
  recordDownload('HTTP 下载');
  updateFeedback(httpInput, httpFeedback, '请在浏览器中查看文件或下载进度。');
});

function getMagnetUrl() {
  const url = readMagnetUrl(magnetInput.value);
  if (!url) {
    updateFeedback(magnetInput, magnetFeedback, '请输入包含有效文件哈希的磁力链接。', true);
    magnetInput.focus();
  }
  return url;
}

document.querySelector('#magnet-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const url = getMagnetUrl();
  if (!url) return;
  activateLink(url);
  recordDownload('磁力链接');
  updateFeedback(magnetInput, magnetFeedback, '若客户端未打开，可复制链接并在客户端中添加。');
});

document.querySelector('#copy').addEventListener('click', async () => {
  const url = getMagnetUrl();
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    updateFeedback(magnetInput, magnetFeedback, '磁力链接已复制。');
  } catch {
    magnetInput.focus();
    magnetInput.select();
    updateFeedback(magnetInput, magnetFeedback, '链接已选中，请使用系统复制快捷键。');
  }
});

httpInput.addEventListener('input', () => updateFeedback(httpInput, httpFeedback));
magnetInput.addEventListener('input', () => updateFeedback(magnetInput, magnetFeedback));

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
const locationLabel = document.querySelector('#location-label');

function renderPage() {
  const page = window.location.hash === '#cloud' ? 'cloud' : 'downloads';
  for (const link of links) {
    const selected = link.dataset.page === page;
    document.getElementById(link.dataset.page).hidden = !selected;
    if (selected) {
      link.setAttribute('aria-current', 'page');
      locationLabel.textContent = link.textContent;
      document.title = 'FileTransfer · ' + link.textContent;
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

window.addEventListener('hashchange', renderPage);
document.querySelector('#new-download').addEventListener('click', () => httpInput.focus());
document.querySelector('#login-open').addEventListener('click', () => {
  document.querySelector('#login-dialog').showModal();
});

renderPage();
renderHistory();
