let state = {
    playerName: localStorage.getItem('current_player') || 'Игрок',
    score: 0,
    level: 1,
    round: 0,
    maxRounds: 3,
    timeLeft: 60,
    timerId: null,
    currentQuestion: null,
    currentPool: [],
    isGameOver: false,
    activeLine: null,
    lines: []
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
        finishGame('Вы прошли все уровни!');
        return;
    }

    state.level = level;
    state.round = 0;
    ui.level.innerText = state.level;

    if (level === 1) state.currentPool = [...DATA.syllables].sort(() => 0.5 - Math.random());
    else if (level === 2) state.currentPool = [...DATA.pairs].sort(() => 0.5 - Math.random());
    else if (level === 3) state.currentPool = [...DATA.riddles].sort(() => 0.5 - Math.random());

    const timeLimits = { 1: 120, 2: 120, 3: 120 };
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
    if (window.treeTimeout) clearTimeout(window.treeTimeout);
    scheduleNextTree();

    nextRound();
}

function scheduleNextTree() {
    if (state.isGameOver) return;
    const randomDelay = Math.floor(Math.random() * 10000) + 5000;

    window.treeTimeout = setTimeout(() => {
        spawnRandomAnimal();
        scheduleNextTree(); 
    }, randomDelay);
}

function nextRound() {
    if (state.isGameOver) return;
    
    if (state.round >= state.maxRounds) {
        stopTimer();
        showFireworks();
        ui.message.className = 'msg success';
        ui.message.innerText = `Уровень ${state.level} пройден!`;
        ui.area.innerHTML = '';
        
        setTimeout(() => {
            startLevel(state.level + 1);
        }, 2500);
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
    if (!item) return;

    state.currentQuestion = item;
    state.currentAnswer = [];

    const imagesContainer = document.createElement('div');
    imagesContainer.style.position = 'relative';
    imagesContainer.style.width = '100%';
    imagesContainer.style.height = '200px';
    imagesContainer.style.marginBottom = '20px';
    imagesContainer.style.borderBottom = '2px dashed rgba(34, 197, 94, 0.5)';
    ui.area.appendChild(imagesContainer);

        item.images.forEach((imgSrc, index) => {
        const img = document.createElement('img');
        img.src = imgSrc;
        img.className = 'chaos-img';
        const randomTop = Math.floor(Math.random() * 80); 
        const randomLeft = 10 + (index * 25) + Math.floor(Math.random() * 15); 
        const randomRotation = Math.floor(Math.random() * 360); 
        
        img.style.position = 'absolute';
        img.style.top = `${randomTop}px`;
        img.style.left = `${randomLeft}%`;
        img.style.transform = `rotate(${randomRotation}deg)`;
        img.draggable = true;
        img.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', index);
        });
        img.onclick = () => {
            if (state.isGameOver) return;
            const currentRotation = parseInt(img.style.transform.replace('rotate(', '').replace('deg)', '')) || 0;
            img.style.transform = `rotate(${currentRotation + 90}deg)`;
        };
        
        imagesContainer.appendChild(img);
    });
    imagesContainer.addEventListener('dragover', (e) => e.preventDefault());
    imagesContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        if (state.isGameOver) return;
        const index = e.dataTransfer.getData('text/plain');
        if (index !== null) {
            const img = imagesContainer.children[index];
            if (img) {
                const rect = imagesContainer.getBoundingClientRect();
                img.style.left = `${e.clientX - rect.left - 40}px`;
                img.style.top = `${e.clientY - rect.top - 40}px`;
            }
        }
    });


    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Наведи порядок! Кликни по картинкам, чтобы выпрямить их. Затем собери ответ из слогов:`;
    ui.area.appendChild(desc);

    const slots = document.createElement('div');
    slots.className = 'answer-slots';
    slots.id = 'slots';
    item.parts.forEach(() => {
        const s = document.createElement('div');
        s.className = 'slot';
        slots.appendChild(s);
    });
    ui.area.appendChild(slots);

    const container = document.createElement('div');
    container.className = 'syllables-container';
    const allParts = [...item.parts, ...item.fakeParts];
    const shuffled = allParts.sort(() => 0.5 - Math.random());
    
    shuffled.forEach(part => {
        const btn = document.createElement('button');
        btn.className = 'syllable-btn';
        btn.innerText = part;
        btn.onclick = () => {
            if (state.isGameOver) return;
            if (state.currentAnswer.length < item.parts.length) {
                state.currentAnswer.push(part);
                const slot = document.querySelectorAll('.slot')[state.currentAnswer.length - 1];
                slot.innerText = part;
                slot.classList.add('pop-anim');
                btn.disabled = true;

                if (state.currentAnswer.length === item.parts.length) {
                    if (state.currentAnswer.join('') === item.answer) {
                        addScore(100);
                        ui.message.className = 'msg success';
                        ui.message.innerText = 'Правильно! +100 очков';
                        document.querySelectorAll('.syllable-btn').forEach(b => b.disabled = true);
                        setTimeout(() => { ui.message.innerText = ''; nextRound(); }, 800);
                    } else {
                        addScore(-50);
                        ui.message.className = 'msg error';
                        ui.message.innerText = 'Неправильно! Штраф -50 очков.';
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
    const roundPairs = state.currentPool.slice((state.round - 1) * 4, (state.round - 1) * 4 + 4);
    if (roundPairs.length === 0) return;
    
    state.currentQuestion = roundPairs;
    state.matches = 0;

    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Соедини слова и определения. Зажми слово и веди линию к определению.`;
    ui.area.appendChild(desc);

    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.width = '100%';
    
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'lines-svg';
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.pointerEvents = 'none';
    svg.style.zIndex = '-1';
    wrapper.appendChild(svg);

    const board = document.createElement('div');
    board.className = 'chaos-board-2';
    
    const allElements = [];
    roundPairs.forEach(pair => {
        allElements.push({ text: pair.word, type: 'word', id: pair.word });
        allElements.push({ text: pair.def, type: 'def', id: pair.word });
    });
    
    allElements.sort(() => 0.5 - Math.random());

    const placedPositions = [];

    allElements.forEach((el) => {
        const div = document.createElement('div');
        div.className = 'chaos-node-2 ' + (el.type === 'word' ? 'node-word-2' : 'node-def-2');
        div.innerText = el.text;
        div.dataset.id = el.id;
        div.dataset.type = el.type;
        div.style.zIndex = '999';
        let validPosition = false;
        let top, left;

        while (!validPosition) {
            top = Math.random() * 80 + 5; 
            left = Math.random() * 80 + 5;
            validPosition = placedPositions.every(pos => {
                return Math.abs(pos.top - top) > 15 || Math.abs(pos.left - left) > 25;
            });
        }

        placedPositions.push({ top, left });

        div.style.position = 'absolute';
        div.style.top = `${top}%`;
        div.style.left = `${left}%`;
        
        const rotate = Math.random() * 10 - 5;
        div.style.transform = `rotate(${rotate}deg)`;

        div.onmousedown = (e) => {
            if (state.isGameOver || el.type !== 'word' || div.classList.contains('matched-node-2')) return;
            
            const boardRect = board.getBoundingClientRect();
            const startX = e.clientX - boardRect.left;
            const startY = e.clientY - boardRect.top;

            const tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            tempLine.setAttribute('x1', startX);
            tempLine.setAttribute('y1', startY);
            tempLine.setAttribute('x2', startX);
            tempLine.setAttribute('y2', startY);
            tempLine.setAttribute('stroke', '#6c947c');
            tempLine.setAttribute('stroke-width', '4');
            tempLine.setAttribute('stroke-dasharray', '5,5');
            svg.appendChild(tempLine);

            const mouseMoveHandler = (moveEvent) => {
                const currentX = moveEvent.clientX - boardRect.left;
                const currentY = moveEvent.clientY - boardRect.top;
                tempLine.setAttribute('x2', currentX);
                tempLine.setAttribute('y2', currentY);
            };

            const mouseUpHandler = (upEvent) => {
                document.removeEventListener('mousemove', mouseMoveHandler);
                document.removeEventListener('mouseup', mouseUpHandler);
                tempLine.remove();
                const targetEl = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
                
                if (targetEl && targetEl.classList.contains('chaos-node-2') && targetEl.dataset.type === 'def') {
                    const endRect = targetEl.getBoundingClientRect();
                    const endX = endRect.left + endRect.width / 2 - boardRect.left;
                    const endY = endRect.top + endRect.height / 2 - boardRect.top;

                    if (targetEl.dataset.id === el.id) {
                        const finalLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                        finalLine.setAttribute('x1', startX);
                        finalLine.setAttribute('y1', startY);
                        finalLine.setAttribute('x2', endX);
                        finalLine.setAttribute('y2', endY);
                        finalLine.setAttribute('stroke', '#22c55e');
                        finalLine.setAttribute('stroke-width', '4');
                        svg.appendChild(finalLine);
                        
                        div.classList.add('matched-node-2');
                        targetEl.classList.add('matched-node-2');
                        addScore(50);
                        state.matches++;

                        if (state.matches === state.currentQuestion.length) {
                            setTimeout(() => nextRound(), 500);
                        }
                    } else {
                        targetEl.classList.add('shake-anim');
                        setTimeout(() => targetEl.classList.remove('shake-anim'), 500);
                        addScore(-20);
                    }
                }
            };

            document.addEventListener('mousemove', mouseMoveHandler);
            document.addEventListener('mouseup', mouseUpHandler);
        };

        board.appendChild(div);
    });
    
    wrapper.appendChild(board);
    ui.area.appendChild(wrapper);
}

