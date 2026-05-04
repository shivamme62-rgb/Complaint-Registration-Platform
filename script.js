document.addEventListener('DOMContentLoaded', () => {
    // Check if we are on the form page
    const complaintForm = document.getElementById('complaint-form');
    const generateAiBtn = document.getElementById('generate-ai-btn');

    if (complaintForm) {
        complaintForm.addEventListener('submit', handleFormSubmit);
    }

    if (generateAiBtn) {
        generateAiBtn.addEventListener('click', handleAiGeneration);
    }

    // Check if we are on the homepage
    const complaintsList = document.getElementById('complaints-list');
    if (complaintsList) {
        displayComplaints();
    }
});

function handleFormSubmit(e) {
    e.preventDefault();

    // Get values
    const name = document.getElementById('name').value.trim();
    const city = document.getElementById('city').value.trim();
    const mobile = document.getElementById('mobile').value.trim();
    const complaintText = document.getElementById('complaint').value.trim();

    if (!name || !city || !mobile || !complaintText) return;

    // Create complaint object
    const newComplaint = {
        id: Date.now(),
        name,
        city,
        mobile,
        text: complaintText,
        aiQuestion: document.getElementById('ai-question-text').textContent,
        aiAnswer: document.getElementById('ai-answer').value.trim(),
        date: new Date().toLocaleDateString()
    };

    // Get existing complaints or initialize array
    const complaints = JSON.parse(localStorage.getItem('complaints')) || [];

    // Add new complaint at the beginning
    complaints.unshift(newComplaint);

    // Save back to local storage
    localStorage.setItem('complaints', JSON.stringify(complaints));

    // Reset form
    document.getElementById('complaint-form').reset();

    // Show success message and redirect
    showToast('Complaint submitted successfully!');

    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1500);
}

// --- NEW AI LOGIC ---

const GEMINI_API_KEY = 'REPLACE_WITH_YOUR_GEMINI_API_KEY'; // User needs to replace this
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

async function handleAiGeneration() {
    const complaintText = document.getElementById('complaint').value.trim();

    if (!complaintText) {
        showToast('Please enter complaint details first.');
        return;
    }

    const aiSection = document.getElementById('ai-section');
    const aiQuestionText = document.getElementById('ai-question-text');
    const generateAiBtn = document.getElementById('generate-ai-btn');
    const submitBtn = document.getElementById('submit-btn');

    // UI Feedback
    generateAiBtn.disabled = true;
    generateAiBtn.textContent = 'Generating...';
    aiSection.classList.remove('hidden');
    aiQuestionText.textContent = 'Analyzing your complaint...';

    try {
        const question = await fetchAiQuestion(complaintText);
        aiQuestionText.textContent = question;

        // Show submit button after AI question is generated
        generateAiBtn.classList.add('hidden');
        submitBtn.classList.remove('hidden');
    } catch (error) {
        console.error('AI Error:', error);
        aiQuestionText.textContent = 'Could not generate question. You can still submit.';
        generateAiBtn.classList.add('hidden');
        submitBtn.classList.remove('hidden');
        showToast('AI feature unavailable, but you can proceed.');
    }
}

async function fetchAiQuestion(text) {
    if (GEMINI_API_KEY === 'AIzaSyDywh_hTEmj9EJ9V1VLlWvvP4W4vfEQevk') {
        // Fallback for demonstration if no key provided
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve("Can you provide the exact location or any specific landmarks near where this occurred?");
            }, 1000);
        });
    }

    const prompt = `You are a helpful assistant for a complaint registration platform. Based on the following complaint description, ask EXACTLY ONE short, specific follow-up question to help the authorities understand the situation better. 
    
    Complaint: "${text}"
    
    Question:`;

    const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: prompt }]
            }]
        })
    });

    const data = await response.json();
    if (data.candidates && data.candidates[0].content.parts[0].text) {
        return data.candidates[0].content.parts[0].text.trim();
    } else {
        throw new Error('Invalid API response');
    }
}

function displayComplaints() {
    const complaintsList = document.getElementById('complaints-list');
    const complaints = JSON.parse(localStorage.getItem('complaints')) || [];

    if (complaints.length === 0) {
        complaintsList.innerHTML = `
            <div class="no-complaints">
                <p>No complaints registered yet. Be the first to register one.</p>
            </div>
        `;
        return;
    }

    complaintsList.innerHTML = '';

    complaints.forEach(complaint => {
        const card = document.createElement('div');
        card.className = 'complaint-card';

        card.innerHTML = `
            <h3>${escapeHTML(complaint.name)}</h3>
            <div class="complaint-meta">
                <span>📍 ${escapeHTML(complaint.city)}</span>
                <span>📅 ${complaint.date}</span>
            </div>
            <div class="complaint-meta" style="margin-top: -0.5rem;">
                <span>📞 ${escapeHTML(complaint.mobile)}</span>
            </div>
            <p class="complaint-text">${escapeHTML(complaint.text)}</p>
            ${complaint.aiQuestion && complaint.aiAnswer ? `
                <div class="ai-data-badge">
                    <strong>AI Follow-up:</strong> ${escapeHTML(complaint.aiQuestion)}<br>
                    <strong>Response:</strong> ${escapeHTML(complaint.aiAnswer)}
                </div>
            ` : ''}
        `;

        complaintsList.appendChild(card);
    });
}

function showToast(message) {
    // Remove existing toast if any
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    // Trigger reflow for animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Utility to prevent XSS
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
