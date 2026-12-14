const STORAGE_KEY = 'hat_game_ratings';

if (document.getElementById('btn-start')) {
    const nameInput = document.getElementById('username');
    const checkNameAndStart = (level) => {
        if (!nameInput.value.trim()) {
            alert('Сначала введите имя!');
            nameInput.focus();
            return false;
        }
        localStorage.setItem('current_player', nameInput.value.trim());
        localStorage.setItem('start_level', level);
        window.location.href = 'game.html';
        return true;
    };

    document.getElementById('btn-start').addEventListener('click', () => {
        checkNameAndStart(1);
    });

    const btnLevels = document.getElementById('btn-levels');
    const dropdown = document.getElementById('level-dropdown');
    
    btnLevels.addEventListener('click', () => {
        dropdown.classList.toggle('active');
    });

    document.querySelectorAll('.level-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const level = e.currentTarget.getAttribute('data-level');
            checkNameAndStart(level);
        });
    });
    nameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            checkNameAndStart(1);
        }
    });
}

if (document.getElementById('rating-list')) {
    const list = document.getElementById('rating-list');
    const storedData = localStorage.getItem(STORAGE_KEY);
    let ratings = [];
    
    try {
        ratings = JSON.parse(storedData) || [];
    } catch (e) {
        console.error('Ошибка парсинга JSON:', e);
    }

    list.innerHTML = '';

    if (ratings.length === 0) {
        list.innerHTML = '<li style="justify-content: center; color: #dbdbdb; padding: 20px;">Пока нет результатов. Сыграйте первым!</li>';
    } else {
        ratings.sort((a, b) => b.score - a.score);
        ratings.forEach((r, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${i + 1}. ${r.name}</span> <strong>${r.score} очков</strong> <small style="color: #dbdbdb;">(Ур. ${r.level})</small>`;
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
