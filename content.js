// Function to scrape the question and copy it to the clipboard
function extractQuestion() {
    try {
        const questionElement = document.querySelector('.choices-legend');
        const questionText = questionElement ? questionElement.innerText.trim() : "Question not found";

        const optionElements = document.querySelectorAll('.choice');
        let optionsText = "";

        optionElements.forEach(opt => {
            const letterEl = opt.querySelector('.choice-letter');
            const textEl = opt.querySelector('.choice-text');
            
            if (letterEl && textEl) {
                const letter = letterEl.innerText.trim();
                const text = textEl.innerText.trim().replace(/\n/g, ' '); 
                
                // Formatting for Markdown-style
                optionsText += `${letter} ${text}\n`;
            }
        });

        const finalOutput = `**Question:** ${questionText}\n\n**Options:**\n${optionsText}`;

        navigator.clipboard.writeText(finalOutput).then(() => {
            const btn = document.getElementById('extract-q-btn');
            
            // 1. Change to Copied state (Green)
            btn.innerText = '✅ Copied!';
            btn.style.backgroundColor = '#16a34a'; // Success green
            
            // 2. Reset back to Extract state after 2 seconds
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