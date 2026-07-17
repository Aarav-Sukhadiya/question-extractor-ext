// Function to scrape the question and copy it to the clipboard
function extractQuestion() {
    try {
        let questionText = "Question not found";
        let optionsText = "";

        // ==========================================
        // 1. Check for IITM Portal (MCQ & Short Answer)
        // ==========================================
        if (document.querySelector('.assessment-question-view')) {
            let fullQuestion = [];

            // Check for split-panel layout (Passage on left, Question on right)
            const leftPanel = document.querySelector('[topleftcontent] .text');
            const rightPanel = document.querySelector('[toprightcontent] .text');
            const singlePanelMCQ = document.querySelector('.choices-legend');

            // Grab Passage
            if (leftPanel && leftPanel.innerText.trim()) {
                fullQuestion.push("--- PASSAGE ---\n" + leftPanel.innerText.trim());
            }
            // Grab Question
            if (rightPanel && rightPanel.innerText.trim()) {
                fullQuestion.push("--- QUESTION ---\n" + rightPanel.innerText.trim());
            } else if (singlePanelMCQ && singlePanelMCQ.innerText.trim()) {
                fullQuestion.push("--- QUESTION ---\n" + singlePanelMCQ.innerText.trim());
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
                        const text = textEl.innerText.trim().replace(/\n/g, ' ');
                        optionsText += `${letter} ${text}\n`;
                    }
                });
            } else if (document.querySelector('.short-answer') || document.querySelector('.textarea-field')) {
                // If no options exist, label it as a text/numeric input
                optionsText = "[Short Answer / Numeric Input Expected]";
            }
        }
        // ==========================================
        // 2. Check for Scaler Academy
        // ==========================================
        else if (document.querySelector('.cr-p-statement')) {
            questionText = document.querySelector('.cr-p-statement').innerText.trim();
            const optionElements = document.querySelectorAll('.cr-multiple-choice');

            const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

            optionElements.forEach((opt, index) => {
                const textEl = opt.querySelector('.cr-multiple-choice__label');
                if (textEl) {
                    const letter = letters[index] || '-';
                    const text = textEl.innerText.trim().replace(/\n/g, ' ');
                    optionsText += `${letter}. ${text}\n`;
                }
            });
        }

        // ==========================================
        // 3. Format and Copy
        // ==========================================
        const finalOutput = `${questionText}\n\n**Options:**\n${optionsText}`;

        navigator.clipboard.writeText(finalOutput).then(() => {
            const btn = document.getElementById('extract-q-btn');

            btn.innerText = '✅ Copied!';
            btn.style.backgroundColor = '#16a34a';

            setTimeout(() => {
                btn.innerText = 'Extract Q&A';
                btn.style.backgroundColor = '#2563eb';
            }, 2000);

        }).catch(err => {
            console.error("Failed to copy text: ", err);
        });

    } catch (error) {
        console.error("Error extracting question:", error);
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