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
    lines: [],
    matches: 0
};

let isPaused = false;

const ui = {
    name: document.getElementById('player-name'),
    level: document.getElementById('level-display'),
    score: document.getElementById('score-display'),
    timer: document.getElementById('timer-display'),
    area: document.getElementById('game-area'),
    message: document.getElementById('game-message'),
    skipBtn: document.getElementById('skip-level'),
    pauseBtn: document.getElementById('btn-pause')
};

window.onload = () => {
    ui.name.innerText = state.playerName;
    const startLvl = parseInt(localStorage.getItem('start_level')) || 1;
    state.level = startLvl;
    state.score = 0;
    state.isGameOver = false;
    isPaused = false;
    ui.score.innerText = state.score;
    
    ui.skipBtn.onclick = () => {
        if (!state.isGameOver) finishGame('Вы завершили игру досрочно');
    };
    
    if (ui.pauseBtn) ui.pauseBtn.onclick = togglePause;

    document.querySelectorAll('.level-jump').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (isPaused) togglePause();
            const level = parseInt(e.target.dataset.level);
            if (confirm(`Перейти на уровень ${level}? Текущий прогресс уровня сбросится.`)) {
                stopTimer();
                state.isGameOver = false;
                state.score = 0;
                ui.score.innerText = state.score;
                startLevel(level);
            }
        });
    });
    
    startLevel(startLvl);
};

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function togglePause() {
    if (state.isGameOver) return;
    isPaused = !isPaused;
    const btn = document.getElementById('btn-pause');
    
    if (isPaused) {
        stopTimer();
        btn.innerText = '▶ Продолжить';
        const overlay = document.createElement('div');
        overlay.className = 'pause-overlay';
        overlay.id = 'pause-overlay';
        overlay.innerHTML = '<h2>Пауза</h2>';
        const resumeBtn = document.createElement('button');
        resumeBtn.className = 'btn';
        resumeBtn.innerText = 'Продолжить';
        resumeBtn.onclick = togglePause;
        overlay.appendChild(resumeBtn);
        document.body.appendChild(overlay);
    } else {
        btn.innerText = '⏸ Пауза';
        const overlay = document.getElementById('pause-overlay');
        if (overlay) overlay.remove();
        if (!state.isGameOver) {
            state.timerId = setInterval(() => {
                if (state.isGameOver || isPaused) return;
                state.timeLeft--;
                updateTimerDisplay();
                if (state.timeLeft <= 0) {
                    stopTimer();
                    finishGame('Время вышло!');
                }
            }, 1000);
        }
    }
}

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

    if (level === 1) state.currentPool = shuffleArray([...DATA.syllables]);
    else if (level === 2) state.currentPool = shuffleArray([...DATA.pairs]);
    else if (level === 3) state.currentPool = shuffleArray([...DATA.riddles]);

    const timeLimits = { 1: 120, 2: 120, 3: 120 };
    state.timeLeft = timeLimits[level];
    updateTimerDisplay();

    state.timerId = setInterval(() => {
        if (state.isGameOver || isPaused) return;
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
    ui.area.appendChild(imagesContainer);

    item.images.forEach((imgSrc, index) => {
        const img = document.createElement('img');
        img.src = imgSrc;
        img.className = 'chaos-img hidden';
        const randomTop = Math.floor(Math.random() * 80); 
        const randomLeft = 10 + (index * 25) + Math.floor(Math.random() * 15); 
        let currentRotation = Math.floor(Math.random() * 360); 
        
        img.style.position = 'absolute';
        img.style.top = `${randomTop}px`;
        img.style.left = `${randomLeft}%`;
        img.style.transform = `rotate(${currentRotation}deg)`;

        img.onmousedown = (e) => {
            if (state.isGameOver || isPaused) return;
            e.preventDefault();

            const rect = img.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            if (img.classList.contains('hidden')) {
                let lastX = e.clientX;
                let lastY = e.clientY;
                let shakeCount = 0;

                const onShakeMove = (moveEvent) => {
                    if (state.isGameOver || isPaused) return;
                    const dx = Math.abs(moveEvent.clientX - lastX);
                    const dy = Math.abs(moveEvent.clientY - lastY);
                    lastX = moveEvent.clientX;
                    lastY = moveEvent.clientY;

                    if (dx > 10 || dy > 10) {
                        shakeCount++;
                        const offsetX = (Math.random() * 40 - 10);
                        const offsetY = (Math.random() * 20 - 10);
                        img.style.transform = `rotate(${currentRotation}deg) translate(${offsetX}px, ${offsetY}px)`;

                        if (shakeCount >= 20) {
                            img.classList.remove('hidden');
                            img.classList.add('revealed');
                            img.style.transform = `rotate(${currentRotation}deg)`;
                            img.classList.add('pop-anim');
                            addScore(10);
                            document.removeEventListener('mousemove', onShakeMove);
                            document.removeEventListener('mouseup', onShakeUp);
                            setTimeout(() => img.classList.remove('pop-anim'), 300);
                        }
                    }
                };

                const onShakeUp = () => {
                    document.removeEventListener('mousemove', onShakeMove);
                    document.removeEventListener('mouseup', onShakeUp);
                    img.style.transform = `rotate(${currentRotation}deg)`;
                };

                document.addEventListener('mousemove', onShakeMove);
                document.addEventListener('mouseup', onShakeUp);
                return;
            }
            if (img.classList.contains('revealed')) {
                let lastAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180 / Math.PI;
                let totalRotation = 0;

                const onRotateMove = (moveEvent) => {
                    if (state.isGameOver || isPaused) return;

                    const angle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX) * 180 / Math.PI;
                    let delta = angle - lastAngle;

                    if (delta > 180) delta -= 360;
                    if (delta < -180) delta += 360;

                    lastAngle = angle;
                    totalRotation += delta;

                    const newRotation = currentRotation + totalRotation;
                    img.style.transform = `rotate(${newRotation}deg)`;
                };

                const onRotateUp = () => {
                    document.removeEventListener('mousemove', onRotateMove);
                    document.removeEventListener('mouseup', onRotateUp);
                    currentRotation += totalRotation;
                    const normalized = ((currentRotation % 360) + 360) % 360;
                    if (normalized < 20 || normalized > 340) {
                        img.style.transition = 'transform 0.3s ease';
                        img.style.transform = 'rotate(0deg)';
                        currentRotation = 0;
                        addScore(10);
                        setTimeout(() => img.style.transition = '', 300);
                    }
                };

                document.addEventListener('mousemove', onRotateMove);
                document.addEventListener('mouseup', onRotateUp);
            }
        };

        imagesContainer.appendChild(img);
    });

    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Потряси картинки мышкой, чтобы они проявились! Затем покрути их, чтобы выровнять. Собери ответ из слогов:`;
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
    const shuffled = shuffleArray(allParts);
    
    shuffled.forEach(part => {
        const btn = document.createElement('button');
        btn.className = 'syllable-btn';
        btn.innerText = part;
        btn.onclick = () => {
            if (state.isGameOver || isPaused) return;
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
            if (state.isGameOver || isPaused || el.type !== 'word' || div.classList.contains('matched-node-2')) return;
            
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

function generateRiddleTask() {
    const item = state.currentPool[state.round - 1];
    state.currentQuestion = item;

    const desc = document.createElement('div');
    desc.className = 'criteria-box';
    desc.innerText = `Перетащи кусочки в правильном порядке, затем впиши отгадку.`;
    ui.area.appendChild(desc);

    const dropZone = document.createElement('div');
    dropZone.className = 'assembled-riddle';
    dropZone.innerText = 'Перетащи сюда кусочки в правильном порядке...';
    ui.area.appendChild(dropZone);

    dropZone.addEventListener('dragover', (e) => e.preventDefault());
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        if (state.isGameOver || isPaused) return;
        
        const pieceIndex = parseInt(e.dataTransfer.getData('text/plain'));
        const piece = item.textParts[pieceIndex];
        const currentPieces = dropZone.querySelectorAll('span').length;
        
        if (pieceIndex === currentPieces) {
            if (currentPieces === 0) dropZone.innerText = '';
            const span = document.createElement('span');
            span.innerText = piece + ' ';
            span.className = 'pop-anim';
            dropZone.appendChild(span);
            addScore(20);
            
            const dragged = document.querySelector(`.riddle-piece[data-index="${pieceIndex}"]`);
            if (dragged) dragged.remove();
            
            if (dropZone.querySelectorAll('span').length === item.textParts.length) {
                showRiddleAnswerInput(item);
            }
        } else {
            addScore(-10);
            const dragged = document.querySelector(`.riddle-piece[data-index="${pieceIndex}"]`);
            if (dragged) {
                dragged.classList.add('shake-anim');
                setTimeout(() => dragged.classList.remove('shake-anim'), 500);
            }
        }
    });

    const piecesContainer = document.createElement('div');
    piecesContainer.className = 'pieces-container';

    let shuffledParts = shuffleArray([...item.textParts]);
    if (shuffledParts.every((p, i) => p === item.textParts[i])) {
        shuffledParts = shuffleArray([...item.textParts]);
    }

    shuffledParts.forEach((part) => {
        const btn = document.createElement('div');
        btn.className = 'riddle-piece';
        btn.innerText = part;
        btn.draggable = true;
        btn.dataset.index = item.textParts.indexOf(part);
        btn.style.setProperty('--rot', `${Math.random() * 10 - 5}deg`);
        
        btn.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', btn.dataset.index);
        });
        
        btn.ondblclick = () => {
            if (state.isGameOver || isPaused) return;
            btn.classList.add('shake-anim');
            setTimeout(() => btn.classList.remove('shake-anim'), 500);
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

    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.innerText = 'Проверить';
    btn.style.marginLeft = '10px';

    const hintBtn = document.createElement('button');
    hintBtn.className = 'btn btn-secondary';
    hintBtn.innerText = 'Подсказка (-20)';
    hintBtn.style.marginLeft = '10px';
    hintBtn.onclick = () => {
        if (state.isGameOver || isPaused) return;
        hintBtn.disabled = true;
        hintBtn.innerText = `Подсказка: ${item.hint}`;
        addScore(-20);
    };

    const checkAnswer = () => {
        if (state.isGameOver || isPaused) return;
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
        animal.style.animation = 'treeSpinOut 0.6s ease in forwards';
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
