// 游戏设置（从localStorage加载）
let gameSettings = {
    soundType: 'metronome', // 'metronome' 或 'block' (人声始终使用)
    beat: 100, // 百分比值：50, 75, 100, 120
    playerCount: 2,
    rounds: 6
};

// 游戏状态
let gameState = {
    currentPlayer: 1,
    currentRound: 1,
    totalRounds: 4,
    isPlaying: false,
    isPaused: false,
    beatInterval: null,
    currentWord: '',
    correctCardIndex: -1,
    selectedCardIndex: -1,
    score: 0,
    playerScores: [], // 每个玩家的得分
    volume: 70, // 音量 0-100
    vibration: false // 震动开关
};

// 音频对象
let beatAudio = null; // 节拍器、木鱼或放屁（可选）
let thudAudio = null; // 撞击声（后8拍使用）
let applauseAudio = null; // 欢呼声（游戏结束时播放）
let humanSounds = []; // 存储1-8的人声音频（必须使用）
let bgmAudio = null; // 背景音乐（90 BPM）

// 初始化音频
function initAudio() {
    try {
        // 总是加载human_sounds的1-8音频
        humanSounds = [];
        const humanVolume = (gameState.volume / 100) * 0.7;
        for (let i = 1; i <= 8; i++) {
            const audio = new Audio(`human_sounds/casual-voice-man-says-${i}-${i <= 5 ? 186551 + i : i === 6 ? 209711 : i === 7 ? 209713 : 209710}.mp3`);
            audio.volume = humanVolume;
            audio.preload = 'auto';
            humanSounds.push(audio);
        }
        
        // 加载撞击声音频（后8拍使用）
        thudAudio = new Audio('sounds/thud-impact-sound-sfx-379990.mp3');
        thudAudio.volume = (gameState.volume / 100) * 0.6;
        thudAudio.preload = 'auto';
        thudAudio.load();
        
        // 根据设置选择额外的音效类型（节拍器、木鱼或放屁）
        let soundFile = 'sounds/metronome.mp3';
        if (gameSettings.soundType === 'block') {
            soundFile = 'sounds/block.mp3';
        } else if (gameSettings.soundType === 'fart') {
            soundFile = 'sounds/funny-fart-216687.mp3';
        }
        beatAudio = new Audio(soundFile);
        beatAudio.volume = (gameState.volume / 100) * 0.6;
        beatAudio.preload = 'auto';
        beatAudio.load();
        
        // 加载欢呼声音频
        applauseAudio = new Audio('sounds/applause-2-31567.mp3');
        applauseAudio.volume = (gameState.volume / 100) * 0.7;
        applauseAudio.preload = 'auto';
        applauseAudio.load();
        
        // 加载背景音乐（90 BPM）
        bgmAudio = new Audio('sounds/running-355737.mp3');
        bgmAudio.volume = (gameState.volume / 100) * 0.3; // BGM音量较低
        bgmAudio.loop = true; // 循环播放
        bgmAudio.preload = 'auto';
        bgmAudio.load();
        
        // 根据游戏速度设置BGM播放速度
        updateBGMPlaybackRate();
    } catch (e) {
        console.error('音频初始化失败:', e);
    }
}

// 更新BGM播放速度
function updateBGMPlaybackRate() {
    if (!bgmAudio) return;
    
    // 基准BPM为180，100%速度对应180 BPM
    // BGM是90 BPM，所以需要计算playbackRate
    const baseBPM = 180;
    const bgmBPM = 90;
    const percentage = gameSettings.beat || 100;
    const actualBPM = baseBPM * (percentage / 100);
    
    // playbackRate = 实际BPM / BGM原始BPM
    bgmAudio.playbackRate = actualBPM / bgmBPM;
}

// 单词和图片数据
const wordData = [
    { word: 'fog', emoji: '🌫️', image: '☁️' },
    { word: 'dog', emoji: '🐕', image: '🐶' },
    { word: 'log', emoji: '🪵', image: '🪵' },
    { word: 'cat', emoji: '🐱', image: '🐱' },
    { word: 'hat', emoji: '🎩', image: '🎩' },
    { word: 'bat', emoji: '🦇', image: '🦇' },
    { word: 'car', emoji: '🚗', image: '🚗' },
    { word: 'star', emoji: '⭐', image: '⭐' },
    { word: 'moon', emoji: '🌙', image: '🌙' },
    { word: 'sun', emoji: '☀️', image: '☀️' },
    { word: 'tree', emoji: '🌳', image: '🌳' },
    { word: 'fish', emoji: '🐟', image: '🐟' },
    { word: 'bird', emoji: '🐦', image: '🐦' },
    { word: 'book', emoji: '📖', image: '📖' },
    { word: 'ball', emoji: '⚽', image: '⚽' },
    { word: 'cake', emoji: '🎂', image: '🎂' }
];

