"use client";

import { useState } from "react";
import { FaFacebookF, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";
import { LuCheck, LuLink } from "react-icons/lu";
import styles from "./ShareBar.module.scss";

type ShareBarProps = { url: string; title: string };

export function ShareBar({ url, title }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const text = encodeURIComponent(`${title} — ${url}`);
  const u = encodeURIComponent(url);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copie o link:", url);
    }
  };

  return (
    <div className={styles.bar}>
      <span className={styles.label}>Compartilhe</span>
      <a className={styles.btn} href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no WhatsApp">
        <FaWhatsapp size={17} aria-hidden="true" />
      </a>
      <a className={styles.btn} href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no Facebook">
        <FaFacebookF size={15} aria-hidden="true" />
      </a>
      <a className={styles.btn} href={`https://www.linkedin.com/sharing/share-offsite/?url=${u}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no LinkedIn">
        <FaLinkedinIn size={15} aria-hidden="true" />
      </a>
      <button type="button" className={styles.btn} onClick={copy} aria-label="Copiar link do post">
        {copied ? <LuCheck size={16} aria-hidden="true" /> : <LuLink size={16} aria-hidden="true" />}
      </button>
      <span className={styles.toast} role="status" aria-live="polite">
        {copied ? "Link copiado!" : ""}
      </span>
    </div>
  );
}
