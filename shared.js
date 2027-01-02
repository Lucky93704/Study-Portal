// ==========================================
// SHARED AUTH GUARD & GLOBAL THEME
// ==========================================
(function () {
    const currentScript = document.currentScript;
    const isPublicPage = currentScript && currentScript.hasAttribute('data-no-auth');

    if (!isPublicPage) {
        if (sessionStorage.getItem('isUnlocked') !== 'true' && localStorage.getItem('isUnlocked') !== 'true') {
            window.location.href = 'index.html';
        }
    }

    localStorage.setItem('theme', 'dark');

    const applyTheme = () => {
        if (document.body) {
            document.body.setAttribute('data-theme', 'dark');
        }
    };

    if (document.body) {
        applyTheme();
    } else {
        document.addEventListener('DOMContentLoaded', applyTheme);
    }
})();

// ==========================================
// SHARED FIREBASE CONFIGURATION
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyCAw1Eozvog8hUdZW7THJQBlgze79sCkGk",
    authDomain: "my-site-7fd99.firebaseapp.com",
    projectId: "my-site-7fd99",
    storageBucket: "my-site-7fd99.firebasestorage.app",
    messagingSenderId: "1024490010463",
    appId: "1:1024490010463:web:130447b333eaa7a5f468ea",
    measurementId: "G-WS0G17WRE9"
};

if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = typeof firebase !== 'undefined' ? firebase.firestore() : null;
if (db) {
    db.settings({ experimentalForceLongPolling: true, useFetchStreams: false });
}

// ==========================================
// SHARED COMMON UTILITIES
// ==========================================
function getLocalISOString(date) {
    const offset = date.getTimezoneOffset() * 60000;
    return (new Date(date - offset)).toISOString().split('T')[0];
}

function parseLocalDate(dateStr) {
    if (!dateStr) return new Date(NaN);
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    }
    return new Date(dateStr);
}

function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function hideLoading(delay = 400) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => {
            overlay.style.display = 'none';
        }, delay);
    }
}

function toggleDropdown(event) {
    event.stopPropagation();
    const dropdown = document.getElementById("gotoDropdown");
    if (dropdown) dropdown.classList.toggle("show");
    if (event && event.currentTarget) event.currentTarget.classList.toggle("dropdown-active");
}

window.addEventListener('click', function (event) {
    if (!event.target.closest('.dropdown')) {
        const dropdowns = document.getElementsByClassName("dropdown-content");
        const buttons = document.querySelectorAll(".dropdown .back-btn");

        for (let i = 0; i < dropdowns.length; i++) {
            if (dropdowns[i].classList.contains('show')) {
                dropdowns[i].classList.remove('show');
            }
        }
        buttons.forEach(btn => btn.classList.remove('dropdown-active'));
    }
});

// ==========================================
// SHARED DOUBTS PORTAL ENGINE
// (Used by maths.html, english.html, gk.html, reasoning.html)
// ==========================================
let currentActiveChapter = "";
let _doubtsConfig = null;
let _currentMode = "practice";
let _editingId = null;
let _activeQuestionsArray = [];
let _removeExistingFile = false;
let _allGlobalQuestions = [];
let _errorChartInstance = null;
let _listUnsubscribe = null;
let _isFlashcardMode = false;
let _fcIndex = 0;

const _editIcon = `<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>`;
const _deleteIcon = `<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`;
const _chevronIcon = `<svg class="chevron" viewBox="0 0 24 24"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>`;

const _tagIcons = [
    `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-8 14H7v-2h4v2zm0-4H7v-2h4v2zm0-4H7V7h4v2zm6 8h-4v-2h4v2zm0-4h-4v-2h4v2zm0-4h-4V7h4v2z"/></svg>`,
    `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2.85 11.1l-.85.6V16h-4v-2.3l-.85-.6A4.997 4.997 0 0 1 7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.63-.8 3.16-2.15 4.1z"/></svg>`,
    `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M3 3v18h18V3H3zm14 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>`,
    `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>`,
    `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>`
];

function syncMultiSelect() {
    const select = document.getElementById('q-tag');
    const checkboxes = document.querySelectorAll('#ms-dropdown input[type="checkbox"]');
    let selectedTexts = [];

    checkboxes.forEach(cb => {
        const option = Array.from(select.options).find(opt => opt.value === cb.value);
        if (option) option.selected = cb.checked;
        if (cb.checked) selectedTexts.push(cb.parentNode.innerText.trim());
    });

    document.getElementById('ms-text').innerText = selectedTexts.length > 0 ? selectedTexts.join(', ') : 'Select tags...';
}