// 初始化游戏
function initGame() {
    loadSettings();
    
    // 初始化音频
    initAudio();
    
    // 设置总轮数（固定为4轮）
    gameState.totalRounds = 4;
    document.getElementById('totalRounds').textContent = gameState.totalRounds;
    
    // 初始化玩家得分
    gameState.playerScores = [];
    for (let i = 0; i < gameSettings.playerCount; i++) {
        gameState.playerScores.push(0);
    }
    
    // 显示当前BPM和音效类型
    const bpmDisplay = document.getElementById('currentBPM');
    if (bpmDisplay) {
        bpmDisplay.textContent = (gameSettings.beat || 100) + '%';
    }
    const soundDisplay = document.getElementById('currentSound');
    if (soundDisplay) {
        if (gameSettings.soundType === 'block') {
            soundDisplay.textContent = 'Block';
        } else if (gameSettings.soundType === 'fart') {
            soundDisplay.textContent = 'Funny Fart';
        } else {
            soundDisplay.textContent = 'Metronome';
        }
    }
    
    // 显示当前玩家
    updatePlayerDisplay();
    
    // 初始化音量控制
    const volumeSlider = document.getElementById('volumeSlider');
    const volumeValue = document.getElementById('volumeValue');
    const vibrationToggle = document.getElementById('vibrationToggle');
    
    if (volumeSlider) {
        volumeSlider.value = gameState.volume;
    }
    if (volumeValue) {
        volumeValue.textContent = gameState.volume + '%';
    }
    if (vibrationToggle) {
        vibrationToggle.checked = gameState.vibration;
    }
    
    // 应用音量设置
    changeVolume(gameState.volume);
    
    // 生成卡片（根据玩家数量生成更多卡片）
    generateCards();
    
    // 自动开始游戏
    setTimeout(() => {
        startRound();
    }, 500);
}

// 加载设置
function loadSettings() {
    const saved = localStorage.getItem('gameSettings');
    if (saved) {
        const savedSettings = JSON.parse(saved);
        // 兼容旧设置，如果soundType是'human'或'none'则改为'metronome'
        let soundType = savedSettings.soundType || 'metronome';
        if (soundType === 'human' || soundType === 'none') {
            soundType = 'metronome';
        }
        gameSettings.soundType = soundType;
        // 兼容旧设置：如果是90或180，转换为百分比（90=50%, 180=100%）
        let beatValue = savedSettings.beat || 100;
        if (beatValue === 90) beatValue = 50;
        else if (beatValue === 180) beatValue = 100;
        gameSettings.beat = beatValue;
        gameSettings.playerCount = savedSettings.playerCount || 2;
        gameSettings.rounds = savedSettings.rounds || 6;
    }
    
    // 加载音量和震动设置
    if (typeof(Storage) !== "undefined") {
        const savedVolume = localStorage.getItem('gameVolume');
        const savedVibration = localStorage.getItem('gameVibration');
        if (savedVolume) {
            gameState.volume = parseInt(savedVolume);
        }
        if (savedVibration) {
            gameState.vibration = savedVibration === 'true';
        }
    }
}

// 更新玩家显示
function updatePlayerDisplay() {
    const playerDisplay = document.getElementById('currentPlayer');
    if (playerDisplay) {
        playerDisplay.textContent = gameState.currentPlayer || 1;
    }
}

// 生成卡片
function generateCards() {
    const cardsGrid = document.getElementById('cardsGrid');
    cardsGrid.innerHTML = '';
    
    // 随机选择8个单词
    const shuffled = [...wordData].sort(() => Math.random() - 0.5).slice(0, 8);
    
    // 随机选择一个作为正确答案
    gameState.correctCardIndex = Math.floor(Math.random() * 8);
    gameState.currentWord = shuffled[gameState.correctCardIndex].word;
    
    // 创建8张卡片
    shuffled.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.index = index;
        card.dataset.word = item.word;
        
        // 卡片内容：图片和单词
        card.innerHTML = `
            <div class="card-image">${item.image}</div>
            <div class="card-word">${item.word}</div>
        `;
        
        // 移除点击功能，卡片仅用于显示
        // card.addEventListener('click', () => selectCard(index));
        
        cardsGrid.appendChild(card);
    });
    
    // 不再显示提示文字（已删除promptWord）
}

