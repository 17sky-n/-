// js/my-app.js - メインアプリケーション

class MyLearningApp {
    constructor() {
        this.rag = null;
        this.ontology = null;
        this.factChecker = null;
        this.currentAnswer = null;
        this.currentQuestion = null;
    }

    async initialize() {
        console.log("🚀 システム初期化中...");

        // データ読み込み
        const [docsRes, ontoRes] = await Promise.all([
            fetch("data/my-documents.json"),
            fetch("data/my-ontology.json"),
        ]);

        const docs = await docsRes.json();
        const onto = await ontoRes.json();

        // 各コンポーネント初期化
        this.rag = new SemanticRAGSystem();
        await this.rag.initialize(docs.documents, onto);

        this.ontology = new LearningOntology();
        await this.ontology.loadOntology(onto);

        this.factChecker = new FactChecker();

        console.log("✅ 準備完了！");
    }

    // 質問処理
    async handleQuestion(question) {
        this.currentQuestion = question;

        // RAGで回答生成
        const result = await this.rag.semanticQuery(question);
        this.currentAnswer = result.answer;

        // 適応的支援を追加（ここをカスタマイズ）
        const adaptiveSupport = await this.generateAdaptiveSupport(
            question,
            result
        );

        return {
            answer: result.answer,
            sources: result.sources,
            adaptiveSupport: adaptiveSupport,
        };
    }

    // 適応的支援の生成（カスタマイズポイント）
    async generateAdaptiveSupport(question, ragResult) {
        const support = {};

        // 1. 前提知識チェック
        const concepts = ragResult.expandedQuery?.concepts || [];
        if (concepts.length > 0) {
            const prerequisites = [];
            for (const concept of concepts) {
                const prereqs = this.ontology.getPrerequisiteChain(concept);
                prerequisites.push(...prereqs);
            }
            if (prerequisites.length > 0) {
                support.prerequisites = {
                    message:
                        "💡 この内容を理解するには、以下の前提知識があると良いです：",
                    items: [...new Set(prerequisites)],
                };
            }
        }

        // 2. 関連概念の提示
        if (concepts.length > 0) {
            const related = [];
            for (const concept of concepts) {
                const relatedConcepts = this.ontology.findRelatedConcepts(concept, 1);
                related.push(...relatedConcepts);
            }
            if (related.length > 0) {
                support.relatedConcepts = {
                    message: "🔗 関連するトピック：",
                    items: [...new Set(related)],
                };
            }
        }

        // 3. 次のステップ
        if (concepts.length > 0) {
            const nextSteps = [];
            for (const concept of concepts) {
                const conceptData = this.ontology.getConcept(concept);
                if (conceptData?.nextSteps) {
                    nextSteps.push(...conceptData.nextSteps);
                }
            }
            if (nextSteps.length > 0) {
                support.nextSteps = {
                    message: "📈 次に学ぶと良いこと：",
                    items: [...new Set(nextSteps)],
                };
            }
        }

        return support;
    }

    // 結果表示
    // 結果表示（タイプライター風）
    displayResult(result, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // 回答ボックスを生成
        const resultSection = document.createElement("div");
        resultSection.className = "result-section";

        const answerBox = document.createElement("div");
        answerBox.className = "answer-box";
        answerBox.innerHTML = "<h3>🤖 回答</h3><p></p>";
        resultSection.appendChild(answerBox);

        container.innerHTML = ""; // 前の結果をクリア
        container.appendChild(resultSection);

        // タイピング風に表示する処理
        const p = answerBox.querySelector("p");
        let i = 0;
        function typeText() {
            if (i < result.answer.length) {
                const char = result.answer[i] === "\n" ? "<br>" : result.answer[i];
                p.innerHTML += char;
                i++;
                setTimeout(typeText, 50); // 表示速度(ms)
            }
        }
        typeText();

        // 適応的支援の表示
        if (result.adaptiveSupport) {
            const support = result.adaptiveSupport;

            if (support.prerequisites) {
                const box = document.createElement("div");
                box.className = "support-box prerequisites";
                box.innerHTML = `
                <p>${support.prerequisites.message}</p>
                <ul>${support.prerequisites.items.map(item => `<li>${item}</li>`).join("")}</ul>
            `;
                resultSection.appendChild(box);
            }

            if (support.relatedConcepts) {
                const box = document.createElement("div");
                box.className = "support-box related";
                box.innerHTML = `
                <p>${support.relatedConcepts.message}</p>
                <div class="concept-tags">
                    ${support.relatedConcepts.items.map(item => `<span class="tag">${item}</span>`).join("")}
                </div>
            `;
                resultSection.appendChild(box);
            }

            if (support.nextSteps) {
                const box = document.createElement("div");
                box.className = "support-box next-steps";
                box.innerHTML = `
                <p>${support.nextSteps.message}</p>
                <ul>${support.nextSteps.items.map(item => `<li>${item}</li>`).join("")}</ul>
            `;
                resultSection.appendChild(box);
            }
        }

        // 検証UIを追加
        const verificationArea = document.createElement("div");
        verificationArea.id = "verification-area";
        resultSection.appendChild(verificationArea);

        this.factChecker.generateVerificationUI("verification-area");
    }

}

// グローバル変数
let app;
let currentQuestion;
let currentAnswer;

// 初期化
document.addEventListener("DOMContentLoaded", async () => {
    app = new MyLearningApp();
    await app.initialize();
    document.getElementById("ask-btn").disabled = false;
    document.getElementById("question-input").disabled = false;
});

// 質問送信
async function askQuestion() {
    const input = document.getElementById("question-input");
    const question = input.value.trim();
    if (!question) return;

    currentQuestion = question;
    document.getElementById("ask-btn").disabled = true;

    try {
        const result = await app.handleQuestion(question);
        currentAnswer = result.answer;
        app.displayResult(result, "result-container");
    } catch (error) {
        console.error("エラー:", error);
        alert("エラーが発生しました: " + error.message);
    } finally {
        document.getElementById("ask-btn").disabled = false;
    }
}

// 検証実行
async function verifyInfo(type) {
    if (!currentQuestion || !currentAnswer) return;

    const btn = event.target;
    btn.disabled = true;
    btn.textContent = "検証中...";

    try {
        let results;
        switch (type) {
            case "academic":
                results = await app.factChecker.verifyWithAcademic(currentQuestion);
                break;
            case "books":
                results = await app.factChecker.verifyWithBooks(currentQuestion);
                break;
            case "web":
                results = await app.factChecker.verifyWithWeb(currentQuestion);
                break;
        }

        const evaluation = await app.factChecker.evaluateWithSources(
            currentQuestion,
            currentAnswer,
            results
        );

        app.factChecker.displayVerificationResults(results, evaluation);
    } catch (error) {
        console.error("検証エラー:", error);
        alert("検証に失敗しました: " + error.message);
    } finally {
        btn.disabled = false;
        btn.textContent = btn.textContent.replace("検証中...", "");
    }
}