document.addEventListener('click', function (event) {
    const wrapper = document.getElementById('ms-wrapper');
    const dropdown = document.getElementById('ms-dropdown');
    if (wrapper && dropdown && !wrapper.contains(event.target)) {
        dropdown.classList.remove('show');
    }
});

let _pendingMathElements = [];

function flushPendingMath() {
    if (!window.MathJax || typeof window.MathJax.typesetPromise !== 'function') return;
    if (_pendingMathElements.length === 0) return;
    const batch = _pendingMathElements.splice(0);
    typesetMath(batch);
}

function typesetMath(elements) {
    const targets = (Array.isArray(elements) ? elements : [elements]).filter(Boolean);
    if (targets.length === 0) return;

    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
        const ready = window.MathJax.startup && window.MathJax.startup.promise
            ? window.MathJax.startup.promise
            : Promise.resolve();
        ready
            .then(() => {
                if (typeof window.MathJax.typesetClear === 'function') {
                    window.MathJax.typesetClear(targets);
                }
                return window.MathJax.typesetPromise(targets);
            })
            .catch((err) => console.log('MathJax error: ', err));
        return;
    }

    targets.forEach(el => {
        if (!_pendingMathElements.includes(el)) _pendingMathElements.push(el);
    });
}

function parseMarkdown(text) {
    if (!text) return '';
    let html = escapeHTML(text);
    const mathBlocks = [];
    // 1. Protect display math ($$...$$, \[...\]), inline \(...\), and LaTeX environments (\begin{...}...\end{...})
    html = html.replace(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\\begin\{([a-zA-Z*]+)\}[\s\S]*?\\end\{\2\})/g, (match) => {
        const idx = mathBlocks.push(match) - 1;
        return `@@MATH_BLOCK_${idx}@@`;
    });
    // 2. Protect inline $...$ math (supports $x^2$ and $ x^2 $, while ignoring escaped \$ and plain "$5 and $10")
    html = html.replace(/(?<!\\)\$(?!\$)((?:\\.|[^$\n])+?)(?<!\\)\$(?!\$)/g, (match, inner) => {
        const hasMathChars = /[\\^_{}=+\-/<>]|&lt;|&gt;|&amp;|\w\s+\*\s+\w/.test(inner);
        const tight = !/^\s|\s$/.test(inner);
        if (!tight && !hasMathChars) return match;
        if (/^\d/.test(inner) && /\s$/.test(inner)) return match;
        const idx = mathBlocks.push(match) - 1;
        return `@@MATH_BLOCK_${idx}@@`;
    });
    html = html.replace(/\n/g, '<br>');
    html = html.replace(/\*\*([^\s*](?:[\s\S]*?[^\s*])?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^\s*](?:[^*]*[^\s*])?)\*/g, '<em>$1</em>');
    html = html.replace(/__([^\s_](?:[\s\S]*?[^\s_])?)__/g, '<u>$1</u>');
    html = html.replace(/==([^\s=](?:[\s\S]*?[^\s=])?)==/g, '<mark>$1</mark>');
    html = html.replace(/@@MATH_BLOCK_(\d+)@@/g, (_, idx) => mathBlocks[Number(idx)]);
    return html;
}

function initDoubtsPortal(config) {
    _doubtsConfig = config;
    window.onload = function () {
        renderChapterGrid({});
        if (!db) {
            const grid = document.getElementById('chapter-grid');
            if (grid) {
                grid.innerHTML = '<p style="text-align:center; color:var(--error); grid-column:1/-1;">Database connection unavailable. Please refresh.</p>';
            }
            return;
        }
        db.collection(_doubtsConfig.collection).onSnapshot((snapshot) => {
            const counts = {};
            const tagCounts = {};
            _doubtsConfig.tags.forEach(t => { tagCounts[t.key] = 0; });
            _allGlobalQuestions = [];

            snapshot.forEach(doc => {
                const data = doc.data();
                const chap = data.chapter;
                counts[chap] = (counts[chap] || 0) + 1;

                const tags = Array.isArray(data.tag) ? data.tag : (data.tag ? [data.tag] : []);
                tags.forEach(t => {
                    if (t && tagCounts[t] !== undefined) {
                        tagCounts[t]++;
                    }
                });

                _allGlobalQuestions.push({ id: doc.id, ...data });
            });

            renderChapterGrid(counts);
            renderErrorChart(tagCounts);
            handleGlobalSearch();
        }, (error) => {
            console.error("Error loading doubts:", error);
            const grid = document.getElementById('chapter-grid');
            if (grid) {
                grid.innerHTML = '<p style="text-align:center; color:var(--error); grid-column:1/-1;">Failed to load doubts. Please check your connection and permissions.</p>';
            }
        });
    };
}

