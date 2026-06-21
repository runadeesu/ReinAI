import React from 'react';

interface WelcomeScreenProps {
  onNewChat: () => void;
  onOpenSettings: () => void;
  onOpenTemplates: () => void;
  hasProject: boolean;
  apiKeySet: boolean;
}

export function WelcomeScreen({ onNewChat, onOpenSettings, onOpenTemplates, hasProject, apiKeySet }: WelcomeScreenProps) {
  return (
    <div className="welcome-screen">
      <div className="welcome-logo">ReinAI</div>
      <div className="welcome-subtitle">
        コード作成・修正・ツール生成・アプリ開発に特化したAIコードアシスタント
      </div>

      <div className="welcome-actions">
        {!apiKeySet && (
          <div className="welcome-action-card" onClick={onOpenSettings}>
            <div className="welcome-action-icon">{'\u2699'}</div>
            <div className="welcome-action-title">APIキー設定</div>
            <div className="welcome-action-desc">Gemini（無料）またはOpenAIのAPIキーを設定</div>
          </div>
        )}

        {hasProject && apiKeySet && (
          <div className="welcome-action-card" onClick={onNewChat}>
            <div className="welcome-action-icon">{'\u{1F4AC}'}</div>
            <div className="welcome-action-title">新しいチャット</div>
            <div className="welcome-action-desc">ReinAIと新しい会話を始める</div>
          </div>
        )}

        {!hasProject && (
          <div className="welcome-action-card" style={{ cursor: 'default' }}>
            <div className="welcome-action-icon">{'\u{1F4C1}'}</div>
            <div className="welcome-action-title">プロジェクト作成</div>
            <div className="welcome-action-desc">サイドバーからプロジェクトを作成してチャットを整理</div>
          </div>
        )}

        <div className="welcome-action-card" onClick={onOpenTemplates}>
          <div className="welcome-action-icon">{'\u{1F4DD}'}</div>
          <div className="welcome-action-title">テンプレート</div>
          <div className="welcome-action-desc">プロンプトテンプレートを保存・再利用</div>
        </div>

        <div className="welcome-action-card" onClick={onOpenSettings}>
          <div className="welcome-action-icon">{'\u{1F527}'}</div>
          <div className="welcome-action-title">設定</div>
          <div className="welcome-action-desc">AIモデルと環境設定</div>
        </div>
      </div>

      <div style={{ marginTop: 40, color: 'var(--text-muted)', fontSize: 12 }}>
        <p>すべてのプログラミング言語とファイル形式に対応</p>
        <p style={{ marginTop: 4 }}>Codex風のPC操作ができる内蔵ターミナル</p>
      </div>
    </div>
  );
}
