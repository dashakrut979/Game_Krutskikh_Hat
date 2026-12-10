if (document.getElementById('login-form')) {
    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('username').value.trim();
        if (name) {
            localStorage.setItem('current_player', name);
            localStorage.setItem('start_level', 1);
            window.location.href = 'game.html';
        }
    });

    const levelBtns = document.querySelectorAll('.quick-start-btn');
    levelBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const nameInput = document.getElementById('username');
            if (!nameInput.value.trim()) {
                alert('Сначала введите имя!');
                nameInput.focus();
                return;
            }
            const level = e.target.getAttribute('data-level');
            localStorage.setItem('current_player', nameInput.value.trim());
            localStorage.setItem('start_level', level);
            window.location.href = 'game.html';
        });
    });
}

if (document.getElementById('rating-list')) {
    const list = document.getElementById('rating-list');
    const storedData = localStorage.getItem('hat_game_ratings');

    let ratings = [];
    try {
        ratings = JSON.parse(storedData) || [];
    } catch (e) {
        console.error('Ошибка парсинга JSON:', e);
    }
    list.innerHTML = '';

    if (ratings.length === 0) {
        list.innerHTML = '<li style="justify-content: center; color: #666; padding: 20px;">Пока нет результатов. Сыграйте первым!</li>';
    } else {
        ratings.sort((a, b) => b.score - a.score);
        
        ratings.forEach((r, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${i + 1}. ${r.name}</span> <strong>${r.score} очков</strong> <small style="color: #888;">(Ур. ${r.level})</small>`;
            list.appendChild(li);
        });
    }
    
    const playAgainBtn = document.getElementById('play-again');
    if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
            localStorage.removeItem('current_player');
            localStorage.removeItem('start_level');
            window.location.href = 'index.html';
        });
    }
}