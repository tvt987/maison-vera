import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, Copy, FileText, Hash, X } from 'lucide-react';
import overviewDoc from '../../docs/01-project-overview.md?raw';
import userGuideDoc from '../../docs/02-user-guide.md?raw';
import techArchitectureDoc from '../../docs/03-tech-architecture.md?raw';
import engineeringSkillsDoc from '../../docs/04-engineering-skills.md?raw';
import type { Locale } from '../types/commerce';
import { extractSectionAnchors, renderMarkdownDocument } from './markdownRenderer';

export interface ProjectDocEntry {
  readonly id: string;
  readonly filename: string;
  readonly tabLabelVi: string;
  readonly tabLabelEn: string;
  readonly shortBadge: string;
  readonly content: string;
}

export const PROJECT_DOCS: readonly ProjectDocEntry[] = [
  {
    id: 'project-overview',
    filename: 'docs/01-project-overview.md',
    tabLabelVi: '01 Tổng Quan',
    tabLabelEn: '01 Overview',
    shortBadge: 'OVERVIEW · TỔNG QUAN',
    content: overviewDoc,
  },
  {
    id: 'user-guide',
    filename: 'docs/02-user-guide.md',
    tabLabelVi: '02 Hướng Dẫn',
    tabLabelEn: '02 User Guide',
    shortBadge: 'GUIDE · HƯỚNG DẪN',
    content: userGuideDoc,
  },
  {
    id: 'tech-architecture',
    filename: 'docs/03-tech-architecture.md',
    tabLabelVi: '03 Công Nghệ',
    tabLabelEn: '03 Tech Stack',
    shortBadge: 'TECH · CÔNG NGHỆ',
    content: techArchitectureDoc,
  },
  {
    id: 'engineering-skills',
    filename: 'docs/04-engineering-skills.md',
    tabLabelVi: '04 Kỹ Năng',
    tabLabelEn: '04 Skills',
    shortBadge: 'SKILLS · KỸ NĂNG',
    content: engineeringSkillsDoc,
  },
] as const;

export interface ProjectDocsDrawerProps {
  readonly locale?: Locale;
  readonly open?: boolean;
  readonly onClose?: () => void;
}

