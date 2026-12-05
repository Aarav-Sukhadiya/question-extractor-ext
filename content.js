// Turn non-breaking spaces into normal spaces, drop code line-number gutters,
// and trim trailing whitespace on each line
function cleanText(text) {
    if (!text) return "";
    return stripLineNumbers(text.replace(/ /g, ' '))
        .split('\n')
        .map(line => line.trimEnd())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

// Code blocks show a line-number column, which innerText returns as lines
// "1", "2", "3", ... Remove any run of two or more such lines.
function stripLineNumbers(text) {
    const lines = text.split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim() === '1') {
            let n = 1;
            while (i + n < lines.length && lines[i + n].trim() === String(n + 1)) n++;
            if (n >= 2) {
                i += n - 1;
                continue;
            }
        }
        out.push(lines[i]);
    }
    return out.join('\n');
}

// True if almost every word of `a` also appears in `b`, i.e. they are the same
// text with different line breaks or small extras like line numbers
function isSameText(a, b) {
    const words = t => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    const aWords = words(a);
    if (aWords.length === 0) return true;
    const bWords = new Set(words(b));
    return aWords.filter(w => bWords.has(w)).length / aWords.length >= 0.9;
}

// Markdown for an image. Inline data: images are too large to paste, so they get a note instead.
function imageMarkdown(img) {
    const src = img.currentSrc || img.src || img.getAttribute('src') || '';
    const alt = (img.getAttribute('alt') || '').trim() || 'figure';
    if (!src || src.startsWith('data:')) return `[Image: ${alt}]`;
    return `![${alt}](${src})`;
}

// Visible text of an element as light Markdown: images become image links, code blocks
// are wrapped in ``` fences and inline code in backticks. innerText (which keeps line
// breaks) only works on rendered elements, so marker spans are added to the live page
// and removed straight after reading. Code-block line-number gutters (.code-gutter)
// and other aria-hidden decorations are hidden for the same moment.
function elementToMarkdown(el) {
    if (!el) return "";
    const markers = [];
    const addMarker = (node, position, text, block) => {
        const marker = document.createElement('span');
        if (block) marker.style.display = 'block';
        marker.textContent = text;
        node[position](marker); // position is 'before' or 'after'
        markers.push(marker);
    };
    el.querySelectorAll('img').forEach(img => addMarker(img, 'after', imageMarkdown(img), true));
    el.querySelectorAll('pre').forEach(pre => {
        const block = pre.closest('.code-block') || pre;
        addMarker(block, 'before', '```', true);
        addMarker(block, 'after', '```', true);
    });
    el.querySelectorAll('code').forEach(code => {
        if (code.closest('pre')) return;
        addMarker(code, 'before', '`', false);
        addMarker(code, 'after', '`', false);
    });
    el.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(h => {
        addMarker(h, 'prepend', '#'.repeat(Number(h.tagName[1])) + ' ', false);
    });
    el.querySelectorAll('li').forEach(li => addMarker(li, 'prepend', listMarker(li), false));
    el.querySelectorAll('strong, b').forEach(bold => {
        if (!bold.textContent.trim() || bold.closest('pre, code, h1, h2, h3, h4, h5, h6')) return;
        addMarker(bold, 'before', '**', false);
        addMarker(bold, 'after', '**', false);
    });
    const hidden = [...el.querySelectorAll('.code-gutter, [aria-hidden="true"]')].map(node => {
        const previous = node.style.display;
        node.style.display = 'none';
        return [node, previous];
    });
    try {
        return tidyFences(el.innerText);
    } finally {
        markers.forEach(m => m.remove());
        hidden.forEach(([node, previous]) => { node.style.display = previous; });
    }
}

// Markdown list marker for an <li>: "- " or "1. ", indented two spaces per nesting level.
// Indent uses non-breaking spaces, which innerText keeps at line start; cleanText turns them into spaces.
function listMarker(li) {
    let depth = 0;
    for (let p = li.parentElement?.closest('li'); p; p = p.parentElement?.closest('li')) depth++;
    const list = li.parentElement;
    const bullet = list && list.tagName === 'OL'
        ? `${[...list.children].filter(c => c.tagName === 'LI').indexOf(li) + 1}. `
        : '- ';
    return '\u00a0\u00a0'.repeat(depth) + bullet;
}