// 选择卡片
function selectCard(index) {
    if (!gameState.isPlaying) return;
    
    // 移除之前的选择
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('selected');
    });
    
    // 添加新选择
    const card = document.querySelector(`.card[data-index="${index}"]`);
    card.classList.add('selected');
    gameState.selectedCardIndex = index;
    
    // 检查答案
    setTimeout(() => {
        checkAnswer();
    }, 500);
}

// 检查答案
function checkAnswer() {
    const cards = document.querySelectorAll('.card');
    
    if (gameState.selectedCardIndex === gameState.correctCardIndex) {
        // 正确答案
        cards[gameState.selectedCardIndex].classList.add('correct');
        // 更新当前玩家的得分
        if (gameState.playerScores[gameState.currentPlayer - 1] !== undefined) {
            gameState.playerScores[gameState.currentPlayer - 1]++;
        }
        
        // 不自动进入下一轮，等待16拍循环自动换
        // 但可以显示反馈
    } else {
        // 错误答案
        cards[gameState.selectedCardIndex].classList.add('wrong');
        cards[gameState.correctCardIndex].classList.add('correct');
        
        // 不自动进入下一轮，等待16拍循环自动换
        // 但可以显示反馈
    }
}

// 下一轮（每16拍自动调用）
function nextRound() {
    // 清除卡片状态
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('selected', 'correct', 'wrong', 'highlight');
    });
    
    // 移动到下一个玩家
    gameState.currentPlayer++;
    
    // 如果所有玩家都完成了一轮，进入下一轮
    if (gameState.currentPlayer > gameSettings.playerCount) {
        gameState.currentPlayer = 1;
        gameState.currentRound++;
        
        // 显示Round X提示
        if (gameState.currentRound <= gameState.totalRounds) {
            showRoundPrompt();
        }
        
        // 如果完成所有轮次，结束游戏
        if (gameState.currentRound > gameState.totalRounds) {
            endGame();
            return;
        }
    }
    
    document.getElementById('currentRound').textContent = gameState.currentRound;
    updatePlayerDisplay();
    
    // 重置选择
    gameState.selectedCardIndex = -1;
    
    // 生成新卡片
    generateCards();
    
    // 显示新单词提示
    showWordPrompt();
}

// 显示Round X提示（已删除promptWord，不再显示）
function showRoundPrompt() {
    // 不再显示Round提示
}

// 结束游戏
function endGame() {
    if (gameState.beatInterval) {
        clearInterval(gameState.beatInterval);
        gameState.beatInterval = null;
    }
    
    // 停止所有音频
    if (beatAudio) {
        beatAudio.pause();
    }
    if (thudAudio) {
        thudAudio.pause();
    }
    if (humanSounds && humanSounds.length > 0) {
        humanSounds.forEach(audio => {
            if (audio) {
                audio.pause();
            }
        });
    }
    
    gameState.isPlaying = false;
    
    // 对游戏界面添加模糊效果
    const gameContainer = document.querySelector('.game-container');
    if (gameContainer) {
        gameContainer.classList.add('blurred');
    }
    
    // 显示结束界面
    const gameEndOverlay = document.getElementById('gameEndOverlay');
    if (gameEndOverlay) {
        gameEndOverlay.style.display = 'flex';
    }
    
    // 播放欢呼声
    if (applauseAudio) {
        applauseAudio.currentTime = 0;
        applauseAudio.play().catch(e => {
            console.log('欢呼声播放需要用户交互:', e);
        });
    }
    
    // 播放彩带动画
    showConfetti();
}