export const ProjectDocsDrawer: React.FC<ProjectDocsDrawerProps> = ({
  locale = 'en',
  open,
  onClose,
}) => {
  const isControlled = typeof open === 'boolean';
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const isOpen = isControlled ? open : internalOpen;
  const closeDrawer = useCallback(() => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  }, [isControlled, onClose]);
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const wasOpenedRef = useRef<boolean>(false);
  const scrollHostRef = useRef<HTMLDivElement | null>(null);

  const activeDoc = PROJECT_DOCS[activeTabIdx] ?? PROJECT_DOCS[0];

  const sectionAnchors = useMemo(
    () => extractSectionAnchors(activeDoc.content),
    [activeDoc.content]
  );

  const renderedContent = useMemo(
    () => renderMarkdownDocument(activeDoc.content, activeDoc.id),
    [activeDoc.content, activeDoc.id]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isOpen) {
      wasOpenedRef.current = true;
      window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: true } }));
    } else if (wasOpenedRef.current) {
      window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: false } }));
    }
    return () => {
      if (isOpen) {
        window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: false } }));
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeDrawer]);

  useEffect(() => {
    setCopied(false);
    if (scrollHostRef.current) {
      scrollHostRef.current.scrollTop = 0;
    }
  }, [activeTabIdx, isOpen]);

  const handleCopyMarkdown = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(activeDoc.content).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }, [activeDoc.content]);

  const handleJumpToSection = useCallback((anchorId: string) => {
    const host = scrollHostRef.current;
    if (!host) return;
    const target = host.querySelector<HTMLElement>(`#${CSS.escape(anchorId)}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const modalContent =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[110] flex justify-end bg-black/82"
            onClick={(ev) => {
              if (ev.target === ev.currentTarget) {
                closeDrawer();
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Maison Vera Project & Engineering Documentation"
              data-testid="project-docs-drawer"
              className="flex h-full w-full max-w-[920px] flex-col border-l border-[#DFC082]/40 bg-[#12100E] text-[#F7F3EB] shadow-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFC082]/25 bg-[#171411] px-4 py-3 sm:px-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono-tech text-[9.5px] uppercase tracking-[0.2em] text-[#E5C98E]">
                    <FileText size={12} aria-hidden="true" />
                    <span>MAISON VERA · ENGINEERING DOSSIER</span>
                    <span className="hidden opacity-40 sm:inline">|</span>
                    <span className="hidden text-[#8AEBC8] sm:inline">WEBGL PAUSED (0% GPU)</span>
                  </div>
                  <div className="mt-0.5 truncate font-mono-tech text-[10.5px] text-[#CFC7BA]">
                    {activeDoc.filename} · {(activeDoc.content.length / 1024).toFixed(1)} KB · VI / EN
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="project-docs-copy-btn"
                    onClick={handleCopyMarkdown}
                    className="inline-flex items-center gap-1.5 border border-white/20 bg-[#211C17] px-2.5 py-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] text-[#F2ECE2] transition-colors hover:border-[#E5C98E] hover:text-[#E5C98E]"
                  >
                    {copied ? <Check size={11} className="text-[#8AEBC8]" /> : <Copy size={11} />}
                    <span>
                      {copied
                        ? locale === 'en'
                          ? 'Copied'
                          : 'Đã Chép'
                        : locale === 'en'
                        ? 'Copy MD'
                        : 'Chép MD'}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="project-docs-close-btn"
                    onClick={closeDrawer}
                    aria-label="Close documentation reader"
                    className="inline-flex items-center gap-1 border border-white/20 bg-[#211C17] px-2.5 py-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] text-[#E6DFD3] transition-colors hover:border-[#E5C98E] hover:text-[#FAF7F2]"
                  >
                    <X size={13} />
                    <span className="hidden sm:inline">ESC</span>
                  </button>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Project Documentation Files"
                className="grid grid-cols-2 gap-1.5 border-b border-white/12 bg-[#0E0D0B] px-4 py-2 sm:grid-cols-4 sm:px-6"
              >
                {PROJECT_DOCS.map((doc, idx) => {
                  const selected = idx === activeTabIdx;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      data-testid={`project-docs-tab-${idx}`}
                      onClick={() => setActiveTabIdx(idx)}
                      className={`border px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? 'border-[#E5C98E] bg-[#E5C98E] text-[#12100E]'
                          : 'border-white/14 bg-[#191613] text-[#EAE4D9] hover:border-[#E5C98E]/65 hover:text-[#F5DCAA]'
                      }`}
                    >
                      <div
                        className={`font-mono-tech text-[8px] uppercase tracking-[0.14em] ${
                          selected ? 'text-[#2B2214]' : 'text-[#E5C98E]'
                        }`}
                      >
                        {doc.shortBadge}
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[10.5px] font-semibold">
                        {locale === 'vi' ? doc.tabLabelVi : doc.tabLabelEn}
                      </div>
                    </button>
                  );
                })}
              </div>

              {sectionAnchors.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#151210] px-4 py-2 sm:px-6">
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#B8AFA0]">
                    <Hash size={10} className="text-[#E5C98E]" />
                    <span>JUMP</span>
                  </span>
                  {sectionAnchors.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleJumpToSection(sec.id)}
                      className="shrink-0 border border-white/14 bg-[#1E1A16] px-2 py-0.5 font-mono-tech text-[9.5px] text-[#DED7CA] transition-colors hover:border-[#E5C98E] hover:text-[#F5DCAA]"
                    >
                      {sec.title.split('/')[0].trim()}
                    </button>
                  ))}
                </div>
              )}

              <article
                ref={scrollHostRef}
                className="scroll-contain flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6"
              >
                <div className="mx-auto max-w-[78ch]">{renderedContent}</div>
              </article>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#0E0D0B] px-4 py-2 font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#B8AFA0] sm:px-6">
                <span>PURE REACT JSX RENDERER · ZERO HTML INJECTION · STRICT CSP</span>
                <span className="text-[#E5C98E]">
                  {activeTabIdx + 1} / {PROJECT_DOCS.length}
                </span>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (isControlled) {
    return <>{modalContent}</>;
  }

  return (
    <>
      <button
        type="button"
        data-testid="project-docs-launcher"
        onClick={() => setInternalOpen(true)}
        className="inline-flex shrink-0 items-center gap-1 border border-[#E5C98E]/70 bg-[#251E15] px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] text-[#F5DCAA] transition-colors hover:bg-[#E5C98E] hover:text-[#12100E]"
        title={
          locale === 'en'
            ? 'Open 4-File Project & Technical Documentation'
            : 'Mở 4 Tài Liệu Tổng Quan & Công Nghệ Dự Án'
        }
      >
        <BookOpen size={11} aria-hidden="true" />
        <span className="hidden xl:inline">
          {locale === 'en' ? 'Docs & Tech' : 'Tài Liệu'}
        </span>
        <span className="xl:hidden">{locale === 'en' ? 'Docs' : 'Tài Liệu'}</span>
      </button>
      {modalContent}
    </>
  );
};

export default ProjectDocsDrawer;