function drawLine(startEl, endEl) {
    const svg = document.getElementById('lines-svg');
    const board = document.querySelector('.chaos-board-2');
    if (!svg || !board) return;

    const boardRect = board.getBoundingClientRect();
    const startRect = startEl.getBoundingClientRect();
    const endRect = endEl.getBoundingClientRect();
    const x1 = startRect.left + startRect.width / 2 - boardRect.left;
    const y1 = startRect.top + startRect.height / 2 - boardRect.top;
    const x2 = endRect.left + endRect.width / 2 - boardRect.left;
    const y2 = endRect.top + endRect.height / 2 - boardRect.top;

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', '#22c55e');
    line.setAttribute('stroke-width', '4');
    line.setAttribute('stroke-linecap', 'round');
    
    const length = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    line.style.strokeDasharray = length;
    line.style.strokeDashoffset = length;
    line.style.animation = 'drawLine 0.4s ease forwards';

    svg.appendChild(line);
}

function generateRiddleTask() {
    const item = state.currentPool[state.round - 1];
    state.currentQuestion = item;

    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Собери загадку из кусочков (кликни по ним в правильном порядке), а затем впиши отгадку:`;
    ui.area.appendChild(desc);

    const assembled = document.createElement('div');
    assembled.className = 'assembled-riddle';
    assembled.id = 'assembled';
    ui.area.appendChild(assembled);
    const piecesContainer = document.createElement('div');
    piecesContainer.className = 'pieces-container';
    const shuffledParts = [...item.textParts].sort(() => 0.5 - Math.random());
    
    shuffledParts.forEach((part, index) => {
        const btn = document.createElement('button');
        btn.className = 'riddle-piece';
        btn.innerText = part;
        btn.dataset.originalIndex = item.textParts.indexOf(part);
        
        btn.onclick = () => {
            if (state.isGameOver) return;
            const currentPieces = assembled.children.length;
            if (parseInt(btn.dataset.originalIndex) === currentPieces) {
                btn.remove();
                const span = document.createElement('span');
                span.innerText = part + ' ';
                span.className = 'pop-anim';
                assembled.appendChild(span);
                addScore(20);

                if (assembled.children.length === item.textParts.length) {
                    showRiddleAnswerInput(item);
                }
            } else {
                addScore(-10);
                btn.classList.add('shake-anim');
                setTimeout(() => btn.classList.remove('shake-anim'), 500);
            }
        };
        
        piecesContainer.appendChild(btn);
    });

    ui.area.appendChild(piecesContainer);
}

function showRiddleAnswerInput(item) {
    const inputContainer = document.createElement('div');
    inputContainer.className = 'riddle-answer-container';
    inputContainer.style.marginTop = '20px';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'riddle-input';
    input.placeholder = 'Введи отгадку...';
    input.id = 'riddle-input';

    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.innerText = 'Проверить';
    btn.style.marginLeft = '10px';

    const hintBtn = document.createElement('button');
    hintBtn.className = 'btn btn-secondary';
    hintBtn.innerText = 'Подсказка (-20)';
    hintBtn.style.marginLeft = '10px';
    hintBtn.onclick = () => {
        if (state.isGameOver) return;
        hintBtn.disabled = true;
        hintBtn.innerText = `Подсказка: ${item.hint}`;
        addScore(-20);
    };

    const checkAnswer = () => {
        if (state.isGameOver) return;
        const val = input.value.trim().toLowerCase();
        if (!val) return;

        if (val === item.answer.toLowerCase()) {
            addScore(150);
            input.disabled = true;
            btn.disabled = true;
            hintBtn.disabled = true;
            ui.message.className = 'msg success';
            ui.message.innerText = 'Правильно! +150 очков';
            setTimeout(() => { ui.message.innerText = ''; nextRound(); }, 800);
        } else {
            addScore(-30);
            input.value = '';
            input.classList.add('shake-anim');
            ui.message.className = 'msg error';
            ui.message.innerText = 'Неправильно! Штраф -30 очков.';
            setTimeout(() => input.classList.remove('shake-anim'), 500);
        }
    };

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') checkAnswer();
    });
    btn.onclick = checkAnswer;

    inputContainer.appendChild(input);
    inputContainer.appendChild(btn);
    inputContainer.appendChild(hintBtn);
    ui.area.appendChild(inputContainer);
    input.focus();
}

function showFireworks() {
    const container = document.createElement('div');
    container.className = 'fireworks-container';
    document.body.appendChild(container);

    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'firework-particle';
        const angle = Math.random() * Math.PI * 2;
        const distance = 100 + Math.random() * 200;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance;
        
        particle.style.setProperty('--x', `${x}px`);
        particle.style.setProperty('--y', `${y}px`);
        particle.style.left = '50%';
        particle.style.top = '50%';
        particle.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 60%)`;
        
        container.appendChild(particle);
    }

    setTimeout(() => container.remove(), 2000);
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
    if (window.treeTimeout) clearTimeout(window.treeTimeout);
    stopTimer();
    if (ui.skipBtn) ui.skipBtn.disabled = true;

    try {
        const STORAGE_KEY = 'hat_game_ratings';
        let ratings = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        ratings.push({ name: state.playerName || 'Игрок', score: state.score, level: state.level, date: new Date().toLocaleDateString() });
        ratings.sort((a, b) => b.score - a.score);
        ratings = ratings.slice(0, 10);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
    } catch (e) { console.error('ОШИБКА СОХРАНЕНИЯ:', e); }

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

