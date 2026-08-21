import {
  isRepeatableAutofillField,
  matchFieldContext,
  normalizeMatchText,
  type AutofillFieldKey,
  type FieldContext,
  type FillMatch,
} from './fieldMatcher';
import { normalizeProfile } from './resume';

export const ELEMENT_ID_ATTRIBUTE = 'data-resume-autofill-id';

const UNSUPPORTED_INPUT_TYPES = new Set([
  'hidden', 'password', 'file', 'checkbox', 'radio', 'submit', 'button', 'reset', 'image',
]);
const CONTROL_SELECTOR = 'input, textarea, select, [contenteditable="true"], [role="combobox"]';
const NATIVE_CONTROL_SELECTOR = 'input:not([type="hidden"]), textarea, select';
const HELPER_CONTROL_SELECTOR = [
  '[class*="area-code" i]', '[class*="area_code" i]',
  '[class*="country-code" i]', '[class*="country_code" i]',
  '[class*="region-code" i]', '[class*="region_code" i]',
  '[data-field*="area-code" i]', '[data-field*="country-code" i]',
].join(', ');
const PICKER_CONTROL_SELECTOR = [
  '[class*="date-picker" i]', '[class*="date_picker" i]',
  '[class*="month-picker" i]', '[class*="month_picker" i]',
  '[class*="time-picker" i]', '[class*="time_picker" i]',
  '[data-picker]',
].join(', ');

export type FillableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLElement;

function isHtmlElement(element: Element): element is HTMLElement {
  const constructor = element.ownerDocument.defaultView?.HTMLElement;
  return constructor ? element instanceof constructor : typeof HTMLElement !== 'undefined' && element instanceof HTMLElement;
}

function isInputElement(element: Element): element is HTMLInputElement {
  const constructor = element.ownerDocument.defaultView?.HTMLInputElement;
  return constructor ? element instanceof constructor : element.tagName === 'INPUT';
}

function isTextAreaElement(element: Element): element is HTMLTextAreaElement {
  const constructor = element.ownerDocument.defaultView?.HTMLTextAreaElement;
  return constructor ? element instanceof constructor : element.tagName === 'TEXTAREA';
}

function isSelectElement(element: Element): element is HTMLSelectElement {
  const constructor = element.ownerDocument.defaultView?.HTMLSelectElement;
  return constructor ? element instanceof constructor : element.tagName === 'SELECT';
}

function cleanText(value: string | null | undefined): string {
  return (value ?? '').replace(/[\s\u00a0]+/g, ' ').replace(/^[*＊]\s*|\s*[*＊]$/g, '').trim();
}

function ownerStyle(element: Element): CSSStyleDeclaration | null {
  return element.ownerDocument.defaultView?.getComputedStyle(element) ?? null;
}

function isHiddenByDom(element: HTMLElement): boolean {
  let current: HTMLElement | null = element;
  while (current) {
    if (current.hidden || current.getAttribute('aria-hidden') === 'true') return true;
    const style = ownerStyle(current);
    if (style?.display === 'none' || style?.visibility === 'hidden' || style?.visibility === 'collapse') return true;
    current = current.parentElement;
  }
  return false;
}

function hasRenderedSize(element: HTMLElement): boolean {
  const userAgent = element.ownerDocument.defaultView?.navigator.userAgent ?? '';
  if (/happydom|happy-dom|jsdom/i.test(userAgent)) return true;
  if (typeof element.getClientRects !== 'function') return true;
  const rects = element.getClientRects();
  if (rects.length === 0) return false;
  return Array.from(rects).some((rect) => rect.width > 0 && rect.height > 0);
}

function isHelperControl(element: HTMLElement): boolean {
  try {
    return element.closest(HELPER_CONTROL_SELECTOR) !== null;
  } catch {
    return false;
  }
}

function isExplicitPickerInput(element: HTMLInputElement): boolean {
  try {
    return element.closest(PICKER_CONTROL_SELECTOR) !== null;
  } catch {
    return false;
  }
}