function renderChapterGrid(countsMap) {
    const grid = document.getElementById('chapter-grid');
    grid.innerHTML = '';

    _doubtsConfig.chaptersList.forEach(chapter => {
        const count = countsMap[chapter] || 0;
        let heatClass = "";
        let badgeClass = "";

        if (count >= 16) { heatClass = "heat-high"; badgeClass = "heat-high"; }
        else if (count >= 6) { heatClass = "heat-med"; badgeClass = "heat-med"; }
        else if (count >= 1) { heatClass = "heat-low"; badgeClass = "heat-low"; }

        const badgeHTML = count > 0 ? `<span class="count-badge ${badgeClass}">${count}</span>` : "";

        const card = document.createElement('div');
        card.className = `chapter-card ${heatClass}`;
        card.onclick = () => showModeSelection(chapter);
        card.innerHTML = `<h3>${escapeHTML(chapter)}</h3> ${badgeHTML}`;

        grid.appendChild(card);
    });
}

function renderErrorChart(tagCounts) {
    const chartCanvas = document.getElementById('errorChart');
    if (!chartCanvas) return;
    const ctx = chartCanvas.getContext('2d');
    const labels = _doubtsConfig.tags.map(t => t.chartLabel);
    const data = _doubtsConfig.tags.map(t => tagCounts[t.key]);
    const bgColors = ['#fca5a5', '#a5b4fc', '#fde047', '#d8b4fe', '#fdba74'];

    const textColor = (document.body && getComputedStyle(document.body).getPropertyValue('--text').trim()) || '#f8fafc';

    if (_errorChartInstance) {
        _errorChartInstance.data.datasets[0].data = data;
        _errorChartInstance.options.plugins.legend.labels.color = textColor;
        _errorChartInstance.update();
    } else {
        _errorChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: bgColors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { color: textColor, font: { family: "'Segoe UI', sans-serif" } } }
                }
            }
        });
    }
}

function getContextBadgeHTML(chapter, topic, subtopic) {
    if (!topic && !subtopic) return "";
    let text = `📖 ${escapeHTML(topic || 'No Topic')}`;
    if (subtopic) text += ` › ${escapeHTML(subtopic)}`;
    return `<span class="tag-badge context-badge">${text}</span>`;
}

function getStatusBadgeHTML(status) {
    if (!status) return "";
    const safeStatus = escapeHTML(status);
    let icon = status === 'Unattempted'
        ? `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>`
        : `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`;

    return `<span class="tag-badge status-${safeStatus}">${icon} ${safeStatus}</span>`;
}

function _buildFileHTML(item) {
    if (!item.fileData) return "";
    if (item.fileType && item.fileType.includes("image")) {
        if (typeof item.fileData === 'string' && item.fileData.startsWith('data:image/')) {
            return `<img src="${escapeHTML(item.fileData)}" class="attachment-preview">`;
        }
        return "";
    }
    return `<button onclick="viewPDF('${escapeHTML(item.id)}')" class="pdf-badge" style="background: var(--primary); border: none; cursor: pointer; font-family: inherit;"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg> View PDF</button>`;
}

