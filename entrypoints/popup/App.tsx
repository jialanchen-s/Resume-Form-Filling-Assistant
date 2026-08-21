import { useEffect, useState, type ChangeEvent } from 'react';
import { browser } from 'wxt/browser';
import { extractResumeText } from '../../lib/documentParser';
import type { ApplyResponse, FillInstruction, FillMatch, ScanResponse } from '../../lib/fieldMatcher';
import { createEmptyProfile, mergeProfiles, parseResumeText, type ResumeProfile } from '../../lib/resume';
import { loadResumeProfile, saveResumeProfile } from '../../lib/storage';
import ProfileEditor from './ProfileEditor';

type Status = { kind: 'success' | 'error' | 'info'; message: string } | null;

async function activeTabId(): Promise<number> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new Error('无法访问当前标签页');
  return tab.id;
}

function profileValueCount(profile: ResumeProfile): number {
  let total = 0;
  for (const value of Object.values(profile)) {
    if (typeof value === 'string') {
      if (value.trim()) total += 1;
      continue;
    }
    if (!Array.isArray(value)) continue;
    for (const entry of value) {
      total += Object.entries(entry).filter(([entryKey, entryValue]) => entryKey !== 'id' && typeof entryValue === 'string' && entryValue.trim()).length;
    }
  }
  return total;
}

export default function App() {
  const [profile, setProfile] = useState<ResumeProfile>(() => createEmptyProfile());
  const [status, setStatus] = useState<Status>({ kind: 'info', message: '正在读取本地资料…' });
  const [matches, setMatches] = useState<FillMatch[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    loadResumeProfile()
      .then((storedProfile) => {
        setProfile(storedProfile);
        setStatus(null);
      })
      .catch(() => setStatus({ kind: 'error', message: '无法读取本地资料，请检查扩展存储权限。' }));
  }, []);

  async function handleSave() {
    setIsSaving(true);
    try {
      await saveResumeProfile(profile);
      setStatus({ kind: 'success', message: '全部资料已保存在当前浏览器本地。' });
    } catch {
      setStatus({ kind: 'error', message: '保存失败，请重试。' });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setIsImporting(true);
    setStatus({ kind: 'info', message: `正在本地解析 ${file.name}…` });
    try {
      const text = await extractResumeText(file);
      const imported = parseResumeText(text);
      const recognizedCount = profileValueCount(imported);
      setProfile((current) => mergeProfiles(current, imported));
      setStatus({
        kind: recognizedCount > 0 ? 'success' : 'error',
        message: recognizedCount > 0 ? `已识别 ${recognizedCount} 项资料，请逐项检查并保存。` : '已提取文本，但未识别到资料，请手动补充。',
      });
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : '文件解析失败。' });
    } finally {
      setIsImporting(false);
    }
  }

  async function handleScan() {
    if (profileValueCount(profile) === 0) {
      setStatus({ kind: 'error', message: '请先录入或导入至少一项资料。' });
      return;
    }
    setIsScanning(true);
    setMatches([]);
    setSelectedIds(new Set());
    setStatus({ kind: 'info', message: '正在识别当前页面字段…' });
    try {
      const tabId = await activeTabId();
      const response = (await browser.tabs.sendMessage(tabId, { type: 'RESUME_SCAN', profile })) as ScanResponse;
      if (!response.ok) throw new Error(response.error || '字段识别失败');
      const nextMatches = response.matches ?? [];
      setMatches(nextMatches);
      setSelectedIds(new Set(nextMatches.map((match) => match.elementId)));
      setStatus({
        kind: nextMatches.length ? 'success' : 'info',
        message: nextMatches.length ? `识别到 ${nextMatches.length} 个可填写字段，请确认。` : '当前页面没有识别到可填写字段。',
      });
    } catch {
      setStatus({ kind: 'error', message: '无法扫描此页面。浏览器内部页面和扩展商店不允许运行内容脚本。' });
    } finally {
      setIsScanning(false);
    }
  }

  function toggleMatch(elementId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(elementId)) next.delete(elementId);
      else next.add(elementId);
      return next;
    });
  }

  async function handleApply() {
    const selected = matches.filter((match) => selectedIds.has(match.elementId));
    if (!selected.length) return;
    setIsApplying(true);
    try {
      const tabId = await activeTabId();
      const instructions: FillInstruction[] = selected.map(({ elementId, field, value }) => ({ elementId, field, value }));
      const response = (await browser.tabs.sendMessage(tabId, { type: 'RESUME_APPLY', matches: instructions })) as ApplyResponse;
      if (!response.ok) throw new Error(response.error || '填写失败');
      setStatus({ kind: 'success', message: `已填写 ${response.applied ?? 0} 个字段；请在网页中复核后自行提交。` });
      setMatches([]);
      setSelectedIds(new Set());
    } catch {
      setStatus({ kind: 'error', message: '填写失败，页面可能已刷新或字段已发生变化，请重新识别。' });
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <main>
      <header>
        <div><p>LOCAL RESUME</p><h1>简历助手</h1></div>
        <span>仅本地存储</span>
      </header>

      <section className="fill-panel" aria-labelledby="fill-title">
        <div className="section-heading">
          <div><h2 id="fill-title">填写当前网页</h2><p>先识别并预览，确认后才会写入。</p></div>
          <button type="button" onClick={handleScan} disabled={isScanning}>{isScanning ? '识别中…' : '识别字段'}</button>
        </div>
        {matches.length > 0 && (
          <div className="match-list" aria-label="字段匹配预览">
            {matches.map((match) => (
              <label className="match-item" key={match.elementId}>
                <input type="checkbox" checked={selectedIds.has(match.elementId)} onChange={() => toggleMatch(match.elementId)} />
                <span><strong>{match.fieldLabel}</strong><small>{match.evidence} · {Math.round(match.confidence * 100)}%</small><span title={match.value}>{match.value}</span></span>
              </label>
            ))}
            <button type="button" onClick={handleApply} disabled={isApplying || selectedIds.size === 0}>{isApplying ? '填写中…' : `确认填写 ${selectedIds.size} 项`}</button>
          </div>
        )}
      </section>

      <section className="import-panel" aria-labelledby="import-title">
        <h2 id="import-title">导入简历</h2>
        <p>支持不超过 10 MB 的 PDF、DOCX。文件不会离开你的浏览器。</p>
        <label className="upload-control"><span>{isImporting ? '正在解析…' : '选择 PDF / DOCX'}</span><input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={isImporting} onChange={handleImport} /></label>
      </section>

      {status && <p data-kind={status.kind} role={status.kind === 'error' ? 'alert' : 'status'}>{status.message}</p>}
      <ProfileEditor profile={profile} setProfile={setProfile} isSaving={isSaving} onSave={handleSave} />
    </main>
  );
}