export function isFillableElement(element: Element): element is FillableElement {
  if (!isHtmlElement(element)) return false;
  if (element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true') return false;
  if (isHiddenByDom(element) || !hasRenderedSize(element) || isHelperControl(element)) return false;

  if (isInputElement(element)) {
    if (UNSUPPORTED_INPUT_TYPES.has(element.type)) return false;
    if (element.readOnly) {
      return isExplicitPickerInput(element)
        || element.getAttribute('role') === 'combobox'
        || element.getAttribute('aria-haspopup') === 'listbox'
        || element.parentElement?.getAttribute('role') === 'combobox'
        || element.closest('[role="combobox"]') !== null;
    }
    return true;
  }
  if (isTextAreaElement(element)) return !element.readOnly;
  if (isSelectElement(element)) return true;
  if (element.isContentEditable) return true;
  if (element.getAttribute('role') === 'combobox') {
    return element.querySelector(NATIVE_CONTROL_SELECTOR) === null;
  }
  return false;
}

function shortVisibleText(element: Element | null, target: HTMLElement): string {
  if (!element || element.contains(target) || element.querySelector(NATIVE_CONTROL_SELECTOR)) return '';
  const text = cleanText(element.textContent);
  if (!text || text.length > 60 || /^(请输入|请选择|select|choose|please select)/i.test(text)) return '';
  return text;
}

function isLabelLike(element: Element): boolean {
  if (/^(LABEL|LEGEND|DT)$/.test(element.tagName)) return true;
  if (/^H[1-6]$/.test(element.tagName) || element.getAttribute('role') === 'heading') return true;
  const signature = `${element.id} ${typeof element.className === 'string' ? element.className : ''}`.toLowerCase();
  return /(^|[\s_-])(label|title|caption)([\s_-]|$)/.test(signature)
    || /formitemlabel|form-item-label|fieldlabel|field-label|itemlabel|item-label/.test(signature);
}

function structuralLabel(element: HTMLElement): string {
  let current: HTMLElement | null = element;
  for (let depth = 0; current?.parentElement && depth < 6; depth += 1) {
    const parent: HTMLElement = current.parentElement;
    const directChildren: Element[] = Array.from(parent.children);
    const labelCandidates = directChildren
      .filter((candidate) => candidate !== current && !candidate.contains(current) && isLabelLike(candidate))
      .map((candidate) => shortVisibleText(candidate, element))
      .filter(Boolean);
    if (labelCandidates.length) return [...new Set(labelCandidates)].join(' ');

    const previous = current.previousElementSibling;
    if (previous && isLabelLike(previous)) {
      const text = shortVisibleText(previous, element);
      if (text) return text;
    }
    current = parent;
  }
  return '';
}

function associatedLabel(element: HTMLElement): string {
  const fragments: string[] = [];
  if (isInputElement(element) || isTextAreaElement(element) || isSelectElement(element)) {
    for (const label of Array.from(element.labels ?? [])) {
      const text = cleanText(label.textContent);
      if (text) fragments.push(text);
    }
  }
  const wrappingLabel = element.closest('label');
  if (wrappingLabel) {
    const text = cleanText(wrappingLabel.textContent);
    if (text) fragments.push(text);
  }
  const structureText = structuralLabel(element);
  if (structureText) fragments.push(structureText);
  return [...new Set(fragments)].join(' ');
}

function ariaText(element: HTMLElement): string {
  const direct = cleanText(element.getAttribute('aria-label'));
  const labelledBy = (element.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .map((id) => cleanText(element.ownerDocument.getElementById(id)?.textContent))
    .filter(Boolean)
    .join(' ');
  return [direct, labelledBy].filter(Boolean).join(' ');
}

function nearbyVisibleText(element: HTMLElement): string {
  const fragments: string[] = [];
  const label = structuralLabel(element);
  if (label) fragments.push(label);

  let current: HTMLElement | null = element;
  for (let depth = 0; current?.parentElement && depth < 12; depth += 1) {
    const parent: HTMLElement = current.parentElement;
    for (const child of Array.from(parent.children) as Element[]) {
      if (!isLabelLike(child) || child.contains(element)) continue;
      const text = shortVisibleText(child, element);
      if (text) fragments.push(text);
    }
    const previous = parent.previousElementSibling;
    if (previous && isLabelLike(previous)) {
      const text = shortVisibleText(previous, element);
      if (text) fragments.push(text);
    }
    const ariaLabel = cleanText(parent.getAttribute('aria-label'));
    if (ariaLabel && ariaLabel.length <= 60) fragments.push(ariaLabel);
    current = parent;
  }
  return [...new Set(fragments)].join(' ').slice(0, 500);
}

function technicalMetadata(element: HTMLElement): string {
  const fragments: string[] = [];
  let current: HTMLElement | null = element;
  for (let depth = 0; current && depth < 12; depth += 1, current = current.parentElement) {
    if (current.id) fragments.push(current.id);
    if (typeof current.className === 'string' && current.className) fragments.push(current.className);
    for (const attribute of [
      'data-field-name', 'data-field', 'data-name', 'data-testid', 'data-section', 'data-group-id',
    ]) {
      const value = current.getAttribute(attribute);
      if (value) fragments.push(value);
    }
  }
  return [...new Set(fragments)].join(' ').slice(0, 500);
}

export function fieldContext(element: FillableElement): FieldContext {
  const input = isInputElement(element) ? element : null;
  return {
    label: associatedLabel(element),
    aria: ariaText(element),
    placeholder: input?.placeholder ?? (isTextAreaElement(element) ? element.placeholder : ''),
    name: [
      element.getAttribute('name'),
      element.id,
      element.getAttribute('data-field-name'),
      element.getAttribute('data-field'),
      element.getAttribute('data-name'),
    ].filter(Boolean).join(' '),
    nearby: nearbyVisibleText(element),
    metadata: technicalMetadata(element),
    autocomplete: input?.autocomplete ?? (isTextAreaElement(element) ? element.autocomplete : ''),
    inputType: input?.type ?? element.tagName.toLowerCase(),
  };
}

interface MatchCandidate {
  element: FillableElement;
  index: number;
  match: Omit<FillMatch, 'elementId'>;
}

function candidateQuality(candidate: MatchCandidate): number {
  let score = candidate.match.confidence * 100;
  const evidence = candidate.match.evidence;
  if (evidence.startsWith('autocomplete=')) score += 12;
  else if (evidence.startsWith('标签')) score += 10;
  else if (evidence.startsWith('ARIA')) score += 8;
  else if (evidence.startsWith('占位符')) score += 6;
  else if (evidence.startsWith('字段名')) score += 4;
  if (isInputElement(candidate.element) && !candidate.element.readOnly) score += 2;
  if (candidate.match.field === 'phone' && isInputElement(candidate.element) && candidate.element.type === 'tel') score += 3;
  return score;
}

function isUnsafePersonalMatch(field: AutofillFieldKey, context: FieldContext): boolean {
  if (field !== 'phone') return false;
  const visibleText = normalizeMatchText(`${context.label} ${context.aria} ${context.placeholder} ${context.nearby}`);
  return /紧急联系人|应急联系人|emergencycontact/.test(visibleText);
}

function createScanId(documentValue: Document): string {
  const cryptoValue = documentValue.defaultView?.crypto ?? globalThis.crypto;
  return cryptoValue?.randomUUID?.() ?? `scan-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function scanDocument(documentValue: Document, profileValue: unknown): FillMatch[] {
  const profile = normalizeProfile(profileValue);
  const elements = Array.from(documentValue.querySelectorAll(CONTROL_SELECTOR)).filter(isFillableElement);
  const scanId = createScanId(documentValue);
  const occurrences = new Map<AutofillFieldKey, number>();
  const candidates: MatchCandidate[] = [];
  const personalCandidates = new Map<AutofillFieldKey, MatchCandidate>();

  documentValue.querySelectorAll(`[${ELEMENT_ID_ATTRIBUTE}]`).forEach((element) => {
    element.removeAttribute(ELEMENT_ID_ATTRIBUTE);
  });

  elements.forEach((element, index) => {
    const context = fieldContext(element);
    const initialMatch = matchFieldContext(context, profile);
    if (!initialMatch || isUnsafePersonalMatch(initialMatch.field, context)) return;

    if (isRepeatableAutofillField(initialMatch.field)) {
      const occurrence = occurrences.get(initialMatch.field) ?? 0;
      const match = occurrence > 0 ? matchFieldContext(context, profile, occurrence) : initialMatch;
      occurrences.set(initialMatch.field, occurrence + 1);
      if (match?.value) candidates.push({ element, index, match });
      return;
    }

    if (!initialMatch.value) return;
    const candidate: MatchCandidate = { element, index, match: initialMatch };
    const existing = personalCandidates.get(initialMatch.field);
    if (!existing || candidateQuality(candidate) > candidateQuality(existing)) {
      personalCandidates.set(initialMatch.field, candidate);
    }
  });

  candidates.push(...personalCandidates.values());
  return candidates
    .sort((left, right) => left.index - right.index)
    .map(({ element, index, match }) => {
      const elementId = `${scanId}-${index}`;
      element.setAttribute(ELEMENT_ID_ATTRIBUTE, elementId);
      return { elementId, ...match };
    });
}