function handleGlobalSearch() {
    const query = document.getElementById('global-search').value.toLowerCase().trim();
    const resultsContainer = document.getElementById('global-search-results');
    const gridContainer = document.getElementById('chapter-grid');

    if (!query) {
        resultsContainer.style.display = 'none';
        gridContainer.style.display = 'grid';
        return;
    }

    resultsContainer.style.display = 'block';
    gridContainer.style.display = 'none';
    resultsContainer.innerHTML = '';

    const filtered = _allGlobalQuestions.filter(q => {
        const qText = (q.q || "").toLowerCase();
        const mText = (q.m || "").toLowerCase();
        const sText = (q.s || "").toLowerCase();
        if (_doubtsConfig.hasTopicSubtopic) {
            const tText = (q.topic || "").toLowerCase();
            const subText = (q.subtopic || "").toLowerCase();
            return qText.includes(query) || mText.includes(query) || sText.includes(query) || tText.includes(query) || subText.includes(query);
        }
        return qText.includes(query) || mText.includes(query) || sText.includes(query);
    });

    if (filtered.length === 0) {
        resultsContainer.innerHTML = '<p style="text-align:center; opacity:0.6;">No matching doubts found.</p>';
        return;
    }

    filtered.forEach(item => {
        const div = document.createElement('div');
        div.className = 'question-item';
        div.id = `q-search-${item.id}`;

        const fileHTML = _buildFileHTML(item);
        const qTextHTML = item.q ? parseMarkdown(item.q) : "<i>No question text (View attached file)</i>";
        const tagHTML = getTagHTML(item.tag);
        const statusHTML = getStatusBadgeHTML(item.status);

        let extraBadges = "";
        if (_doubtsConfig.hasTopicSubtopic) {
            const contextHTML = getContextBadgeHTML(item.chapter, item.topic, item.subtopic);
            const modeHTML = `<span class="tag-badge context-badge">🎯 ${item.mode === 'mock' ? 'Mock Test' : 'Practice'}</span>`;
            extraBadges = `${contextHTML} ${modeHTML}`;
        } else {
            const classBadge = _doubtsConfig.hasStudentClass && item.studentClass
                ? `<span class="tag-badge" style="background:var(--border); color:var(--text); margin-left: 10px;">Class: ${escapeHTML(item.studentClass)}</span>`
                : '';
            const contextBadge = `<span class="tag-badge" style="background:var(--border); color:var(--text); margin-left: 10px;">${escapeHTML(item.chapter)} (${item.mode === 'mock' ? 'Mock Test' : 'Practice'})</span>`;
            extraBadges = `${classBadge} ${contextBadge}`;
        }

        div.innerHTML = `
            <div style="display:flex; align-items:center; flex-wrap:wrap; margin-bottom: 5px;">${tagHTML} ${statusHTML} ${extraBadges}</div>
            <div class="question-header">
                <div class="q-title-row" onclick="toggleSearchDetails('${escapeHTML(item.id)}')">
                    ${_chevronIcon}
                    <h4>${qTextHTML}</h4>
                </div>
            </div>
            
            <div class="question-details">
                ${fileHTML}
                <p class="mistake"><strong>Mistake:</strong> ${item.m ? parseMarkdown(item.m) : ''}</p>
                <p class="solution"><strong>${_doubtsConfig.solutionLabel}:</strong> ${item.s ? parseMarkdown(item.s) : ''}</p>
            </div>
        `;
        resultsContainer.appendChild(div);
    });

    typesetMath(resultsContainer);
}

function toggleSearchDetails(id) {
    const item = document.getElementById(`q-search-${id}`);
    if (!item) return;
    const isExpanded = item.classList.toggle('expanded');
    if (isExpanded) {
        const details = item.querySelector('.question-details');
        if (details) typesetMath(details);
    }
}

function hideAllViews() {
    document.getElementById('chapter-view').style.display = 'none';
    document.getElementById('mode-view').style.display = 'none';
    document.getElementById('question-view').style.display = 'none';
    _isFlashcardMode = false;
    _fcIndex = 0;
    const fcBtn = document.getElementById('toggle-flashcard-btn');
    if (fcBtn) {
        fcBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16" stroke="currentColor" stroke-width="2"/></svg> Flashcards`;
        fcBtn.style.background = "transparent";
        fcBtn.style.color = "var(--primary)";
    }
}

function showChapters() {
    hideAllViews();
    document.getElementById('chapter-view').style.display = 'block';
    if (_listUnsubscribe) { _listUnsubscribe(); _listUnsubscribe = null; }
    window.scrollTo(0, 0);
}

function showModeSelection(chapterName) {
    currentActiveChapter = chapterName;
    hideAllViews();
    document.getElementById('mode-view').style.display = 'block';
    document.getElementById('mode-chapter-title').innerText = chapterName;
    if (_listUnsubscribe) { _listUnsubscribe(); _listUnsubscribe = null; }
    window.scrollTo(0, 0);
}