// Remove blank lines just inside ``` fences (code often starts or ends with a newline)
function tidyFences(text) {
    return text.replace(/```\n[ \t ]*\n/g, '```\n').replace(/\n[ \t ]*\n```/g, '\n```');
}

// Text of the Ace code editor in the right panel (programming questions), or "".
// Ace only renders the lines currently on screen, so very long code may be cut off.
function codeEditorText() {
    const editor = document.querySelector('[toprightcontent] .ace_editor');
    if (!editor) return "";
    const lines = [...editor.querySelectorAll('.ace_text-layer > .ace_line_group, .ace_text-layer > .ace_line')]
        .map(line => line.textContent.replace(/ /g, ' ').trimEnd());
    return lines.join('\n').replace(/^\n+|\n+$/g, '');
}

// If text contains HTML markup (e.g. an escaped question in .choices-legend),
// convert it to plain text with line breaks and image links. Plain text is returned unchanged.
function decodeHtmlText(text) {
    if (!text || !/<\/?[a-z][^>]*>/i.test(text)) return text || "";
    const doc = new DOMParser().parseFromString(text, 'text/html');
    // Collapse source-code whitespace the way a browser does (outside <pre>)
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
        if (!node.parentElement.closest('pre')) {
            node.textContent = node.textContent.replace(/[ \t\r\n]+/g, ' ');
        }
    }
    doc.querySelectorAll('img').forEach(img => img.replaceWith('\n' + imageMarkdown(img) + '\n'));
    doc.querySelectorAll('pre').forEach(pre => { pre.prepend('\n```\n'); pre.append('\n```\n'); });
    doc.querySelectorAll('code').forEach(code => {
        if (code.closest('pre')) return;
        code.prepend('`');
        code.append('`');
    });
    doc.querySelectorAll('strong, b').forEach(bold => {
        if (!bold.textContent.trim() || bold.closest('pre, code, h1, h2, h3, h4, h5, h6')) return;
        bold.prepend('**');
        bold.append('**');
    });
    doc.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(h => {
        h.prepend('\n' + '#'.repeat(Number(h.tagName[1])) + ' ');
        h.append('\n');
    });
    doc.querySelectorAll('li').forEach(li => li.prepend('\n' + listMarker(li)));
    doc.querySelectorAll('ul, ol').forEach(list => list.append('\n'));
    doc.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    doc.querySelectorAll('div, p, pre, tr').forEach(el => el.append('\n'));
    return tidyFences(doc.body.textContent.replace(/^ /gm, ''));
}

// If the text contains image links, build a short instruction telling an AI that can
// run shell commands to download and look at each image with curl before answering
function imagePrompt(text) {
    const urls = [...new Set(
        [...text.matchAll(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g)].map(m => m[1])
    )];
    if (urls.length === 0) return "";

    const usedNames = new Set();
    const commands = urls.map((url, i) => {
        let name = (new URL(url).pathname.split('/').pop() || '').replace(/[^\w.-]/g, '_') || `image${i + 1}.png`;
        if (usedNames.has(name)) name = `${i + 1}_${name}`;
        usedNames.add(name);
        // Single-quote the URL so the shell treats it literally
        return `curl -sSL -o ${name} '${url.replace(/'/g, "'\\''")}'`;
    });

    const count = urls.length === 1 ? "an image" : `${urls.length} images`;
    return `\n**Images:** This question includes ${count} needed to answer it. ` +
        `If you can run shell commands, download and open ${urls.length === 1 ? "it" : "each one"} before answering:\n\n` +
        "```bash\n" + commands.join('\n') + "\n```\n\n" +
        "If you cannot view images, say so instead of guessing what they show.\n";
}

// Programming questions show "Question" / "Test Cases" tabs in the left panel, and only the
// active tab's content exists in the page. These helpers switch tabs so each can be read.
function findTab(label) {
    return [...document.querySelectorAll('[topleftcontent] [role="tab"]')]
        .find(tab => tab.textContent.trim().toLowerCase() === label.toLowerCase());
}

