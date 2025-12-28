let ragSystem;

// 初期化
document.addEventListener('DOMContentLoaded', async () => {
    ragSystem = new RAGSystem();

    // 既存のサンプル文書を読み込み
    const response = await fetch('data/haiku-documents.json');
    const data = await response.json();

    await ragSystem.initialize(data.documents);
    console.log('✅ RAGシステム準備完了！');
});

// 質問処理
async function askRAG() {
    const question = document.getElementById('question').value;
    const container = document.getElementById('rag-result');
    if (container) container.innerHTML = '<em>回答を取得中…</em>';

    try {
        const result = await ragSystem.query(question);
        ragSystem.displayRAGResult(result);
    } catch (err) {
        console.error('askRAG error:', err);
        if (container) container.innerHTML = `<div class="error">エラーが発生しました: ${err?.message ?? err}</div>`;
    }
}
