let state = {
    playerName: localStorage.getItem('current_player') || 'Игрок',
    score: 0,
    level: 1,
    round: 0,
    maxRounds: 3,
    timeLeft: 60,
    timerId: null,
    currentQuestion: null,
    answerParts: [],
    currentAnswer: [],
    pairsMatched: 0,
    isGameOver: false,
    currentPool: []
};

const ui = {
    name: document.getElementById('player-name'),
    level: document.getElementById('level-display'),
    score: document.getElementById('score-display'),
    timer: document.getElementById('timer-display'),
    area: document.getElementById('game-area'),
    message: document.getElementById('game-message'),
    skipBtn: document.getElementById('skip-level')
};

window.onload = () => {
    ui.name.innerText = state.playerName;
    const startLvl = parseInt(localStorage.getItem('start_level')) || 1;
    
    state.level = startLvl;
    state.score = 0;
    state.isGameOver = false;
    ui.score.innerText = state.score;
    
    ui.skipBtn.onclick = () => {
        if (!state.isGameOver) finishGame('Вы завершили игру досрочно');
    };
    startLevel(startLvl);
};

function stopTimer() {
    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }
}

function startLevel(level) {
    if (state.isGameOver) return;
    stopTimer();
    
    if (level > 3) {
        finishGame('Вы прошли все уровни! 🎉');
        return;
    }

    state.level = level;
    state.round = 0;
    state.pairsMatched = 0;
    ui.level.innerText = state.level;

    // --- НОВОЕ: Формируем пул вопросов для текущего уровня ---
    if (level === 1) {
        state.currentPool = [...DATA.syllables].sort(() => 0.5 - Math.random());
    } else if (level === 2) {
        state.currentPool = [...DATA.pairs].sort(() => 0.5 - Math.random());
    } else if (level === 3) {
        state.currentPool = [...DATA.riddles].sort(() => 0.5 - Math.random());
    }
    // ---------------------------------------------------------

    // ... дальше идет таймер ...
    const timeLimits = { 1: 60, 2: 45, 3: 30 };
    state.timeLeft = timeLimits[level];
    updateTimerDisplay();

    state.timerId = setInterval(() => {
        if (state.isGameOver) return;
        state.timeLeft--;
        updateTimerDisplay();
        
        if (state.timeLeft <= 0) {
            stopTimer();
            finishGame('Время вышло!');
        }
    }, 1000);

    nextRound();
}

function nextRound() {
    if (state.isGameOver) return;
    if (state.round >= state.maxRounds) {
        stopTimer();
        ui.message.className = 'msg success';
        
        if (state.level === 3) {
            ui.message.innerText = `🏆 Вы прошли все уровни! Игра окончена.`;
            ui.area.innerHTML = '';
            
            setTimeout(() => {
                finishGame('Вы успешно прошли все 3 уровня!');
            }, 2000);
            return;
        }

        ui.message.innerText = `Уровень ${state.level} пройден! Переход на уровень ${state.level + 1}...`;
        ui.area.innerHTML = '';
        
        setTimeout(() => {
            startLevel(state.level + 1);
        }, 1500);
        return;
    }

    state.round++;
    ui.message.innerText = '';
    ui.area.innerHTML = '';
    
    generateQuestion(state.level);
}

function generateQuestion(level) {
    if (level === 1) generateSyllableTask();
    else if (level === 2) generateLineTask();
    else if (level === 3) generateRiddleTask();
}

