import type { ReactNode } from "react";
import s from "./aprovacao.module.scss";

/** Topo da central de aprovação, no tema da Nexus, com a logo original (versão para fundo escuro). */
export function NexusTopo({ selo, children, id }: { selo: string; children: ReactNode; id?: string }) {
  return (
    <section className={s.hero} id={id}>
      <div className="fv-container">
        <div className={s.topbar}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.logo} src="/nexus/logo-nexus-fundo-escuro.png" alt="Nexus Digital Group" width={260} height={70} />
          <span className={s.selo}>{selo}</span>
        </div>
        {children}
      </div>
    </section>
  );
}

export function NexusRodape() {
  return (
    <p className={s.rodape}>
      Central de aprovação
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/nexus/logo-nexus.png" alt="Nexus Digital Group" width={281} height={79} />
    </p>
  );
}