// 再玩一次
function playAgain() {
    // 停止彩带生成
    stopConfetti();
    
    // 隐藏结束界面
    const gameEndOverlay = document.getElementById('gameEndOverlay');
    if (gameEndOverlay) {
        gameEndOverlay.style.display = 'none';
    }
    
    // 移除游戏界面的模糊效果
    const gameContainer = document.querySelector('.game-container');
    if (gameContainer) {
        gameContainer.classList.remove('blurred');
    }
    
    // 清除所有彩带
    document.querySelectorAll('[style*="z-index: 9999"]').forEach(el => {
        if (el.style.position === 'fixed' && el.style.pointerEvents === 'none') {
            el.remove();
        }
    });
    
    // 停止所有音频
    if (beatAudio) {
        beatAudio.pause();
        beatAudio.currentTime = 0;
    }
    if (thudAudio) {
        thudAudio.pause();
        thudAudio.currentTime = 0;
    }
    if (applauseAudio) {
        applauseAudio.pause();
        applauseAudio.currentTime = 0;
    }
    if (bgmAudio) {
        bgmAudio.pause();
        bgmAudio.currentTime = 0;
    }
    if (humanSounds && humanSounds.length > 0) {
        humanSounds.forEach(audio => {
            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }
        });
    }
    
    // 清除节拍间隔
    if (gameState.beatInterval) {
        clearInterval(gameState.beatInterval);
        gameState.beatInterval = null;
    }
    
    // 重置游戏状态
    gameState.currentRound = 1;
    gameState.currentPlayer = 1;
    gameState.isPlaying = false;
    gameState.isPaused = false;
    gameState.selectedCardIndex = -1;
    
    // 重置玩家得分
    gameState.playerScores = [];
    for (let i = 0; i < gameSettings.playerCount; i++) {
        gameState.playerScores.push(0);
    }
    
    // 更新显示
    document.getElementById('currentRound').textContent = gameState.currentRound;
    updatePlayerDisplay();
    
    // 清除卡片状态
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('selected', 'correct', 'wrong', 'highlight');
    });
    
    // 生成新卡片
    generateCards();
    
    // 确保BGM已初始化
    if (!bgmAudio) {
        initAudio();
    }
    
    // 更新BGM播放速度（以防设置改变）
    updateBGMPlaybackRate();
    
    // 显示倒数并重新开始游戏
    showCountdown(() => {
        gameState.isPlaying = true;
        gameState.isPaused = false;
        
        // 开始播放BGM
        if (bgmAudio) {
            bgmAudio.currentTime = 0;
            const bgmPromise = bgmAudio.play();
            if (bgmPromise !== undefined) {
                bgmPromise.then(() => {
                    console.log('BGM开始播放');
                }).catch(e => {
                    console.log('BGM播放需要用户交互:', e);
                });
            }
        }
        
        startBeat();
        showWordPrompt();
    });
}

// 回到主页
function goToHome() {
    // 停止彩带生成
    stopConfetti();
    
    // 停止所有音频
    if (beatAudio) {
        beatAudio.pause();
    }
    if (thudAudio) {
        thudAudio.pause();
    }
    if (applauseAudio) {
        applauseAudio.pause();
    }
    if (humanSounds && humanSounds.length > 0) {
        humanSounds.forEach(audio => {
            if (audio) {
                audio.pause();
            }
        });
    }
    
    window.location.href = 'index.html';
}

// 彩带动画
let confettiInterval = null;

function showConfetti() {
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ff8800', '#8800ff'];
    
    // 持续生成彩带
    if (confettiInterval) {
        clearInterval(confettiInterval);
    }
    
    // 初始生成一批
    for (let i = 0; i < 50; i++) {
        setTimeout(() => {
            createConfetti(colors[Math.floor(Math.random() * colors.length)]);
        }, i * 10);
    }
    
    // 持续生成彩带（每100ms生成一个）
    confettiInterval = setInterval(() => {
        createConfetti(colors[Math.floor(Math.random() * colors.length)]);
    }, 100);
}

function stopConfetti() {
    if (confettiInterval) {
        clearInterval(confettiInterval);
        confettiInterval = null;
    }
}

function createConfetti(color) {
    const confetti = document.createElement('div');
    const size = 8 + Math.random() * 8;
    const startX = Math.random() * window.innerWidth;
    
    confetti.style.position = 'fixed';
    confetti.style.width = size + 'px';
    confetti.style.height = size + 'px';
    confetti.style.backgroundColor = color;
    confetti.style.left = startX + 'px';
    confetti.style.top = '-20px';
    confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    confetti.style.pointerEvents = 'none';
    confetti.style.zIndex = '9999';
    confetti.style.opacity = '1';
    confetti.style.boxShadow = `0 0 ${size}px ${color}`;
    
    document.body.appendChild(confetti);
    
    const angle = (Math.random() - 0.5) * 60; // -30 到 30 度
    const velocity = 3 + Math.random() * 4;
    const xVelocity = Math.sin(angle * Math.PI / 180) * velocity;
    const yVelocity = -Math.cos(angle * Math.PI / 180) * velocity;
    const rotation = Math.random() * 360;
    const rotationSpeed = (Math.random() - 0.5) * 15;
    
    let x = startX;
    let y = -20;
    let currentRotation = rotation;
    let currentYVelocity = yVelocity;
    const gravity = 0.3;
    
    const animate = () => {
        x += xVelocity;
        y += currentYVelocity;
        currentRotation += rotationSpeed;
        currentYVelocity += gravity; // 重力
        
        confetti.style.left = x + 'px';
        confetti.style.top = y + 'px';
        confetti.style.transform = `rotate(${currentRotation}deg)`;
        
        // 淡出效果
        const opacity = Math.max(0, 1 - (y / window.innerHeight));
        confetti.style.opacity = opacity;
        
        if (y < window.innerHeight + 50 && opacity > 0) {
            requestAnimationFrame(animate);
        } else {
            confetti.remove();
        }
    };
    
    animate();
}

