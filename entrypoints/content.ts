import { browser } from 'wxt/browser';
import {
  normalizeMatchText,
  type ApplyResponse,
  type AutofillFieldKey,
  type FillInstruction,
  type ScanResponse,
} from '../lib/fieldMatcher';
import {
  ELEMENT_ID_ATTRIBUTE,
  isFillableElement,
  scanDocument,
  type FillableElement,
} from '../lib/domScanner';
import type { ResumeProfile } from '../lib/resume';

function scanPage(profileValue: unknown) {
  return scanDocument(document, profileValue);
}

function equivalentSelectValues(value: string, field: AutofillFieldKey): string[] {
  const normalized = normalizeMatchText(value);
  const degreeGroups = [
    ['高中', 'highschool'], ['大专', 'associate', 'college'], ['本科', 'bachelor', 'undergraduate'],
    ['硕士', 'master', 'graduate'], ['博士', 'phd', 'doctorate'],
  ];
  if (field !== 'educationDegree' && field !== 'educationLevel') return [normalized];
  return degreeGroups.find((group) => group.some((item) => normalized.includes(item))) ?? [normalized];
}

function setNativeValue(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const prototype = element instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  if (setter) setter.call(element, value);
  else element.value = value;
}

function isCustomDropdownInput(element: HTMLInputElement): boolean {
  // Only treat as dropdown if the element itself or its direct parent has explicit dropdown markers
  if (element.getAttribute('role') === 'combobox') return true;
  if (element.getAttribute('aria-haspopup') === 'listbox') return true;
  if (element.getAttribute('aria-autocomplete') === 'list') return true;
  const parent = element.parentElement;
  if (parent?.getAttribute('role') === 'combobox') return true;
  if (parent?.classList.contains('select') || parent?.classList.contains('dropdown')) return true;
  // Readonly input inside a container with explicit combobox/listbox role
  if (element.readOnly) {
    const container = element.closest('[role="combobox"], [role="listbox"]');
    if (container) return true;
  }
  return false;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function matchingDropdownOption(candidates: string[]): HTMLElement | null {
  const options = document.querySelectorAll<HTMLElement>([
    '[role="option"]',
    '[role="listbox"] li',
    '[class*="select-dropdown" i] [class*="option" i]',
    '[class*="select-dropdown" i] [class*="item" i]',
    '[class*="dropdown-menu" i] [class*="item" i]',
  ].join(', '));
  for (const option of options) {
    if (option.hidden || option.getAttribute('aria-hidden') === 'true') continue;
    const style = getComputedStyle(option);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const text = normalizeMatchText(option.textContent ?? '');
    if (!text) continue;
    if (candidates.some((candidate) => text === candidate || text.includes(candidate) || candidate.includes(text))) {
      return option;
    }
  }
  return null;
}

function clickDropdownOption(option: HTMLElement): void {
  option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
  option.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, composed: true }));
  option.click();
}

async function waitAndSelectDropdownOption(candidates: string[], delays: number[]): Promise<boolean> {
  for (const delay of delays) {
    if (delay > 0) await wait(delay);
    const option = matchingDropdownOption(candidates);
    if (!option) continue;
    clickDropdownOption(option);
    return true;
  }
  return false;
}

async function trySimulateCustomDropdown(element: HTMLElement, instruction: FillInstruction): Promise<boolean> {
  const container = element.closest('[role="combobox"]')
    ?? element.parentElement?.closest('[role="combobox"]')
    ?? element.closest('[role="listbox"]')?.parentElement;
  if (!container) return false;

  const trigger = container.querySelector<HTMLElement>('input, [role="combobox"], [tabindex]') ?? element;
  trigger.focus();
  trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
  trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, composed: true }));
  trigger.click();

  const candidates = equivalentSelectValues(instruction.value, instruction.field).filter(Boolean);
  if (!candidates.length) return false;
  if (await waitAndSelectDropdownOption(candidates, [0, 40, 100, 180])) return true;

  if (trigger instanceof HTMLInputElement && !trigger.readOnly) {
    setNativeValue(trigger, instruction.value);
    trigger.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    trigger.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    if (await waitAndSelectDropdownOption(candidates, [0, 80, 160])) return true;
  }

  return false;
}

async function applyValue(element: FillableElement, instruction: FillInstruction): Promise<boolean> {
  let applied = false;
  if (element instanceof HTMLSelectElement) {
    const candidates = equivalentSelectValues(instruction.value, instruction.field);
    const option = Array.from(element.options).find((item) => {
      const optionText = normalizeMatchText(`${item.value} ${item.text}`);
      return candidates.some((candidate) => optionText === candidate || optionText.includes(candidate));
    });
    if (!option) return false;
    element.value = option.value;
    applied = true;
  } else if (element instanceof HTMLInputElement) {
    if (isCustomDropdownInput(element) && await trySimulateCustomDropdown(element, instruction)) return true;
    let value = instruction.value;
    if (element.type === 'date' && /^\d{4}-\d{2}$/.test(value)) value = `${value}-01`;
    if (element.type === 'month' && /^\d{4}-\d{2}-\d{2}$/.test(value)) value = value.slice(0, 7);
    setNativeValue(element, value);
    applied = true;
  } else if (element instanceof HTMLTextAreaElement) {
    setNativeValue(element, instruction.value);
    applied = true;
  } else if (element.getAttribute('role') === 'combobox') {
    return trySimulateCustomDropdown(element, instruction);
  } else if (element.isContentEditable) {
    element.textContent = instruction.value;
    applied = true;
  }

  if (applied) {
    element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }
  return applied;
}

async function applyMatches(instructions: FillInstruction[]): Promise<number> {
  let applied = 0;
  for (const instruction of instructions) {
    const element = document.querySelector(`[${ELEMENT_ID_ATTRIBUTE}="${CSS.escape(instruction.elementId)}"]`);
    if (element && isFillableElement(element) && await applyValue(element, instruction)) applied += 1;
  }
  return applied;
}

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    browser.runtime.onMessage.addListener((message: unknown) => {
      if (!message || typeof message !== 'object' || !('type' in message)) return undefined;
      const typedMessage = message as { type: string; profile?: ResumeProfile; matches?: FillInstruction[] };
      if (typedMessage.type === 'RESUME_SCAN') {
        try {
          return Promise.resolve<ScanResponse>({ ok: true, matches: scanPage(typedMessage.profile) });
        } catch {
          return Promise.resolve<ScanResponse>({ ok: false, error: '页面字段扫描失败' });
        }
      }
      if (typedMessage.type === 'RESUME_APPLY') {
        return applyMatches(typedMessage.matches ?? [])
          .then<ApplyResponse>((applied) => ({ ok: true, applied }))
          .catch((): ApplyResponse => ({ ok: false, error: '页面字段填写失败' }));
      }
      return undefined;
    });
  },
});