function openQuestionsList(mode) {
    _currentMode = mode;
    if (_listUnsubscribe) { _listUnsubscribe(); _listUnsubscribe = null; }
    hideAllViews();
    document.getElementById('question-view').style.display = 'block';
    document.getElementById('questions-container').style.display = 'block';
    document.getElementById('flashcard-container').style.display = 'none';

    const modeTitle = mode === 'mock' ? 'Mock Test' : 'Practice';
    document.getElementById('current-chapter-title').innerText = `${currentActiveChapter} - ${modeTitle}`;

    const container = document.getElementById('questions-container');
    if (!db) {
        container.innerHTML = '<p style="text-align:center; color:var(--error);">Database connection unavailable.</p>';
        return;
    }
    container.innerHTML = '<p style="text-align:center; opacity:0.6;"><span class="spinner" style="border-top-color: var(--primary);"></span> Loading doubts...</p>';

    _listUnsubscribe = db.collection(_doubtsConfig.collection)
        .where("chapter", "==", currentActiveChapter)
        .orderBy("timestamp", "desc")
        .onSnapshot((snapshot) => {
            _activeQuestionsArray = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                const docMode = data.mode || 'practice';
                if (docMode === _currentMode) {
                    _activeQuestionsArray.push({ id: doc.id, ...data });
                }
            });

            if (_isFlashcardMode) {
                renderFlashcard();
            } else {
                renderQuestions();
            }
        }, (error) => {
            console.error("Error fetching data:", error);
            container.innerHTML = '<p style="text-align:center; color:var(--error);">Error loading questions.</p>';
        });

    window.scrollTo(0, 0);
}

function toggleDetails(id) {
    const item = document.getElementById(`q-item-${id}`);
    if (!item) return;
    const isExpanded = item.classList.toggle('expanded');
    if (isExpanded) {
        const details = item.querySelector('.question-details');
        if (details) typesetMath(details);
    }
}

function getTagHTML(tag) {
    if (!tag || tag.length === 0 || (Array.isArray(tag) && tag.length === 1 && tag[0] === "")) return "";

    const tagsArray = Array.isArray(tag) ? tag : [tag];
    let htmlStr = "";

    tagsArray.forEach(t => {
        if (!t) return;
        const idx = _doubtsConfig.tags.findIndex(item => item.key === t);
        const label = idx !== -1 ? _doubtsConfig.tags[idx].badgeLabel : escapeHTML(t);
        const icon = idx !== -1 ? (_tagIcons[idx] || "") : "";
        htmlStr += `<span class="tag-badge tag-${escapeHTML(t)}">${icon} ${label}</span>`;
    });

    return _doubtsConfig.hasTopicSubtopic ? htmlStr : (htmlStr + (htmlStr ? ` ` : ""));
}

function renderQuestions() {
    const container = document.getElementById('questions-container');
    container.innerHTML = '';

    if (_activeQuestionsArray.length === 0) {
        container.innerHTML = '<p style="text-align:center; opacity:0.6;">No doubts added here yet.</p>';
        return;
    }

    _activeQuestionsArray.forEach(item => {
        const div = document.createElement('div');
        div.className = 'question-item';
        div.id = `q-item-${item.id}`;

        const fileHTML = _buildFileHTML(item);
        const qTextHTML = item.q ? parseMarkdown(item.q) : "<i>No question text (View attached file)</i>";
        const tagHTML = getTagHTML(item.tag);
        const statusHTML = getStatusBadgeHTML(item.status);

        let badgeRowHTML = "";
        if (_doubtsConfig.hasTopicSubtopic) {
            const contextHTML = getContextBadgeHTML(item.chapter, item.topic, item.subtopic);
            badgeRowHTML = `<div style="display:flex; align-items:center; flex-wrap:wrap; margin-bottom: 5px;">${tagHTML} ${statusHTML} ${contextHTML}</div>`;
        } else {
            const classBadge = _doubtsConfig.hasStudentClass && item.studentClass
                ? `<span class="tag-badge" style="background:var(--border); color:var(--text); margin-left: 5px;">Class: ${escapeHTML(item.studentClass)}</span>`
                : '';
            badgeRowHTML = `<div style="margin-bottom: 5px;">${tagHTML} ${statusHTML} ${classBadge}</div>`;
        }

        div.innerHTML = `
            ${badgeRowHTML}
            <div class="question-header">
                <div class="q-title-row" onclick="toggleDetails('${item.id}')">
                    ${_chevronIcon}
                    <h4>${qTextHTML}</h4>
                </div>
                <div class="action-btns">
                    <button class="icon-btn edit" onclick="editQuestion('${item.id}')" title="Edit">${_editIcon}</button>
                    <button class="icon-btn delete" onclick="deleteQuestion('${item.id}')" title="Delete">${_deleteIcon}</button>
                </div>
            </div>
            
            <div class="question-details">
                ${fileHTML}
                <p class="mistake"><strong>Mistake:</strong> ${item.m ? parseMarkdown(item.m) : ''}</p>
                <p class="solution"><strong>${_doubtsConfig.solutionLabel}:</strong> ${item.s ? parseMarkdown(item.s) : ''}</p>
            </div>
        `;
        container.appendChild(div);
    });

    typesetMath(container);
}