// 重置游戏
function resetGame() {
    // 停止所有音频
    if (beatAudio) {
        beatAudio.pause();
    }
    if (thudAudio) {
        thudAudio.pause();
    }
    if (applauseAudio) {
        applauseAudio.pause();
    }
    if (gameState.beatInterval) {
        clearInterval(gameState.beatInterval);
        gameState.beatInterval = null;
    }
    
    gameState.currentRound = 1;
    gameState.currentPlayer = 1;
    gameState.isPlaying = false;
    gameState.selectedCardIndex = -1;
    
    // 重置玩家得分
    gameState.playerScores = [];
    for (let i = 0; i < gameSettings.playerCount; i++) {
        gameState.playerScores.push(0);
    }
    
    document.getElementById('currentRound').textContent = gameState.currentRound;
    updatePlayerDisplay();
    
    // 清除卡片状态
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('selected', 'correct', 'wrong', 'highlight');
    });
    
    generateCards();
    
    // 重新开始
    setTimeout(() => {
        startRound();
    }, 500);
}

// 显示倒数弹窗
function showCountdown(callback) {
    // 创建或获取倒数弹窗
    let countdownOverlay = document.getElementById('countdownOverlay');
    if (!countdownOverlay) {
        countdownOverlay = document.createElement('div');
        countdownOverlay.id = 'countdownOverlay';
        countdownOverlay.className = 'countdown-overlay';
        countdownOverlay.innerHTML = '<div class="countdown-content"><h2 id="countdownText">3</h2></div>';
        document.body.appendChild(countdownOverlay);
    }
    
    const countdownText = document.getElementById('countdownText');
    if (!countdownText) return;
    
    // 显示弹窗
    countdownOverlay.style.display = 'flex';
    
    let count = 3;
    countdownText.textContent = count.toString();
    
    const countdownInterval = setInterval(() => {
        count--;
        if (count > 0) {
            countdownText.textContent = count.toString();
        } else if (count === 0) {
            countdownText.textContent = 'GO!';
            clearInterval(countdownInterval);
            setTimeout(() => {
                // 隐藏弹窗
                countdownOverlay.style.display = 'none';
                if (callback) {
                    callback();
                }
            }, 500);
        }
    }, 1000);
}

// 开始游戏
function startRound() {
    if (gameState.isPlaying) {
        return; // 如果已经在游戏中，不重复开始
    }
    
    // 确保音频已初始化
    if (!beatAudio) {
        initAudio();
    }
    
    // 预加载音频（通过播放并立即暂停来解锁音频）
    if (beatAudio) {
        beatAudio.play().then(() => {
            beatAudio.pause();
            beatAudio.currentTime = 0;
        }).catch(e => {
            console.log('音频预加载:', e);
        });
    }
    
    // 预加载BGM（通过播放并立即暂停来解锁音频）
    if (bgmAudio) {
        bgmAudio.play().then(() => {
            bgmAudio.pause();
            bgmAudio.currentTime = 0;
        }).catch(e => {
            console.log('BGM预加载:', e);
        });
    }
    
    gameState.currentRound = 1;
    gameState.currentPlayer = 1;
    gameState.score = 0;
    
    // 初始化玩家得分
    gameState.playerScores = [];
    for (let i = 0; i < gameSettings.playerCount; i++) {
        gameState.playerScores.push(0);
    }
    
    document.getElementById('currentRound').textContent = gameState.currentRound;
    updatePlayerDisplay();
    
    // 生成卡片
    generateCards();
    
    // 显示倒数，然后开始游戏
    showCountdown(() => {
        gameState.isPlaying = true;
        gameState.isPaused = false;
        
        // 确保BGM已初始化
        if (!bgmAudio) {
            initAudio();
        }
        
        // 更新BGM播放速度并播放
        if (bgmAudio) {
            updateBGMPlaybackRate();
            bgmAudio.currentTime = 0;
            const bgmPromise = bgmAudio.play();
            if (bgmPromise !== undefined) {
                bgmPromise.then(() => {
                    console.log('BGM开始播放，playbackRate:', bgmAudio.playbackRate);
                }).catch(e => {
                    console.log('BGM播放需要用户交互:', e);
                });
            }
        }
        
        // 开始节拍并提示单词
        startBeat();
        showWordPrompt();
    });
}