function generateSyllableTask() {
    const item = state.currentPool[state.round - 1]; 
    if (!item) return; // Защита от ошибок

    state.currentQuestion = item;
    state.currentAnswer = [];

    // 1. Контейнер для 3-х картинок
    const imagesContainer = document.createElement('div');
    imagesContainer.style.display = 'flex';
    imagesContainer.style.justifyContent = 'center';
    imagesContainer.style.gap = '15px';
    imagesContainer.style.marginBottom = '20px';

    item.images.forEach(imgSrc => {
        const img = document.createElement('img');
        img.src = imgSrc;
        img.style.width = '120px';
        img.style.height = '120px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '10px';
        img.style.boxShadow = '0 4px 10px rgba(0,0,0,0.1)';
        imagesContainer.appendChild(img);
    });
    ui.area.appendChild(imagesContainer);

    // 2. Текст-подсказка
    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.style.textAlign = 'center';
    desc.innerText = `Что объединяет эти картинки? Собери ответ из слогов:`;
    ui.area.appendChild(desc);

    // 3. Слоты для ответа
    const slots = document.createElement('div');
    slots.className = 'answer-slots';
    slots.id = 'slots';
    item.parts.forEach(() => {
        const s = document.createElement('div');
        s.className = 'slot';
        slots.appendChild(s);
    });
    ui.area.appendChild(slots);

    // 4. Кнопки со слогами (Правильные + Обманки)
    const container = document.createElement('div');
    container.className = 'syllables-container';
    
    // Объединяем правильные слоги и обманки
    const allParts = [...item.parts, ...item.fakeParts];
    
    // Перемешиваем
    const shuffled = allParts.sort(() => 0.5 - Math.random());
    
    shuffled.forEach(part => {
        const btn = document.createElement('button');
        btn.className = 'syllable-btn';
        btn.innerText = part;
        btn.onclick = () => {
            if (state.isGameOver) return;
            
            // Если слотов больше, чем введено
            if (state.currentAnswer.length < item.parts.length) {
                state.currentAnswer.push(part);
                const slot = document.querySelectorAll('.slot')[state.currentAnswer.length - 1];
                slot.innerText = part;
                slot.classList.add('pop-anim');
                btn.disabled = true;

                // Если все слоты заполнены
                if (state.currentAnswer.length === item.parts.length) {
                    // Сравниваем получившееся слово с правильным ответом
                    if (state.currentAnswer.join('') === item.answer) {
                        addScore(100);
                        ui.message.className = 'msg success';
                        ui.message.innerText = 'Правильно! +100 очков';
                        document.querySelectorAll('.syllable-btn').forEach(b => b.disabled = true);
                        setTimeout(() => {
                            ui.message.innerText = '';
                            nextRound();
                        }, 800);
                    } else {
                        addScore(-50);
                        ui.message.className = 'msg error';
                        ui.message.innerText = 'Неправильно! Штраф -50 очков.';
                        // Сброс через 1.5 секунды
                        setTimeout(() => {
                            state.currentAnswer = [];
                            document.querySelectorAll('.slot').forEach(s => s.innerText = '');
                            document.querySelectorAll('.syllable-btn').forEach(b => b.disabled = false);
                            ui.message.innerText = '';
                        }, 1500);
                    }
                }
            }
        };
        container.appendChild(btn);
    });
    ui.area.appendChild(container);
}

