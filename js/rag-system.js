// js/rag-system.js
class RAGSystem {
    constructor() {
        this.searchEngine = new VectorSearchEngine();
        // 第1回で作成したクライアントを再利用
        this.llm = new EducationLLMClient(API_CONFIG.studentId);
    }

    async initialize(documents) {
        console.log('RAGシステム初期化中...');
        for (const doc of documents) {
            await this.searchEngine.addDocument(
                doc.content,
                doc  // メタデータも保存
            );
        }
        console.log(`${documents.length}件の文書を登録完了！`);
    }
    async query(question, options = {}) {
        // 1. 関連文書の検索
        const relevantDocs = await this.searchEngine.search(
            question,
            options.retrieveCount || 3
        );

        if (relevantDocs.length === 0) {
            // 関連文書がなければ通常のLLM
            return await this.llm.chat(question);
        }

        // 2. コンテキストの構築
        const context = this.buildContext(relevantDocs);

        // 3. プロンプトの生成
        const prompt = this.buildPrompt(question, context);

        // 4. LLMで回答生成
        const response = await this.llm.chat(prompt);

        return { ...response, sources: relevantDocs };
    }
    buildContext(relevantDocs) {
        return relevantDocs
            .map((doc, index) =>
                `[文書${index + 1}] ${doc.content}`
            )
            .join('\n\n');
    }

    buildPrompt(question, context) {
        return `以下の文書を参考にして、質問に答えてください。質問に答える際、文書のcontentを答えてください。

参考文書:
${context}

質問: ${question}

回答:`;
    }

    // 結果をページに表示するヘルパー
    displayRAGResult(result) {
        // ブラウザ環境でなければ何もしない
        if (typeof document === 'undefined') return;

        const container = document.getElementById('rag-result');
        if (!container) return;

        // 結果の本文を取得
        const text = result?.response ?? result?.answer ?? (typeof result === 'string' ? result : JSON.stringify(result));

        // HTMLエスケープ
        const escapeHtml = (str) => String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');

        let html = '';
        html += `<h2>回答</h2>`;
        html += `<pre class="rag-answer">${escapeHtml(text)}</pre>`;

        // // 参照ソースがあれば表示（類似度とスニペット）
        // if (Array.isArray(result?.sources) && result.sources.length > 0) {
        //     html += '<h3>参照文書</h3>';
        //     html += '<ul class="rag-sources">';
        //     for (const src of result.sources) {
        //         const sim = src.similarity !== undefined ? ` (類似度: ${Number(src.similarity).toFixed(3)})` : '';
        //         // ドキュメントテキストの先頭をスニペットとして使用
        //         const snippet = src?.document?.text
        //             ? escapeHtml(src.document.text.slice(0, 300)) + (src.document.text.length > 300 ? '…' : '')
        //             : escapeHtml(JSON.stringify(src?.document ?? src));

        //         html += `<li><strong>文書ID:${src.docId ?? src.id ?? 'N/A'}</strong>${sim}<div class="rag-snippet">${snippet}</div></li>`;
        //     }
        //     html += '</ul>';
        // }

        container.innerHTML = html;
    }

}
