import { LoginForm } from "./LoginForm";

type Props = {
  samplePasswordHint: string | null;
};

export function HeroLogin({ samplePasswordHint }: Props) {
  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-5 py-16 sm:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-10 -z-10 flex justify-center">
        <div className="drift relative h-56 w-56 sm:h-72 sm:w-72">
          <div className="pulse-ring absolute inset-0 rounded-full border border-leaf/30" />
          <div
            className="pulse-ring absolute inset-6 rounded-full border border-leaf/25"
            style={{ animationDelay: "0.8s" }}
          />
          <div className="absolute inset-0 m-auto h-28 w-28 rounded-full bg-gradient-to-br from-leaf to-leaf-deep shadow-[0_20px_50px_rgba(15,90,66,0.35)] sm:h-36 sm:w-36" />
          <div className="absolute inset-0 m-auto h-10 w-10 rounded-full bg-paper/90 sm:h-12 sm:w-12" />
        </div>
      </div>

      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="animate-rise max-w-xl">
          <p className="font-display text-sm tracking-[0.24em] text-leaf uppercase">KazaLink</p>
          <h1 className="font-display mt-4 text-5xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-6xl">
            かざリンク
          </h1>
          <p className="mt-5 max-w-md text-lg text-ink-soft">
            NFCタグをかざすと、あなたが指定したページへ。飛び先はあとから何度でも変えられます。
          </p>
        </div>
        <div className="panel p-6 sm:p-8">
          <h2 className="font-display text-xl text-ink">管理画面ログイン</h2>
          <p className="mt-2 mb-6 text-sm text-ink-soft">タグの作成と飛び先の変更はここから行います。</p>
          <LoginForm samplePasswordHint={samplePasswordHint} />
        </div>
      </div>
    </main>
  );
}
