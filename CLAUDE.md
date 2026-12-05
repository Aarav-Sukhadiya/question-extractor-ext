# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A Manifest V3 Chromium extension that injects a draggable "Extract Q&A" button into online assessment pages. Clicking it scrapes the current question and its options and copies them to the clipboard as Markdown. It exists because these sites (Angular-based) block normal text selection.

There is no build step, package manager, linter, or test suite. It is plain JavaScript loaded directly by the browser.

## Running / testing changes

1. Open `chrome://extensions/`, turn on Developer mode, then click "Load unpacked" and select this directory.
2. After editing, click the reload icon on the extension card and refresh the target page.
3. The target site must have Clipboard permission set to Allow (site info icon → Clipboard), or `navigator.clipboard.writeText()` fails silently. Errors are only logged to the page's DevTools console.

You can only verify changes by hand on a live supported page.

## Architecture

- `manifest.json`: declares the single content script and the only site it runs on (`seek.onlinedegree.iitm.ac.in`). To support a new site, add it to `content_scripts.matches` **and** add an extraction branch in `content.js`.
- `content.js`: the entire extension. Two parts:
  - `extractQuestion()`: checks for a marker selector, then scrapes with that platform's selectors. Each supported platform is one branch of an `if / else if` chain (currently only IITM):
    - **IITM** (marker: any of `.assessment-question-view`, `app-assessment-question`, `.assessment-question`, `[topleftcontent]`): the question text can be in one of three places, checked in this order:
      1. `[toprightcontent] .text`: the old split layout, where the left panel is a passage.
      2. `[topleftcontent] .text` (multiple-choice) or `[topleftcontent] .backend-html` (programming questions, inside `app-pa-question`): the current layout, where the question is on the left.
      3. `.choices-legend`.
      The legend usually repeats the question as *escaped raw HTML*, so `decodeHtmlText()` converts it to plain text. It is only kept as the question, with the left panel labeled as a passage, when `isSameText()` finds its words differ from the left panel's. That check is a ≥90% word overlap, so different line breaks or line numbers don't count as a difference. Options come from `.choice` → `.choice-letter` / `.choice-text`. If there are no options and a `.short-answer` or `.textarea-field` element exists, the output is labeled as a short-answer/numeric question.
    - Every branch fills in `questionText` and `optionsText`. One shared step at the end formats them as `"<question>\n\n**Options:**\n<options>"`, copies the result, and shows the "✅ Copied!" feedback on the button.
  - Text helpers: `elementToMarkdown()` reads an element's `innerText` as light Markdown: `<img>` becomes an image link, `<pre>` blocks get ``` fences, inline `<code>` gets backticks, `<h1>`–`<h6>` get `#` prefixes, `<li>` gets `- ` / `1. ` (nested lists indented with non-breaking spaces so `innerText` keeps them), and `<strong>`/`<b>` get `**`. Italics are left alone on purpose: SEEK wraps code lines in `<i>`. It does this by inserting temporary marker spans into the live page and removing them right after, because `innerText` only keeps line breaks on rendered elements. For the same moment it hides `.code-gutter` (SEEK's code line-number column) and any `[aria-hidden="true"]` elements. `decodeHtmlText()` does the same conversion for the escaped legend HTML. `cleanText()` converts non-breaking spaces (used for code indentation) to normal spaces and calls `stripLineNumbers()`, a fallback that removes any remaining runs of lines that are just `1, 2, 3, …`.
  - Programming questions: `codeEditorText()` reads the Ace editor in `[toprightcontent]` from its rendered `.ace_line_group` lines. The isolated content-script world can't reach the page's `ace` object, and Ace only renders visible lines, so very long code can be cut off. The output then gets a `**Code editor (<language>):**` block instead of `**Options:**`.
  - Test cases: programming questions show Question / Test Cases tabs (`[topleftcontent] [role="tab"]`), and only the active tab's content is in the page. `extractQuestion()` is therefore `async`. It uses `openTab()` (click, then poll `.tabs-content` until its text is non-empty and stable, up to about 3s) to read the Question tab, then the Test Cases tab, and then clicks back to whichever tab was active at the start. The result goes into a `--- TEST CASES ---` section. `readTestCases()` parses SEEK's `.pa-testcases` layout. Each `.accordion-panel` (Public / Private) has `.test-case-pill` buttons ("Case N"), and only the selected case's `.test-case-block`s (`.title` + `.content`) are in the page, so it clicks each pill in turn (`waitUntilStable()` after each click) and re-selects the original pill afterwards. Values are read with `textContent` to keep exact whitespace. A locked panel (disabled header + `.deadline-message`) is reported as not available. If `.pa-testcases` isn't found, it falls back to `elementToMarkdown()` of the whole tab.
  - `imagePrompt()`: if the output contains Markdown image links, it adds an instruction with one `curl -sSL -o <name> '<url>'` command per image, telling an AI with shell access to download and view the images before answering. URLs are single-quoted and file names cleaned, because the AI may run these commands as-is.
  - `injectButton()`: builds the button with inline styles, handles drag and drop, and saves the button position to the page's `localStorage` under the key `extractBtnPos`. A `hasMoved` flag stops a drag from also counting as a click.
- **Re-injection:** `setInterval(injectButton, 1500)` keeps re-adding the button because the SPA redraws the DOM and removes it. `injectButton()` is idempotent: it checks for `#extract-q-btn` before adding a button.

## Notes

- `sample.js` is incomplete scratch code with a syntax error. The manifest does not reference it and it is not loaded.
- `graphify-out/` (untracked) is a generated knowledge graph of the repo made by the graphify tool. It is not part of the extension.