// 显示单词提示（已移除，不再显示）
function showWordPrompt() {
    // 不再显示单词提示
}

// 重置游戏
function resetGame() {
    if (gameState.beatInterval) {
        clearInterval(gameState.beatInterval);
        gameState.beatInterval = null;
    }
    
    // 停止音频
    if (beatAudio) {
        beatAudio.pause();
        beatAudio.currentTime = 0;
    }
    if (thudAudio) {
        thudAudio.pause();
        thudAudio.currentTime = 0;
    }
    
    gameState.isPlaying = false;
    gameState.selectedCardIndex = -1;
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('selected', 'correct', 'wrong');
    });
}

// 开始节拍
function startBeat() {
    const beatSpeaker = document.getElementById('beatSpeaker');
    const beatWaves = document.getElementById('beatWaves');
    // 将百分比转换为实际BPM（基准180 BPM，100% = 180 BPM）
    const beatPercent = gameSettings.beat || 100;
    const bpm = Math.round(180 * (beatPercent / 100)); // 50%=90, 75%=135, 100%=180, 120%=216
    const interval = 60000 / bpm; // 转换为毫秒
    
    let beatCount = 0; // 总节拍计数
    let cycleCount = 0; // 16拍循环计数 (0-15)
    let shouldNextRound = false; // 标记是否需要在下一拍跳转
    
    
           gameState.beatInterval = setInterval(() => {
               // 如果游戏暂停，不执行节拍逻辑
               if (gameState.isPaused) {
                   return;
               }
               
               // 节拍动画（每拍都显示）
               beatSpeaker.classList.add('active');
               beatWaves.classList.add('active');
               
               setTimeout(() => {
                   beatSpeaker.classList.remove('active');
                   beatWaves.classList.remove('active');
               }, 200);
        
               // 判断是在前8拍还是后8拍
               if (cycleCount < 8) {
                   // 前8拍：总是播放human_sounds的音频
                   if (humanSounds.length > 0) {
                       const soundIndex = cycleCount; // 0-7对应1-8
                       if (humanSounds[soundIndex]) {
                           try {
                               humanSounds[soundIndex].currentTime = 0;
                               const playPromise = humanSounds[soundIndex].play();
                               if (playPromise !== undefined) {
                                   playPromise.catch(e => {
                                       console.log('人声音频播放需要用户交互:', e);
                                   });
                               }
                           } catch (e) {
                               console.error('播放人声音频失败:', e);
                           }
                       }
                   }
                   
                   // 显示当前拍对应的卡片单词
                   const cards = document.querySelectorAll('.card');
                   const cardIndex = cycleCount; // 0-7对应8张卡片
                   const promptWord = document.getElementById('promptWord');
                   if (cards[cardIndex] && promptWord) {
                       const cardWord = cards[cardIndex].querySelector('.card-word');
                       if (cardWord) {
                           promptWord.textContent = cardWord.textContent;
                       }
                   }
                   
                   // 如果选择了节拍器或木鱼，同时播放
                   if (beatAudio) {
                       try {
                           beatAudio.currentTime = 0;
                           const playPromise = beatAudio.play();
                           if (playPromise !== undefined) {
                               playPromise.catch(e => {
                                   console.log('节拍音频播放需要用户交互:', e);
                               });
                           }
                       } catch (e) {
                           console.error('播放节拍音频失败:', e);
                       }
                   }
               } else {
            // 后8拍：播放撞击声（每拍一个）+ 按顺序高亮8张卡片
            // 计算当前应该高亮哪张卡片（cycleCount - 8，范围0-7）
            const highlightIndex = cycleCount - 8;
            const cards = document.querySelectorAll('.card');
            
            // 播放撞击声（每拍一个）
            if (thudAudio) {
                try {
                    thudAudio.currentTime = 0;
                    const playPromise = thudAudio.play();
                    if (playPromise !== undefined) {
                        playPromise.catch(e => {
                            console.log('撞击声音频播放需要用户交互:', e);
                        });
                    }
                } catch (e) {
                    console.error('播放撞击声音频失败:', e);
                }
            }
            
            // 清除所有卡片的高亮
            cards.forEach(card => {
                card.classList.remove('highlight');
            });
            
            // 高亮当前卡片
            if (cards[highlightIndex]) {
                cards[highlightIndex].classList.add('highlight');
            }
            
            // 后8拍不需要显示单词（已删除promptWord）
            
            // 如果选择了节拍器、木鱼或放屁，可以继续播放
            if (beatAudio) {
                try {
                    beatAudio.currentTime = 0;
                    const playPromise = beatAudio.play();
                    if (playPromise !== undefined) {
                        playPromise.catch(e => {
                            console.log('节拍音频播放需要用户交互:', e);
                        });
                    }
                } catch (e) {
                    console.error('播放节拍音频失败:', e);
                }
            }
        }
        
        // 检查是否需要跳转到下一轮（在下一个八拍的第一拍执行）
        if (shouldNextRound && gameState.isPlaying) {
            shouldNextRound = false;
            cycleCount = 0; // 重置循环计数
            nextRound();
            // 继续执行当前拍，不return，让这一拍正常播放
        }
        
        beatCount++;
        cycleCount++;
        
        // 每16拍循环一次（8拍播放 + 8拍空拍）
        if (cycleCount >= 16) {
            // 第16拍（第二个八拍的最后一拍）完整播放
            // 标记在下一拍（下一个八拍的第一拍）跳转
            if (gameState.isPlaying) {
                shouldNextRound = true;
                cycleCount = 0; // 重置循环计数，下一拍会从0开始
            }
        }
        
        // 每4拍提示一次单词（在节拍上说单词）
        if (beatCount % 4 === 0 && gameState.isPlaying) {
            showWordPrompt();
        }
    }, interval);
}