function toggleFlashcardMode() {
    _isFlashcardMode = !_isFlashcardMode;
    const btn = document.getElementById('toggle-flashcard-btn');
    const listCont = document.getElementById('questions-container');
    const fcCont = document.getElementById('flashcard-container');

    if (_isFlashcardMode) {
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg> List View`;
        btn.style.background = "var(--primary)";
        btn.style.color = "white";
        listCont.style.display = "none";
        fcCont.style.display = "block";
        _fcIndex = 0;
        renderFlashcard();
    } else {
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16" stroke="currentColor" stroke-width="2"/></svg> Flashcards`;
        btn.style.background = "transparent";
        btn.style.color = "var(--primary)";
        listCont.style.display = "block";
        fcCont.style.display = "none";
        renderQuestions();
    }
}

function renderFlashcard() {
    const card = document.getElementById('fc-card');
    const prevBtn = document.getElementById('fc-prev');
    const nextBtn = document.getElementById('fc-next');
    const counter = document.getElementById('fc-counter');

    if (_activeQuestionsArray.length === 0) {
        card.innerHTML = `<p style="opacity:0.6;">No questions to review.</p>`;
        prevBtn.disabled = true; nextBtn.disabled = true; counter.innerText = "0 / 0";
        return;
    }

    const item = _activeQuestionsArray[_fcIndex];
    counter.innerText = `${_fcIndex + 1} / ${_activeQuestionsArray.length}`;

    prevBtn.disabled = _fcIndex === 0;
    nextBtn.disabled = _fcIndex === _activeQuestionsArray.length - 1;

    const fileHTML = _buildFileHTML(item);
    const qTextHTML = item.q ? parseMarkdown(item.q) : "<i>No question text (Reveal to view attachment)</i>";
    const tagHTML = getTagHTML(item.tag);
    const statusHTML = getStatusBadgeHTML(item.status);

    let headerRowHTML = "";
    if (_doubtsConfig.hasTopicSubtopic) {
        const contextHTML = getContextBadgeHTML(item.chapter, item.topic, item.subtopic);
        headerRowHTML = `<div style="display:flex; align-items:center; flex-wrap:wrap; margin-bottom: 20px; justify-content:center;">${tagHTML} ${statusHTML} ${contextHTML}</div>`;
    } else {
        const classBadge = _doubtsConfig.hasStudentClass && item.studentClass
            ? `<span class="tag-badge" style="background:var(--border); color:var(--text); margin-left: 5px;">Class: ${escapeHTML(item.studentClass)}</span>`
            : '';
        headerRowHTML = `<div style="margin-bottom: 15px;">${tagHTML} ${statusHTML} ${classBadge}</div>`;
    }

    card.innerHTML = `
        ${headerRowHTML}
        <div class="fc-question">${qTextHTML}</div>
        
        <button class="fc-reveal-btn btn-icon" onclick="revealFlashcard()">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
            Reveal Answer
        </button>
        
        <div class="fc-details" id="fc-details-block">
            ${fileHTML}
            <p class="mistake"><strong>Your Mistake:</strong><br> ${item.m ? parseMarkdown(item.m) : 'N/A'}</p>
            <p class="solution"><strong>${_doubtsConfig.fcSolutionLabel}:</strong><br> ${item.s ? parseMarkdown(item.s) : 'N/A'}</p>
        </div>
    `;

    typesetMath(card);
}

function revealFlashcard() {
    document.querySelector('.fc-reveal-btn').style.display = 'none';
    const detailsBlock = document.getElementById('fc-details-block');
    detailsBlock.style.display = 'block';
    typesetMath(detailsBlock);
}

function nextFlashcard() {
    if (_fcIndex < _activeQuestionsArray.length - 1) {
        _fcIndex++; renderFlashcard();
    }
}

function prevFlashcard() {
    if (_fcIndex > 0) {
        _fcIndex--; renderFlashcard();
    }
}

function deleteQuestion(id) {
    if (confirm("Are you sure you want to delete this doubt?")) {
        db.collection(_doubtsConfig.collection).doc(id).delete()
            .catch(() => alert("Failed to delete."));
    }
}

function flagFileRemoval() {
    if (confirm("Are you sure you want to remove this attachment?")) {
        _removeExistingFile = true;
        document.getElementById('existing-file-container').style.display = 'none';
        document.getElementById('file-edit-hint').style.display = 'none';
        document.getElementById('remove-file-msg').style.display = 'block';
        document.getElementById('q-file').value = '';
    }
}

