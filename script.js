// 游戏设置存储
let gameSettings = {
    soundType: 'metronome', // 'metronome' 或 'block' (人声始终使用)
    beat: 100, // 百分比值：50, 75, 100, 120
    playerCount: 2,
    rounds: 4
};

// 从localStorage加载设置
function loadSettings() {
    const saved = localStorage.getItem('gameSettings');
    if (saved) {
        gameSettings = JSON.parse(saved);
    }
}

// 保存设置到localStorage
function saveSettings() {
    localStorage.setItem('gameSettings', JSON.stringify(gameSettings));
}

// 初始化设置页面
function initSettings() {
    loadSettings();
    
    // 设置beat按钮
    document.querySelectorAll('.option-btn[data-beat]').forEach(btn => {
        if (parseInt(btn.dataset.beat) === gameSettings.beat) {
            btn.classList.add('selected');
        }
    });
    
    // 设置player数量
    const playerInput = document.getElementById('playerCount');
    if (playerInput) {
        playerInput.value = gameSettings.playerCount;
    }
    
    // 设置rounds按钮
    document.querySelectorAll('.option-btn[data-rounds]').forEach(btn => {
        if (parseInt(btn.dataset.rounds) === gameSettings.rounds) {
            btn.classList.add('selected');
        }
    });
    
    // 设置音效类型按钮（如果没有设置，默认选择'metronome'）
    if (!gameSettings.soundType || gameSettings.soundType === 'human' || gameSettings.soundType === 'none') {
        gameSettings.soundType = 'metronome';
    }
    document.querySelectorAll('.option-btn[data-sound]').forEach(btn => {
        if (btn.dataset.sound === gameSettings.soundType) {
            btn.classList.add('selected');
        }
    });
}

// 选择音效类型
function selectSound(soundType) {
    gameSettings.soundType = soundType;
    document.querySelectorAll('.option-btn[data-sound]').forEach(btn => {
        btn.classList.remove('selected');
        if (btn.dataset.sound === soundType) {
            btn.classList.add('selected');
        }
    });
}

// 选择beat
function selectBeat(beat) {
    gameSettings.beat = beat;
    document.querySelectorAll('.option-btn[data-beat]').forEach(btn => {
        btn.classList.remove('selected');
        if (parseInt(btn.dataset.beat) === beat) {
            btn.classList.add('selected');
        }
    });
}

// 选择轮数
function selectRounds(rounds) {
    gameSettings.rounds = rounds;
    document.querySelectorAll('.option-btn[data-rounds]').forEach(btn => {
        btn.classList.remove('selected');
        if (parseInt(btn.dataset.rounds) === rounds) {
            btn.classList.add('selected');
        }
    });
}

// 开始游戏 - 跳转到设置页面
function startGame() {
    window.location.href = 'settings.html';
}

// 返回主页
function goBack() {
    window.location.href = 'index.html';
}

// 确认设置并开始游戏
function confirmSettings() {
    const playerInput = document.getElementById('playerCount');
    if (playerInput) {
        gameSettings.playerCount = parseInt(playerInput.value) || 2;
    }
    
    saveSettings();
    window.location.href = 'game.html';
}

// 页面加载时初始化
if (window.location.pathname.includes('settings.html')) {
    window.addEventListener('DOMContentLoaded', initSettings);
}