// 暂停/继续游戏
function togglePause() {
    const pauseBtn = document.getElementById('pauseBtn');
    
    if (gameState.isPlaying) {
        // 暂停游戏
        if (gameState.beatInterval) {
            clearInterval(gameState.beatInterval);
            gameState.beatInterval = null;
        }
        
        // 停止所有音频
        if (beatAudio) {
            beatAudio.pause();
        }
        if (thudAudio) {
            thudAudio.pause();
        }
        // 停止所有人声音频
        if (humanSounds && humanSounds.length > 0) {
            humanSounds.forEach(audio => {
                if (audio) {
                    audio.pause();
                }
            });
        }
        
        gameState.isPlaying = false;
        if (pauseBtn) {
            pauseBtn.textContent = '继续';
        }
    } else {
        // 继续游戏
        gameState.isPlaying = true;
        if (pauseBtn) {
            pauseBtn.textContent = '暂停';
        }
        
        // 重新开始节拍
        startBeat();
    }
}

// 返回设置（已移除，现在通过菜单返回主页）
// 保留函数以防其他地方调用
function goToSettings() {
    goToHome();
}

// 显示/隐藏菜单
function toggleMenu() {
    const pauseOverlay = document.getElementById('pauseOverlay');
    const gameContainer = document.querySelector('.game-container');
    
    if (!pauseOverlay) {
        console.error('pauseOverlay not found');
        return;
    }
    
    const isVisible = pauseOverlay.style.display === 'flex';
    
    if (!isVisible) {
        // 显示菜单并暂停游戏
        pauseOverlay.style.display = 'flex';
        if (gameContainer) {
            gameContainer.classList.add('blurred');
        }
        
        if (gameState.isPlaying && !gameState.isPaused) {
            // 如果游戏正在运行，暂停它
            gameState.isPaused = true;
            
            // 暂停所有音频
            if (beatAudio) {
                beatAudio.pause();
            }
            if (thudAudio) {
                thudAudio.pause();
            }
            if (bgmAudio) {
                bgmAudio.pause();
            }
            if (humanSounds && humanSounds.length > 0) {
                humanSounds.forEach(audio => {
                    if (audio) {
                        audio.pause();
                    }
                });
            }
        }
    } else {
        // 隐藏菜单
        pauseOverlay.style.display = 'none';
        if (gameContainer) {
            gameContainer.classList.remove('blurred');
        }
        
        // 如果游戏之前是运行状态，继续游戏
        if (gameState.isPlaying && gameState.isPaused) {
            resumeGame();
        }
    }
}

// 继续游戏
function resumeGame() {
    const pauseOverlay = document.getElementById('pauseOverlay');
    const gameContainer = document.querySelector('.game-container');
    
    pauseOverlay.style.display = 'none';
    if (gameContainer) {
        gameContainer.classList.remove('blurred');
    }
    
    if (gameState.isPlaying && gameState.isPaused) {
    // 显示倒数，然后恢复游戏
    showCountdown(() => {
        gameState.isPaused = false;
        
        // 确保BGM已初始化
        if (!bgmAudio) {
            initAudio();
        }
        
        // 更新BGM播放速度
        updateBGMPlaybackRate();
        
        // 恢复BGM播放
        if (bgmAudio) {
            const bgmPromise = bgmAudio.play();
            if (bgmPromise !== undefined) {
                bgmPromise.then(() => {
                    console.log('BGM恢复播放');
                }).catch(e => {
                    console.log('BGM播放需要用户交互:', e);
                });
            }
        }
        
        // 不要在这里播放其他音频，让节拍循环自然恢复
        // 音频会在 startBeat() 的 setInterval 中按节拍播放
    });
    }
}

