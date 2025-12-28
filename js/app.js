// メインアプリケーション
let llmClient;
let text = '';
// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', function () {
    // LLMクライアントの初期化
    llmClient = new EducationLLMClient(API_CONFIG.studentId);

    // 学生IDを表示
    document.getElementById('student-id').textContent = API_CONFIG.studentId;

    console.log('🚀 システム初期化完了');
    document.getElementById("button2").addEventListener("click", () => {
        const input = document.querySelector('input[name="name"]');
        text = input.value.trim();
    });
});

// メッセージ送信
async function sendMessage() {
    const input = document.getElementById('user-input');
    const message = input.value.trim();

    if (!message) {
        alert('メッセージを入力してください');
        return;
    }

    // ユーザーメッセージを表示
    addMessage(message, 'user');
    input.value = '';

    //const prompt = '次に送る文に対して父親風で返して下さい。\n\n${message}';
    const prompt = '次に送る文に対して返して下さい。\n\n${message}';
    try {
        // API呼び出し
        const response = await llmClient.chat(prompt);

        // AI応答を表示
        let chenge = response.response;
        if (text) {
            chenge = chenge.replace(/([。.!?！？])/g, text + '$1');
        }
        const messagesDiv = document.getElementById('chat-messages');
        const aimess = document.createElement('div');
        aimess.className = 'ai-message';
        aimess.textContent = "";
        messagesDiv.appendChild(aimess);

        // ② 文字を1つずつ追加していく
        let i = 0;
        function display() {
            if (i < chenge.length) {
                aimess.textContent += chenge[i];  // ← 吹き出しの中身を増やすだけ！
                i++;
                setTimeout(display, 60);  // 速さ
            }
        }
        display();

        // 統計更新
        updateStats();

    } catch (error) {
        addMessage('エラーが発生しました: ' + error.message, 'system');
    }
}

// メッセージをチャットに追加
function addMessage(text, type) {
    const messagesDiv = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `${type}-message`;
    messageDiv.textContent = text;
    messagesDiv.appendChild(messageDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// 統計情報を更新
function updateStats() {
    const stats = llmClient.getStats();
    document.getElementById('request-count').textContent = stats.requestCount;
}

// Enterキーで送信
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}