function generateLineTask() {
    // Берем 4 пары из пула, начиная с текущего раунда
    const startIndex = (state.round - 1) * 4;
    const roundPairs = state.currentPool.slice(startIndex, startIndex + 4);
    
    // Если вдруг пар осталось меньше 4 (на последнем раунде), берем сколько есть
    const totalPairs = roundPairs.length; 
    
    state.currentQuestion = roundPairs;
    state.pairsMatched = 0;

    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Соедини слова и определения (перетащи)`;
    ui.area.appendChild(desc);

    const board = document.createElement('div');
    board.className = 'game3-board';
    const wordsCol = document.createElement('div');
    wordsCol.className = 'column';
    const defsCol = document.createElement('div');
    defsCol.className = 'column';

    roundPairs.forEach(item => {
        const wordDiv = document.createElement('div');
        wordDiv.className = 'drag-item';
        wordDiv.draggable = true;
        wordDiv.innerText = item.word;
        wordDiv.dataset.word = item.word;
        wordDiv.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', item.word));
        wordsCol.appendChild(wordDiv);
    });

    [...roundPairs].sort(() => 0.5 - Math.random()).forEach(item => {
        const defDiv = document.createElement('div');
        defDiv.className = 'drop-target';
        defDiv.innerText = item.def;
        defDiv.dataset.word = item.word;

        defDiv.addEventListener('dragover', e => {
            e.preventDefault();
            if (!state.isGameOver) defDiv.classList.add('hovered');
        });
        defDiv.addEventListener('dragleave', () => defDiv.classList.remove('hovered'));
        defDiv.addEventListener('drop', e => {
            e.preventDefault();
            defDiv.classList.remove('hovered');
            if (state.isGameOver || defDiv.classList.contains('matched')) return;

            const dragged = e.dataTransfer.getData('text/plain');
            if (dragged === defDiv.dataset.word) {
                defDiv.classList.add('matched');
                defDiv.innerText = dragged;
                const dragEl = Array.from(wordsCol.children).find(el => el.dataset.word === dragged);
                if (dragEl) dragEl.remove();

                state.pairsMatched++;
                addScore(50);

                // ВОТ ЗДЕСЬ ИСПРАВЛЕНИЕ: сравниваем с реальным количеством пар в этом раунде
                if (state.pairsMatched === totalPairs) {
                    setTimeout(() => nextRound(), 500);
                }
            } else {
                addScore(-20);
                defDiv.classList.add('shake-anim');
                setTimeout(() => defDiv.classList.remove('shake-anim'), 500);
            }
        });
        defsCol.appendChild(defDiv);
    });

    board.appendChild(wordsCol);
    board.appendChild(defsCol);
    ui.area.appendChild(board);
}

function generateRiddleTask() {
    const item = state.currentPool[state.round - 1];
    if (!item) return;

    state.currentQuestion = item;

    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Отгадай загадку (введи слово и нажми Enter):`;
    ui.area.appendChild(desc);

    const riddle = document.createElement('div');
    riddle.className = 'riddle-text';
    riddle.innerText = item.text;
    riddle.ondblclick = () => {
        if (state.isGameOver) return;
        if (!riddle.innerText.includes('Подсказка')) {
            riddle.innerText = `${item.text} [Подсказка: на "${item.answer[0]}"]`;
            addScore(-10);
        }
    };
    ui.area.appendChild(riddle);

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'riddle-input';
    input.placeholder = 'Введи ответ...';
    input.autocomplete = 'off';

    const checkAnswer = () => {
        if (state.isGameOver) return;
        const val = input.value.trim().toLowerCase();
        if (!val) return;

        if (val === item.answer.toLowerCase()) {
            addScore(150);
            input.disabled = true;
            ui.message.className = 'msg success';
            ui.message.innerText = 'Правильно! +150 очков';
            setTimeout(() => {
                ui.message.innerText = '';
                nextRound();
            }, 800);
        } else {
            addScore(-30);
            input.value = '';
            input.classList.add('shake-anim');
            ui.message.className = 'msg error';
            ui.message.innerText = 'Неправильно! Штраф -30 очков. Попробуй снова.';
            setTimeout(() => {
                input.classList.remove('shake-anim');
            }, 500);
        }
    };

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') checkAnswer();
    });

    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.innerText = 'Проверить';
    btn.style.marginLeft = '10px';
    btn.onclick = checkAnswer;

    ui.area.appendChild(input);
    ui.area.appendChild(btn);
    input.focus();
}

function addScore(points) {
    if (state.isGameOver) return;
    state.score += points;
    ui.score.innerText = state.score;
    ui.score.classList.add('pop-anim');
    setTimeout(() => ui.score.classList.remove('pop-anim'), 300);
}

function updateTimerDisplay() {
    ui.timer.innerText = state.timeLeft;
    if (state.timeLeft <= 10) ui.timer.classList.add('danger');
    else ui.timer.classList.remove('danger');
}

function finishGame(reason) {
    if (state.isGameOver) return;
    state.isGameOver = true;
    stopTimer();
    if (ui.skipBtn) ui.skipBtn.disabled = true;

    try {
        const STORAGE_KEY = 'hat_game_ratings';
        let ratings = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        
        ratings.push({ 
            name: state.playerName || 'Игрок', 
            score: state.score, 
            level: state.level, 
            date: new Date().toLocaleDateString() 
        });
        
        ratings.sort((a, b) => b.score - a.score);
        ratings = ratings.slice(0, 20);
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
        console.log('Успешно сохранено в localStorage:', ratings);
    } catch (e) {
        console.error('ОШИБКА СОХРАНЕНИЯ:', e);
    }

    ui.area.innerHTML = `
        <h2 style="color: #16a34a; margin-bottom: 10px;">Игра окончена!</h2>
        <p style="font-size: 1.2rem;">Ваш результат: <strong>${state.score}</strong> очков</p>
        <p>${reason}</p>
        <p style="color: #666; margin-top: 20px;">Переход к рейтингу...</p>
    `;
    ui.message.innerText = '';

    setTimeout(() => {
        window.location.href = 'rating.html';
    }, 1500);
}