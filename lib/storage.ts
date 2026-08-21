import { browser } from 'wxt/browser';
import { EMPTY_PROFILE, normalizeProfile, type ResumeProfile } from './resume';

const STORAGE_KEY = 'resumeProfile';

export async function loadResumeProfile(): Promise<ResumeProfile> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  return stored[STORAGE_KEY] ? normalizeProfile(stored[STORAGE_KEY]) : { ...EMPTY_PROFILE };
}

export async function saveResumeProfile(profile: ResumeProfile): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEY]: normalizeProfile(profile) });
}
