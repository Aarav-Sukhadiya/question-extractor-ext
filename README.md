# Question Extractor

A lightweight browser extension designed to extract multiple-choice questions (MCQs) and their options from web-based assessment platforms. 

Many online assessment tools use custom frameworks (like Angular) that block standard text highlighting and copying. This extension injects a floating, draggable button that bypasses these restrictions, neatly formatting the question and options into Markdown, and copying them directly to your system clipboard.

**Please note: Currently, this extension is only working with the IIT Madras website (https://ds.study.iitm.ac.in/student_dashboard/).**

## Features
* **One-Click Extraction:** Grabs the question text and all associated options.
* **Markdown Formatting:** Automatically formats the output into clean Markdown, perfect for pasting into notes or AI chatbots.
* **Smart Floating UI:** A custom, capsule-shaped button that hovers over the page. 
* **Position Memory:** Drag and drop the button anywhere on the screen. It remembers its exact location across page reloads using `localStorage`.
* **Visual Feedback:** Button provides click animations and temporarily changes to "✅ Copied!" to confirm a successful extraction.

## Installation

This extension is designed to be run locally and is not hosted on the Chrome Web Store. Install it manually as an "Unpacked Extension."

1. **Download the Code:**
   * Click the green Code button at the top of this repository and select Download ZIP.
   * Extract the ZIP file into a folder on your computer.

2. **Load into your Browser (Chrome/Edge/Brave):**
   * Open your browser and navigate to the extensions page: `chrome://extensions/` (or `edge://extensions/`).
   * Turn on Developer mode (usually a toggle in the top right corner).
   * Click the Load unpacked button in the top left.
   * Select the folder where you extracted the ZIP file.

## How to Use

1. Navigate to the webpage containing the multiple-choice question.
2. **CRITICAL STEP:** Ensure the website has permission to write to your clipboard. Click the Site Information icon (the lock/settings icon to the left of the URL bar), find Clipboard, and set it to Allow.
3. Locate the blue "Extract Q&A" capsule button on your screen.
4. Click and drag the button if it is blocking content.
5. Click the button to extract the data. Your clipboard will now contain the formatted text.

## Troubleshooting

* **"It's not copying anything!"** Ensure you have completed Step 2 above. Browsers will block `navigator.clipboard.writeText()` if clipboard permissions are not explicitly granted.
* **"The button disappeared after I clicked next."** Give it a second. The script checks the page every 1.5 seconds to ensure the button is injected, combatting dynamic page redraws typical in Single Page Applications (SPAs).
* **"I dragged the button, but it didn't copy."** This is an intended feature to prevent accidental copies while repositioning the UI. You must perform a clean, stationary click to trigger the extraction.

## 🚀 Roadmap / Future Features

This is Version 1.0. Future updates may include:
* **The Accumulator Mode:** Append multiple extracted questions to a running list in the background and export them all at once as a single `.md` file.
* **Global Hotkeys:** Bind the extraction action to a keyboard shortcut (e.g., `Ctrl+Shift+E`) to scrape questions without using the mouse.
* **Control Center:** A popup UI accessible from the extension toolbar to toggle settings.
* **Format Switching:** Quickly swap between Markdown output (for chatbots/notes) and JSON output (for scripts/databases).