// 重新开始游戏
function restartGame() {
    // 停止彩带生成（如果正在播放）
    stopConfetti();
    
    // 隐藏暂停菜单
    const pauseOverlay = document.getElementById('pauseOverlay');
    const gameContainer = document.querySelector('.game-container');
    
    if (pauseOverlay) {
        pauseOverlay.style.display = 'none';
    }
    if (gameContainer) {
        gameContainer.classList.remove('blurred');
    }
    
    // 停止所有音频
    if (beatAudio) {
        beatAudio.pause();
        beatAudio.currentTime = 0;
    }
    if (thudAudio) {
        thudAudio.pause();
        thudAudio.currentTime = 0;
    }
    if (applauseAudio) {
        applauseAudio.pause();
        applauseAudio.currentTime = 0;
    }
    if (bgmAudio) {
        bgmAudio.pause();
        bgmAudio.currentTime = 0;
    }
    if (humanSounds && humanSounds.length > 0) {
        humanSounds.forEach(audio => {
            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }
        });
    }
    
    // 清除节拍间隔
    if (gameState.beatInterval) {
        clearInterval(gameState.beatInterval);
        gameState.beatInterval = null;
    }
    
    // 重置游戏状态
    gameState.currentRound = 1;
    gameState.currentPlayer = 1;
    gameState.isPlaying = false;
    gameState.isPaused = false;
    gameState.selectedCardIndex = -1;
    
    // 重置玩家得分
    gameState.playerScores = [];
    for (let i = 0; i < gameSettings.playerCount; i++) {
        gameState.playerScores.push(0);
    }
    
    // 更新显示
    document.getElementById('currentRound').textContent = gameState.currentRound;
    updatePlayerDisplay();
    
    // 清除卡片状态
    document.querySelectorAll('.card').forEach(card => {
        card.classList.remove('selected', 'correct', 'wrong', 'highlight');
    });
    
    // 生成新卡片
    generateCards();
    
    // 更新BGM播放速度（以防设置改变）
    updateBGMPlaybackRate();
    
    // 重新开始游戏
    setTimeout(() => {
        startRound();
    }, 500);
}

// 改变音量
function changeVolume(value) {
    gameState.volume = parseInt(value);
    const volumeValue = document.getElementById('volumeValue');
    if (volumeValue) {
        volumeValue.textContent = value + '%';
    }
    
    // 应用音量到所有音频
    const volume = value / 100;
    if (beatAudio) {
        beatAudio.volume = volume * 0.6;
    }
    if (thudAudio) {
        thudAudio.volume = volume * 0.6;
    }
    if (applauseAudio) {
        applauseAudio.volume = volume * 0.7;
    }
    if (bgmAudio) {
        bgmAudio.volume = volume * 0.3; // BGM音量较低
    }
    if (humanSounds && humanSounds.length > 0) {
        humanSounds.forEach(audio => {
            if (audio) {
                audio.volume = volume * 0.7;
            }
        });
    }
    
    // 保存到localStorage
    if (typeof(Storage) !== "undefined") {
        localStorage.setItem('gameVolume', value);
    }
}

// 切换震动
function toggleVibration(enabled) {
    gameState.vibration = enabled;
    
    // 保存到localStorage
    if (typeof(Storage) !== "undefined") {
        localStorage.setItem('gameVibration', enabled ? 'true' : 'false');
    }
    
    // 如果启用震动，测试一下
    if (enabled && navigator.vibrate) {
        navigator.vibrate(50);
    }
}

// 回到主页
function goToHome() {
    // 停止彩带生成
    stopConfetti();
    
    // 停止所有音频
    if (beatAudio) {
        beatAudio.pause();
    }
    if (thudAudio) {
        thudAudio.pause();
    }
    if (applauseAudio) {
        applauseAudio.pause();
    }
    if (humanSounds && humanSounds.length > 0) {
        humanSounds.forEach(audio => {
            if (audio) {
                audio.pause();
            }
        });
    }
    
    window.location.href = 'index.html';
}

// 停止彩带
function stopConfetti() {
    if (confettiInterval) {
        clearInterval(confettiInterval);
        confettiInterval = null;
    }
}

// 页面加载时初始化
window.addEventListener('DOMContentLoaded', () => {
    initGame();
});
