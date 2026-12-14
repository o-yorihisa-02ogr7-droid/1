# かざリンク

NFCタグから指定リンクへ飛ばす管理アプリは [`nfc-link/`](./nfc-link/) にあります。

ローカル起動:

```bash
cd nfc-link
npm install
env -u DATABASE_URL npm run dev
```

ローカルの管理パスワードは初回起動時に自動生成され、ログイン画面に表示されます。