function spawnRandomAnimal() {
    if (state.isGameOver) return;
    const animal = document.createElement('div');
    animal.className = 'css-christmas-tree';
    animal.innerHTML = `
        <div class="tree-star">★</div>
        <div class="tree-tier tier-top">
            <div class="tree-ornament orn-pink"></div>
        </div>
        <div class="tree-tier tier-mid">
            <div class="tree-ornament orn-blue"></div>
            <div class="tree-ornament orn-orange"></div>
        </div>
        <div class="tree-tier tier-bot">
            <div class="tree-ornament orn-pink"></div>
            <div class="tree-ornament orn-blue"></div>
        </div>
        <div class="tree-trunk"></div>
    `;

    const size = 150; 
    const randomX = Math.random() * (window.innerWidth - size);
    const randomY = Math.random() * (window.innerHeight - size);
    
    animal.style.left = `${randomX}px`;
    animal.style.top = `${randomY}px`;

    animal.onclick = (e) => {
        e.stopPropagation();
        if (state.isGameOver) return;
        addScore(20);
        animal.style.animation = 'treeSpinOut 0.6s ease-in forwards';
        setTimeout(() => animal.remove(), 600);
    };

    setTimeout(() => {
        if (animal.parentNode) {
            animal.style.animation = 'treeFadeOut 0.3s ease forwards';
            setTimeout(() => animal.remove(), 300);
        }
    }, 5000);

    document.body.appendChild(animal);
}
