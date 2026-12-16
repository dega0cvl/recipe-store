import { FirebaseError } from 'firebase/app';

export function isPermissionDenied(error: unknown): boolean {
  return error instanceof FirebaseError && error.code === 'permission-denied';
}

export function errorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (isPermissionDenied(error)) return 'このブラウザにはアクセス権限がありません。UIDの登録状況を確認してください。';
    if (['unavailable', 'deadline-exceeded', 'auth/network-request-failed'].includes(error.code)) {
      return 'サーバーに接続できません。通信状態を確認して、もう一度お試しください。';
    }
    if (error.code === 'auth/operation-not-allowed') return 'Firebaseで匿名認証を有効にしてください。';
    if (error.code === 'auth/web-storage-unsupported') return '認証状態を保存できません。ブラウザのサイトデータ保存を許可してください。';
    if (error.code === 'not-found') return '対象のレシピが見つかりません。別の端末で削除された可能性があります。一覧を再読み込みしてください。';
    if (['resource-exhausted', 'auth/too-many-requests', 'auth/quota-exceeded'].includes(error.code)) {
      return '利用上限またはアクセス回数の制限に達しました。時間を置いて再試行してください。';
    }
    return `処理に失敗しました（${error.code}）。Firebaseの設定と通信状態を確認してください。`;
  }
  return error instanceof Error ? error.message : '処理に失敗しました。もう一度お試しください。';
}
