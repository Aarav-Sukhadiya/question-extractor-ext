function extractQuestion() {
    try{
        let questionText = "Question not found";
        let optionsText = "";
        if(document.querySelector('.choice-legend')) {
            questionText = document.querySelector('').innerText.trim();
            const optionElements = document.querySelectorAll('.choice');

            optionElements.forEach(opt => {
                const optletter = opt.querySelector('.choice-letter');
                const textEl = opt.querySelector('.choice-text');
                
            })
        }
    }
}