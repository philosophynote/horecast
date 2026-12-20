import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "利用規約 - Horecast",
}

/** 規約を変えたら更新する。変更の効力発生日として画面に出す */
const ENACTED_ON = "2026年12月20日"

/** 外部サイトへのリンク。規約の文中で使う */
function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary underline underline-offset-4"
    >
      {children}
    </a>
  )
}

function Article({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

/** 条の中の項。番号つきで並べる */
function Clauses({ children }: { children: ReactNode }) {
  return <ol className="flex list-decimal flex-col gap-2 pl-6 marker:text-muted-foreground">{children}</ol>
}

/** 号（箇条書き） */
function Items({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-1 pl-6 marker:text-muted-foreground">{children}</ul>
}

export default function TermsPage() {
  return (
    <main className="container mx-auto flex min-h-screen max-w-3xl flex-col gap-8 bg-background px-4 py-8 leading-relaxed">
      <div>
        <div className="numeric text-xs tracking-[0.14em] text-muted-foreground">TERMS OF SERVICE</div>
        <h1 className="mt-1 text-[32px] font-bold leading-tight">利用規約</h1>
        <p className="mt-3">
          この利用規約（以下「本規約」）は、Horecastの運営者（以下「運営者」）が提供する競馬予想情報サービス「Horecast」（以下「本サービス」）の利用条件を定めるものです。本サービスを利用するすべての方（以下「利用者」）は、本規約に同意したうえで本サービスを利用するものとします。
        </p>
      </div>

      <div
        role="note"
        aria-label="馬券の購入について"
        className="rounded-lg border border-border bg-card p-4 text-card-foreground"
      >
        <p className="font-bold">馬券の購入はご自身の判断と責任で</p>
        <p className="mt-1 text-sm text-muted-foreground">
          本サービスの予想は的中や払戻を保証するものではありません。予想を参考に馬券を購入して生じた損失について、運営者は責任を負いません。20歳未満の方は馬券を購入できません。詳しくは第3条をお読みください。
        </p>
      </div>

      <Article title="第1条（適用）">
        <Clauses>
          <li>本規約は、本サービスの利用に関する利用者と運営者との間の一切の関係に適用されます。</li>
          <li>
            運営者が本サービス上に掲載する注意書きやご利用にあたってのルールなど（以下「個別規定」）は、名称にかかわらず本規約の一部を構成します。本規約と個別規定の内容が異なる場合は、個別規定に特段の定めがない限り、個別規定が優先します。
          </li>
        </Clauses>
      </Article>

      <Article title="第2条（本サービスの内容）">
        <Clauses>
          <li>
            本サービスは、公開されている競馬のデータをもとに、機械学習モデル、ルールベースの指標、生成AIなどで作成したレースの予想、推奨馬券、指標、統計その他の情報（以下「予想情報」）を提供する情報サービスです。
          </li>
          <li>本サービスは、馬券（勝馬投票券）の販売、購入の代行、払戻しの仲介を行いません。</li>
          <li>本サービスは無料で提供します。会員登録はありません。</li>
        </Clauses>
      </Article>

      <Article title="第3条（馬券の購入と自己責任）">
        <Clauses>
          <li>
            予想情報は参考情報です。運営者は、レースの結果、的中、払戻金の額、回収率その他いかなる成果も保証しません。
          </li>
          <li>
            馬券を購入するかどうか、どの馬券をいくら購入するかは、利用者ご自身の判断と責任で決めてください。予想情報を参考に馬券を購入した結果、利用者に損失が生じても、運営者は一切の責任を負いません。
          </li>
          <li>
            本サービスに掲載する収支、回収率、的中率は、推奨馬券を購入したと仮定して過去のレース結果から計算した試算です。実際の購入結果や将来の成績を示すものではありません。
          </li>
          <li>20歳未満の方は、法律により馬券を購入できません。</li>
          <li>
            馬券は、生活に支障のない範囲で計画的に購入してください。のめり込みに不安があるときは、医療機関や公的な相談窓口に相談してください。
          </li>
        </Clauses>
      </Article>

      <Article title="第4条（情報の正確性）">
        <Clauses>
          <li>
            本サービスに掲載する出馬表、レース結果、払戻金などの情報は、外部の情報源から取得しています。誤り、遅れ、欠けが含まれることがあり、運営者はその正確性、完全性、最新性を保証しません。
          </li>
          <li>
            出走取消、騎手変更、馬場状態、レース結果、払戻金などは、主催者（日本中央競馬会）の公式発表が正となります。馬券を購入する前や払戻しを確認するときは、主催者の公式情報を確認してください。
          </li>
          <li>システムの障害やデータの取得の失敗などにより、発走までに予想情報が掲載されないことがあります。</li>
        </Clauses>
      </Article>

      <Article title="第5条（禁止事項）">
        <p>利用者は、本サービスの利用にあたり、次の行為をしてはなりません。</p>
        <Items>
          <li>法令または公序良俗に違反する行為</li>
          <li>犯罪行為に関連する行為</li>
          <li>自動化された手段による大量のアクセスなど、本サービスのサーバーやネットワークに過度な負荷をかけ、またはその機能を破壊し、妨害する行為</li>
          <li>本サービスへの不正アクセス、またはこれを試みる行為</li>
          <li>本サービスの運営を妨害する行為、またはそのおそれのある行為</li>
          <li>予想情報を運営者の許可なく複製、転載、販売し、または営利の目的で利用する行為</li>
          <li>運営者または第三者の著作権その他の権利や利益を侵害する行為</li>
          <li>不正な目的をもって本サービスを利用する行為</li>
          <li>運営者または第三者に不利益、損害、不快感を与える行為</li>
          <li>本サービスに関連して、反社会的勢力に対して直接または間接に利益を供与する行為</li>
          <li>その他、運営者が不適切と判断する行為</li>
        </Items>
      </Article>

      <Article title="第6条（本サービスの変更・停止・終了）">
        <Clauses>
          <li>
            運営者は、次のいずれかの事由があると判断した場合、利用者に事前に通知することなく、本サービスの全部または一部の提供を停止し、または中断することができます。
            <Items>
              <li>本サービスにかかるシステムの保守点検または更新を行う場合</li>
              <li>地震、落雷、火災、停電、天災などの不可抗力により、本サービスの提供が困難となった場合</li>
              <li>コンピュータや通信回線などが事故により停止した場合</li>
              <li>予想情報の作成に使うデータを外部から取得できない場合</li>
              <li>その他、運営者が本サービスの提供が困難と判断した場合</li>
            </Items>
          </li>
          <li>運営者は、利用者に事前に通知することなく、本サービスの内容を変更し、または本サービスの提供を終了することができます。</li>
          <li>前2項により利用者または第三者に不利益や損害が生じても、運営者は一切の責任を負いません。</li>
        </Clauses>
      </Article>

      <Article title="第7条（権利の帰属）">
        <p>
          本サービスの予想情報、文章、デザイン、プログラムなどに関する著作権その他の権利は、運営者または正当な権利者に帰属します。
        </p>
      </Article>

      <Article title="第8条（免責事項）">
        <Clauses>
          <li>
            運営者は、本サービスに事実上または法律上の瑕疵（安全性、信頼性、正確性、完全性、有効性、特定の目的への適合性、セキュリティなどに関する欠陥、エラーやバグ、権利侵害などを含みます）がないことを、明示的にも黙示的にも保証しません。
          </li>
          <li>運営者は、本サービスに起因して利用者に生じたあらゆる損害について、運営者の故意または重大な過失による場合を除き、一切の責任を負いません。</li>
          <li>
            前項の定めは、本サービスに関する運営者と利用者との間の契約が消費者契約法に定める消費者契約となる場合には適用しません。この場合でも、運営者は、運営者の過失（重過失を除きます）による債務不履行または不法行為により利用者に生じた損害のうち、特別な事情から生じた損害（運営者または利用者が損害の発生を予見し、または予見できた場合を含みます）については責任を負いません。
          </li>
          <li>
            運営者は、本サービスに関して利用者と第三者との間で生じた取引、連絡、紛争などについて、一切の責任を負いません。
          </li>
        </Clauses>
      </Article>

      <Article title="第9条（利用者情報の取扱い）">
        <Clauses>
          <li>本サービスは会員登録がなく、氏名やメールアドレスなどの個人情報を利用者から取得しません。</li>
          <li>
            本サービスは、利用状況を分析するためにGoogle LLCのアクセス解析ツール「Googleアナリティクス」を使うことがあります。Googleアナリティクスは、Cookieを使って、利用者の端末から次の情報をGoogleへ送信します。
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border border-border bg-card p-3 text-sm text-card-foreground">
              <dt className="font-bold">送信される情報</dt>
              <dd>
                インターネット通信に通常用いられるシステム、端末、ネットワーク、通信に関する情報、おおよその位置情報、閲覧したページやサイト上での行動に関する情報、利用者を識別する情報（Cookieなど）
              </dd>
              <dt className="font-bold">送信先</dt>
              <dd>Google LLCおよびその関係会社</dd>
              <dt className="font-bold">運営者の利用目的</dt>
              <dd>閲覧の傾向や履歴を分析し、本サービスを改善するため</dd>
            </dl>
            <p className="mt-2">
              送信された情報はGoogleのプライバシーポリシーに基づいて管理されます。詳しくは
              <ExternalLink href="https://policies.google.com/technologies/partner-sites?hl=ja">
                Googleのサービスを使用するサイトやアプリから収集した情報のGoogleによる使用
              </ExternalLink>
              と
              <ExternalLink href="https://policies.google.com/privacy?hl=ja">Googleのプライバシーポリシー</ExternalLink>
              をご覧ください。
            </p>
          </li>
          <li>
            Cookieはブラウザの設定で無効にできます。
            <ExternalLink href="https://tools.google.com/dlpage/gaoptout?hl=ja">Googleアナリティクス オプトアウト アドオン</ExternalLink>
            を使って、Googleアナリティクスによる収集を止めることもできます。
          </li>
          <li>
            本サービスは、表示の速さや閲覧数を把握するためにCloudflare, Inc.のアクセス解析「Cloudflare Web Analytics」を使っています。Cookieは使わず、閲覧したページ、参照元、ブラウザの種類、ページの表示にかかった時間などの情報をCloudflareへ送信します。詳しくは
            <ExternalLink href="https://www.cloudflare.com/privacypolicy/">Cloudflareのプライバシーポリシー</ExternalLink>
            をご覧ください。
          </li>
          <li>
            本サービスを配信するサーバーには、IPアドレスなどのアクセスログが記録されることがあります。運営者はこれを障害への対応と不正な利用の防止のためにだけ使います。
          </li>
        </Clauses>
      </Article>

      <Article title="第10条（本規約の変更）">
        <Clauses>
          <li>
            運営者は、本規約の変更が利用者の一般の利益に適合するとき、または変更が本サービスの目的に反せず、変更の必要性や内容の相当性などに照らして合理的なものであるときは、利用者の個別の同意を得ずに本規約を変更できます。
          </li>
          <li>
            本規約を変更するときは、変更後の内容と効力が生じる日を、効力が生じる日より前に本ページに掲示します。効力が生じた日以降に本サービスを利用した利用者は、変更後の本規約に同意したものとみなします。
          </li>
        </Clauses>
      </Article>

      <Article title="第11条（通知または連絡）">
        <p>運営者から利用者への通知または連絡は、本サービス上への掲示その他運営者が適当と判断する方法で行います。</p>
      </Article>

      <Article title="第12条（準拠法・裁判管轄）">
        <Clauses>
          <li>本規約の解釈には、日本法を準拠法とします。</li>
          <li>
            本サービスに関して紛争が生じた場合には、運営者の住所地を管轄する裁判所を第一審の専属的合意管轄裁判所とします。
          </li>
        </Clauses>
      </Article>

      <p className="numeric text-right text-sm text-muted-foreground">{ENACTED_ON} 制定</p>
    </main>
  )
}