function activeTab() {
    return document.querySelector('[topleftcontent] [role="tab"][aria-selected="true"]');
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// After clicking something, wait until isReady() is true and getText() returns the same
// non-empty text twice in a row (i.e. the page finished updating), for up to about 3 seconds.
async function waitUntilStable(isReady, getText) {
    let previous = null;
    for (let i = 0; i < 30; i++) {
        await sleep(100);
        const text = (getText() || '').trim();
        if (isReady() && text && text === previous) return true;
        previous = text;
    }
    return isReady();
}

// Click a tab (if it isn't already active) and wait for its content to render.
// Returns true if the tab ended up active.
async function openTab(tab) {
    if (!tab || tab.disabled) return false;
    if (tab.getAttribute('aria-selected') !== 'true') tab.click();
    return waitUntilStable(
        () => tab.getAttribute('aria-selected') === 'true',
        () => document.querySelector('[topleftcontent] .tabs-content')?.innerText
    );
}

// Read SEEK's Test Cases tab (.pa-testcases). Each accordion panel (Public / Private) holds
// "Case N" pills, and only the selected case's Input / Expected Output is in the page, so
// each pill is clicked in turn. Returns "" if the tab has a different structure.
async function readTestCases() {
    const root = document.querySelector('[topleftcontent] .pa-testcases');
    if (!root) return "";
    const sections = [];
    for (const panel of root.querySelectorAll('.accordion-panel')) {
        const title = cleanText(panel.querySelector('.header-title')?.textContent) || 'Test Cases';
        const header = panel.querySelector('.accordion-header');

        // Expand a collapsed (but not locked) panel so its cases can be read
        let expandedByUs = false;
        if (header && header.getAttribute('aria-expanded') === 'false' && !header.disabled) {
            header.click();
            expandedByUs = true;
            await waitUntilStable(
                () => !!panel.querySelector('.accordion-content'),
                () => panel.querySelector('.accordion-content')?.textContent
            );
        }

        const content = panel.querySelector('.accordion-content');
        if (!content) {
            // Locked panel, e.g. private test cases before the deadline
            const note = cleanText(panel.querySelector('.deadline-message')?.textContent);
            sections.push(`### ${title}\n_Not available${note ? `: ${note}` : ''}_`);
            continue;
        }

        const pills = [...content.querySelectorAll('.test-case-pill')];
        const startingPill = pills.find(p => p.classList.contains('is-selected'));
        const cases = [];
        if (pills.length === 0) cases.push(testCaseDetails(content, ''));
        for (const pill of pills) {
            if (!pill.classList.contains('is-selected')) {
                pill.click();
                await waitUntilStable(
                    () => pill.classList.contains('is-selected'),
                    () => content.querySelector('.test-case-details')?.textContent
                );
            }
            cases.push(testCaseDetails(content, cleanText(pill.textContent)));
        }
        if (startingPill && !startingPill.classList.contains('is-selected')) startingPill.click();
        if (expandedByUs) header.click();

        sections.push(`### ${title}\n\n${cases.join('\n\n')}`);
    }
    return sections.join('\n\n');
}

// The Input / Expected Output blocks of the currently selected test case. textContent is
// used (not innerText) so values keep their exact line breaks and spacing.
function testCaseDetails(container, name) {
    const blocks = [...container.querySelectorAll('.test-case-block')].map(block => {
        const label = cleanText(block.querySelector('.title')?.textContent) || 'Value';
        const value = (block.querySelector('.content')?.textContent || '')
            .replace(/ /g, ' ')
            .replace(/^\n+|\s+$/g, '');
        return `**${label}:**\n\`\`\`\n${value || '(empty)'}\n\`\`\``;
    });
    return (name ? `#### ${name}\n` : '') + blocks.join('\n');
}

// Function to scrape the question and copy it to the clipboard
async function extractQuestion() {
    const btn = document.getElementById('extract-q-btn');
    try {
        let questionText = "Question not found";
        let optionsText = "";
        let codeText = "";
        let testCasesText = "";

        // ==========================================
        // 1. Check for IITM Portal (MCQ & Short Answer)
        // ==========================================
        if (document.querySelector('.assessment-question-view, app-assessment-question, .assessment-question, [topleftcontent]')) {
            let fullQuestion = [];

            // Programming questions: make sure the Question tab is showing before reading it
            const testCasesTab = findTab('Test Cases');
            const startingTab = activeTab();
            if (testCasesTab) {
                if (btn) btn.innerText = '⏳ Reading...';
                await openTab(findTab('Question'));
            }

            // MCQ pages put the question in `.text`; programming questions use `.pa-question .backend-html`
            const leftText = cleanText(elementToMarkdown(document.querySelector('[topleftcontent] .text, [topleftcontent] .backend-html')));
            const rightText = cleanText(elementToMarkdown(document.querySelector('[toprightcontent] .text')));
            // The legend often contains the question as escaped raw HTML, so decode it
            const legendText = cleanText(decodeHtmlText(document.querySelector('.choices-legend')?.textContent));

            if (rightText) {
                // Split-panel layout: passage on the left, question on the right
                if (leftText) fullQuestion.push("--- PASSAGE ---\n" + leftText);
                fullQuestion.push("--- QUESTION ---\n" + rightText);
            } else if (leftText) {
                // Question on the left. The legend usually repeats it; if it differs,
                // the left side is a passage and the legend is the actual question.
                if (legendText && !isSameText(legendText, leftText)) {
                    fullQuestion.push("--- PASSAGE ---\n" + leftText);
                    fullQuestion.push("--- QUESTION ---\n" + legendText);
                } else {
                    fullQuestion.push("--- QUESTION ---\n" + leftText);
                }
            } else if (legendText) {
                fullQuestion.push("--- QUESTION ---\n" + legendText);
            }

            questionText = fullQuestion.join('\n\n') || "Question text not found.";

            // Try to find options (if it is an MCQ)
            const optionElements = document.querySelectorAll('.choice');
            if (optionElements.length > 0) {
                optionElements.forEach(opt => {
                    const letterEl = opt.querySelector('.choice-letter');
                    const textEl = opt.querySelector('.choice-text');
                    if (letterEl && textEl) {
                        const letter = letterEl.innerText.trim();
                        const text = cleanText(elementToMarkdown(textEl)).replace(/\n+/g, ' ');
                        optionsText += `${letter} ${text}\n`;
                    }
                });
            } else if (document.querySelector('.short-answer') || document.querySelector('.textarea-field')) {
                // If no options exist, label it as a text/numeric input
                optionsText = "[Short Answer / Numeric Input Expected]";
            }

            // Programming questions: include the editor's language and starter code
            const code = codeEditorText();
            if (code) {
                const language = cleanText(document.querySelector('[toprightcontent] .language-input .current-value')?.textContent);
                const fenceTag = (language.split(/\s+/)[0] || '').toLowerCase();
                codeText = `**Code editor${language ? ` (${language})` : ''}:**\n\`\`\`${fenceTag}\n${code}\n\`\`\`\n`;
            }

            // Programming questions: open the Test Cases tab, read it, then go back to the starting tab
            if (testCasesTab) {
                if (await openTab(testCasesTab)) {
                    // Use the dedicated reader; fall back to the tab's plain text if the layout is unfamiliar
                    testCasesText = await readTestCases()
                        || cleanText(elementToMarkdown(document.querySelector('[topleftcontent] .tabs-content')));
                }
                if (startingTab && activeTab() !== startingTab) startingTab.click();
            }
        }
        // ==========================================
        // 2. Format and Copy
        // ==========================================
        let finalOutput = `${questionText}\n`;
        if (optionsText) finalOutput += `\n**Options:**\n${optionsText}`;
        if (testCasesText) finalOutput += `\n--- TEST CASES ---\n${testCasesText}\n`;
        if (codeText) finalOutput += `\n${codeText}`;
        finalOutput += imagePrompt(finalOutput);

        navigator.clipboard.writeText(finalOutput).then(() => {
            btn.innerText = '✅ Copied!';
            btn.style.backgroundColor = '#16a34a';

            setTimeout(() => {
                btn.innerText = 'Extract Q&A';
                btn.style.backgroundColor = '#2563eb';
            }, 2000);

        }).catch(err => {
            console.error("Failed to copy text: ", err);
            if (btn) btn.innerText = 'Extract Q&A';
        });

    } catch (error) {
        console.error("Error extracting question:", error);
        if (btn) btn.innerText = 'Extract Q&A';
    }
}

function injectButton() {
    if (document.getElementById('extract-q-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'extract-q-btn';
    btn.innerText = 'Extract Q&A';

    Object.assign(btn.style, {
        position: 'fixed',
        zIndex: '999999',
        padding: '12px 24px',
        backgroundColor: '#2563eb', // Blue
        color: 'white',
        border: 'none',

        borderRadius: '50px',

        cursor: 'move',
        boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
        fontWeight: 'bold',
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        userSelect: 'none',
        transition: 'background-color 0.2s, transform 0.1s'
    });

    // --- DRAG AND DROP MEMORY LOGIC ---
    const savedPos = localStorage.getItem('extractBtnPos');
    if (savedPos) {
        const { left, top } = JSON.parse(savedPos);
        btn.style.left = left;
        btn.style.top = top;
    } else {
        btn.style.bottom = '20px';
        btn.style.right = '20px';
    }

    let isDragging = false;
    let hasMoved = false;
    let offsetX, offsetY;

    btn.addEventListener('mousedown', (e) => {
        isDragging = true;
        hasMoved = false;
        btn.style.cursor = 'move';
        btn.style.transform = 'scale(0.95)';
        offsetX = e.clientX - btn.getBoundingClientRect().left;
        offsetY = e.clientY - btn.getBoundingClientRect().top;
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        hasMoved = true;

        btn.style.bottom = 'auto';
        btn.style.right = 'auto';

        let newX = e.clientX - offsetX;
        let newY = e.clientY - offsetY;

        btn.style.left = newX + 'px';
        btn.style.top = newY + 'px';
    });

    document.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            btn.style.cursor = 'move';
            btn.style.transform = 'scale(1)';
            localStorage.setItem('extractBtnPos', JSON.stringify({
                left: btn.style.left,
                top: btn.style.top
            }));
        }
    });

    btn.addEventListener('click', (e) => {
        if (hasMoved) {
            e.preventDefault();
            return;
        }
        extractQuestion();
    });

    document.body.appendChild(btn);
}

setInterval(injectButton, 1500);