function editQuestion(id) {
    const item = _activeQuestionsArray.find(q => q.id === id);
    if (!item) return;

    _editingId = id;
    document.getElementById('modal-title').innerText = "Edit Doubt";

    const selectElement = document.getElementById('q-tag');
    const tagsToSelect = Array.isArray(item.tag) ? item.tag : (item.tag ? [item.tag] : []);
    Array.from(selectElement.options).forEach(opt => {
        opt.selected = tagsToSelect.includes(opt.value);
    });

    const checkboxes = document.querySelectorAll('#ms-dropdown input[type="checkbox"]');
    if (checkboxes) {
        checkboxes.forEach(cb => cb.checked = tagsToSelect.includes(cb.value));
        syncMultiSelect();
    }

    if (_doubtsConfig.hasTopicSubtopic) {
        document.getElementById('q-topic').value = item.topic || '';
        document.getElementById('q-subtopic').value = item.subtopic || '';
    }
    if (_doubtsConfig.hasStudentClass) {
        document.getElementById('q-class').value = item.studentClass || '';
    }

    document.getElementById('q-status').value = item.status || '';
    document.getElementById('q-text').value = item.q || '';
    document.getElementById('m-text').value = item.m || '';
    document.getElementById('s-text').value = item.s || '';

    _removeExistingFile = false;
    document.getElementById('remove-file-msg').style.display = 'none';

    if (item.fileData) {
        document.getElementById('file-edit-hint').style.display = 'block';
        document.getElementById('existing-file-container').style.display = 'flex';
    } else {
        document.getElementById('file-edit-hint').style.display = 'none';
        document.getElementById('existing-file-container').style.display = 'none';
    }

    const saveBtn = document.getElementById('save-btn');
    saveBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/></svg> Update`;
    document.getElementById('add-modal').style.display = 'flex';
}

function openModal() {
    _editingId = null;
    clearForm();
    document.getElementById('modal-title').innerText = "Add New Doubt";

    _removeExistingFile = false;
    document.getElementById('file-edit-hint').style.display = 'none';
    document.getElementById('existing-file-container').style.display = 'none';
    document.getElementById('remove-file-msg').style.display = 'none';

    document.getElementById('add-modal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('add-modal').style.display = 'none';
    _editingId = null;
    clearForm();
}

function clearForm() {
    document.getElementById('q-status').value = '';
    if (_doubtsConfig.hasStudentClass) {
        document.getElementById('q-class').value = '';
    }
    if (_doubtsConfig.hasTopicSubtopic) {
        document.getElementById('q-topic').value = '';
        document.getElementById('q-subtopic').value = '';
    }
    document.getElementById('q-tag').selectedIndex = -1;

    const checkboxes = document.querySelectorAll('#ms-dropdown input[type="checkbox"]');
    if (checkboxes) checkboxes.forEach(cb => cb.checked = false);
    if (document.getElementById('ms-text')) document.getElementById('ms-text').innerText = 'Select tags...';

    const qInput = document.getElementById('q-text');
    const fileInput = document.getElementById('q-file');
    qInput.classList.remove('input-error');
    fileInput.classList.remove('input-error');

    qInput.value = '';
    document.getElementById('m-text').value = '';
    document.getElementById('s-text').value = '';
    fileInput.value = '';
    document.getElementById('upload-progress-container').style.display = 'none';
    document.getElementById('upload-progress-bar').style.width = '0%';

    _removeExistingFile = false;
    document.getElementById('existing-file-container').style.display = 'none';
    document.getElementById('remove-file-msg').style.display = 'none';

    resetButtons();
}

async function saveQuestion() {
    const qInput = document.getElementById('q-text');
    const fileInput = document.getElementById('q-file');

    qInput.classList.remove('input-error');
    fileInput.classList.remove('input-error');

    const status = document.getElementById('q-status').value;
    const selectElement = document.getElementById('q-tag');
    const tag = Array.from(selectElement.selectedOptions).map(opt => opt.value).filter(val => val !== "");

    const q = qInput.value.trim();
    const m = document.getElementById('m-text').value.trim();
    const s = document.getElementById('s-text').value.trim();
    const saveBtn = document.getElementById('save-btn');

    const existingItem = _editingId ? _activeQuestionsArray.find(item => item.id === _editingId) : null;
    const willHaveExistingFile = Boolean(existingItem && existingItem.fileData && !_removeExistingFile);

    if (!q && !fileInput.files.length && !willHaveExistingFile) {
        qInput.classList.add('input-error');
        fileInput.classList.add('input-error');

        qInput.addEventListener('input', () => qInput.classList.remove('input-error'), { once: true });
        fileInput.addEventListener('change', () => fileInput.classList.remove('input-error'), { once: true });

        return;
    }

    saveBtn.disabled = true;
    document.getElementById('cancel-btn').disabled = true;
    saveBtn.innerHTML = '<span class="spinner"></span> Saving...';

    const payload = { tag: tag, q: q, m: m, s: s, status: status };
    if (_doubtsConfig.hasStudentClass) {
        payload.studentClass = document.getElementById('q-class').value.trim();
    }
    if (_doubtsConfig.hasTopicSubtopic) {
        payload.topic = document.getElementById('q-topic').value.trim();
        payload.subtopic = document.getElementById('q-subtopic').value.trim();
    }

    if (fileInput.files.length > 0) {
        let file = fileInput.files[0];

        if (file.type.startsWith('image/')) {
            const options = {
                maxSizeMB: 0.25,
                maxWidthOrHeight: 1600,
                useWebWorker: true
            };

            try {
                if (typeof window.imageCompression !== 'function') {
                    throw new Error('Image compression library failed to load.');
                }
                document.getElementById('upload-progress-container').style.display = 'block';
                document.getElementById('upload-progress-bar').style.width = '30%';
                file = await window.imageCompression(file, options);
            } catch (error) {
                console.error("Compression failed:", error);
                alert("Could not process the image. Please try another one.");
                document.getElementById('upload-progress-container').style.display = 'none';
                document.getElementById('upload-progress-bar').style.width = '0%';
                resetButtons();
                return;
            }
        } else if (file.size > 700000) {
            alert("PDF is too large! Because files are stored in Firestore (1 MB document limit with base64 overhead), please keep PDFs under 700 KB.");
            resetButtons();
            return;
        }

        const reader = new FileReader();
        document.getElementById('upload-progress-container').style.display = 'block';
        const progressBar = document.getElementById('upload-progress-bar');

        reader.onprogress = (e) => {
            if (e.lengthComputable) {
                const percent = file.type.startsWith('image/')
                    ? 30 + Math.round((e.loaded / e.total) * 70)
                    : Math.round((e.loaded / e.total) * 100);
                progressBar.style.width = percent + '%';
            }
        };

        reader.onerror = () => {
            console.error("FileReader error:", reader.error);
            alert("Could not read the selected file. Please try again.");
            document.getElementById('upload-progress-container').style.display = 'none';
            progressBar.style.width = '0%';
            resetButtons();
        };

        reader.onload = (e) => {
            payload.fileData = e.target.result;
            payload.fileType = file.type;
            processToDatabase(payload);
        };
        reader.readAsDataURL(file);
    } else {
        if (_removeExistingFile) {
            payload.fileData = firebase.firestore.FieldValue.delete();
            payload.fileType = firebase.firestore.FieldValue.delete();
        }
        processToDatabase(payload);
    }
}

function processToDatabase(payload) {
    const handleSaveError = (action, err) => {
        console.error(`${action} failed:`, err);
        document.getElementById('upload-progress-container').style.display = 'none';
        document.getElementById('upload-progress-bar').style.width = '0%';
        alert(`${action} failed. Please check your connection and file size (under 700 KB).`);
        resetButtons();
    };

    if (_editingId) {
        db.collection(_doubtsConfig.collection).doc(_editingId).update(payload)
            .then(() => closeModal())
            .catch((err) => handleSaveError("Update", err));
    } else {
        payload.chapter = currentActiveChapter;
        payload.mode = _currentMode;
        payload.timestamp = firebase.firestore.FieldValue.serverTimestamp();

        db.collection(_doubtsConfig.collection).add(payload)
            .then(() => closeModal())
            .catch((err) => handleSaveError("Save", err));
    }
}

function resetButtons() {
    const saveBtn = document.getElementById('save-btn');
    saveBtn.disabled = false;
    document.getElementById('cancel-btn').disabled = false;

    const icon = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/></svg>`;
    saveBtn.innerHTML = _editingId ? `${icon} Update` : `${icon} Save`;
}

function viewPDF(id) {
    const item = _allGlobalQuestions.find(q => q.id === id) || _activeQuestionsArray.find(q => q.id === id);

    if (!item || !item.fileData || typeof item.fileData !== 'string') return;

    try {
        const parts = item.fileData.split(',');
        const base64Data = parts.length > 1 ? parts[1] : '';
        if (!base64Data) throw new Error('Missing base64 payload');
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);

        window.open(blobUrl, '_blank');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (error) {
        console.error("Error generating PDF:", error);
        alert("Could not open PDF. The file data might be corrupted.");
    }
}
