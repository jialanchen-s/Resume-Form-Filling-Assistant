export interface EducationEntry {
  id: string;
  level: string;
  school: string;
  college: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  gpa: string;
  gradeRanking: string;
}

export interface ExperienceEntry {
  id: string;
  company: string;
  department: string;
  jobTitle: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  technologies: string;
  link: string;
  description: string;
}

interface ResumeScalarProfile {
  fullName: string;
  firstName: string;
  lastName: string;
  age: string;
  idNumber: string;
  householdRegistration: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  englishCertificates: string;
  summary: string;
  skills: string;
  /** 兼容旧版存储；界面升级后由第一条工作经历派生。 */
  jobTitle: string;
  company: string;
  /** 兼容旧版存储；界面升级后由第一条教育经历派生。 */
  school: string;
  degree: string;
  major: string;
  graduationDate: string;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  /** 可选：用户为该字段指定的匹配别名列表（逗号分隔） */
  matchAliases: string;
}

export interface ResumeProfile extends ResumeScalarProfile {
  educationHistory: EducationEntry[];
  internshipHistory: ExperienceEntry[];
  workHistory: ExperienceEntry[];
  projectHistory: ProjectEntry[];
  /** 用户自由添加的自定义字段 */
  customFields: CustomField[];
  /** 已有内置字段的标签重命名映射 */
  fieldLabelOverrides: Record<string, string>;
}

export type ResumeFieldKey = keyof ResumeScalarProfile;

export interface ResumeFieldDefinition {
  key: ResumeFieldKey;
  label: string;
  inputType: 'text' | 'email' | 'tel' | 'url' | 'number' | 'textarea';
  placeholder: string;
}

export const PERSONAL_FIELDS: ResumeFieldDefinition[] = [
  { key: 'fullName', label: '姓名', inputType: 'text', placeholder: '张三 / Alex Chen' },
  { key: 'firstName', label: '名', inputType: 'text', placeholder: 'Alex' },
  { key: 'lastName', label: '姓', inputType: 'text', placeholder: 'Chen' },
  { key: 'age', label: '年龄', inputType: 'number', placeholder: '25' },
  { key: 'idNumber', label: '身份证号', inputType: 'text', placeholder: '仅保存在浏览器本地' },
  { key: 'householdRegistration', label: '户籍', inputType: 'text', placeholder: '上海市' },
  { key: 'email', label: '邮箱', inputType: 'email', placeholder: 'name@example.com' },
  { key: 'phone', label: '电话', inputType: 'tel', placeholder: '+86 138 0000 0000' },
  { key: 'location', label: '所在地', inputType: 'text', placeholder: '上海' },
  { key: 'website', label: '个人网站', inputType: 'url', placeholder: 'https://example.com' },
  { key: 'linkedin', label: 'LinkedIn', inputType: 'url', placeholder: 'https://linkedin.com/in/...' },
  { key: 'github', label: 'GitHub', inputType: 'url', placeholder: 'https://github.com/...' },
  { key: 'englishCertificates', label: '英语等级/证书', inputType: 'text', placeholder: 'CET-6 550 / IELTS 7.0' },
  { key: 'skills', label: '技能', inputType: 'textarea', placeholder: 'TypeScript, React, Node.js' },
  { key: 'summary', label: '个人简介', inputType: 'textarea', placeholder: '简要介绍你的经验和优势' },
];

const SCALAR_KEYS = [
  'fullName', 'firstName', 'lastName', 'age', 'idNumber', 'householdRegistration', 'email', 'phone', 'location',
  'website', 'linkedin', 'github', 'englishCertificates', 'summary', 'skills', 'jobTitle', 'company', 'school',
  'degree', 'major', 'graduationDate',
] as const satisfies readonly ResumeFieldKey[];

let generatedId = 0;

function createId(prefix: string): string {
  generatedId += 1;
  return `${prefix}-${Date.now()}-${generatedId}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeEducation(value: unknown, index: number): EducationEntry {
  const source = asRecord(value);
  return {
    id: stringValue(source.id) || `education-${index + 1}`,
    level: stringValue(source.level),
    school: stringValue(source.school),
    college: stringValue(source.college),
    major: stringValue(source.major),
    degree: stringValue(source.degree),
    startDate: stringValue(source.startDate),
    endDate: stringValue(source.endDate) || stringValue(source.graduationDate),
    gpa: stringValue(source.gpa),
    gradeRanking: stringValue(source.gradeRanking) || stringValue(source.ranking),
  };
}

function normalizeExperience(value: unknown, index: number, prefix: string): ExperienceEntry {
  const source = asRecord(value);
  return {
    id: stringValue(source.id) || `${prefix}-${index + 1}`,
    company: stringValue(source.company),
    department: stringValue(source.department),
    jobTitle: stringValue(source.jobTitle) || stringValue(source.position),
    location: stringValue(source.location),
    startDate: stringValue(source.startDate),
    endDate: stringValue(source.endDate),
    description: stringValue(source.description),
  };
}

function normalizeProject(value: unknown, index: number): ProjectEntry {
  const source = asRecord(value);
  return {
    id: stringValue(source.id) || `project-${index + 1}`,
    name: stringValue(source.name),
    role: stringValue(source.role),
    startDate: stringValue(source.startDate),
    endDate: stringValue(source.endDate),
    technologies: stringValue(source.technologies) || stringValue(source.techStack),
    link: stringValue(source.link),
    description: stringValue(source.description),
  };
}

export function createEducationEntry(values: Partial<EducationEntry> = {}): EducationEntry {
  return normalizeEducation({ ...values, id: values.id || createId('education') }, 0);
}

export function createExperienceEntry(prefix: 'internship' | 'work', values: Partial<ExperienceEntry> = {}): ExperienceEntry {
  return normalizeExperience({ ...values, id: values.id || createId(prefix) }, 0, prefix);
}

export function createProjectEntry(values: Partial<ProjectEntry> = {}): ProjectEntry {
  return normalizeProject({ ...values, id: values.id || createId('project') }, 0);
}

export const EMPTY_PROFILE: ResumeProfile = {
  fullName: '', firstName: '', lastName: '', age: '', idNumber: '', householdRegistration: '', email: '', phone: '',
  location: '', website: '', linkedin: '', github: '', englishCertificates: '', summary: '', skills: '', jobTitle: '',
  company: '', school: '', degree: '', major: '', graduationDate: '', educationHistory: [], internshipHistory: [],
  workHistory: [], projectHistory: [], customFields: [], fieldLabelOverrides: {},
};

export function createEmptyProfile(): ResumeProfile {
  return { ...EMPTY_PROFILE, educationHistory: [], internshipHistory: [], workHistory: [], projectHistory: [], customFields: [], fieldLabelOverrides: {} };
}

export function createCustomField(label = '', value = ''): CustomField {
  return { id: createId('custom'), label, value, matchAliases: '' };
}

const SECTION_HEADINGS = /^(教育|教育经历|实习经历|工作经历|项目经历|技能|专业技能|个人简介|自我评价|education|internships?|experience|work experience|projects?|skills|summary|profile)$/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findLabeledValue(lines: string[], labels: string[]): string {
  const pattern = new RegExp(`^(?:${labels.map(escapeRegExp).join('|')})\\s*[:：-]\\s*(.+)$`, 'i');
  for (const line of lines) {
    const match = line.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return '';
}

function findSection(lines: string[], headings: string[]): string {
  const headingPattern = new RegExp(`^(?:${headings.map(escapeRegExp).join('|')})\\s*[:：]?(.*)$`, 'i');
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index]?.match(headingPattern);
    if (!match) continue;
    const inlineValue = match[1]?.trim();
    if (inlineValue) return inlineValue;
    const values: string[] = [];
    for (let cursor = index + 1; cursor < Math.min(lines.length, index + 5); cursor += 1) {
      const line = lines[cursor];
      if (!line || SECTION_HEADINGS.test(line)) break;
      values.push(line);
    }
    return values.join(', ');
  }
  return '';
}

function findNameCandidate(lines: string[]): string {
  return lines.find((line) => {
    if (line.length < 2 || line.length > 40) return false;
    if (/@|https?:|www\.|\d{4,}/i.test(line) || SECTION_HEADINGS.test(line)) return false;
    return /^[\p{Script=Han}·]{2,8}$/u.test(line) || /^[A-Za-z][A-Za-z .'-]{1,38}$/.test(line);
  }) || '';
}

function firstMatch(text: string, pattern: RegExp): string {
  return text.match(pattern)?.[0]?.replace(/[),.;]+$/, '') || '';
}

export function normalizeProfile(value: unknown): ResumeProfile {
  const source = asRecord(value);
  const scalar = Object.fromEntries(SCALAR_KEYS.map((key) => [key, stringValue(source[key])])) as unknown as ResumeScalarProfile;
  const hasEducationHistory = Array.isArray(source.educationHistory);
  const hasWorkHistory = Array.isArray(source.workHistory);
  const educationSource = hasEducationHistory ? source.educationHistory as unknown[] : [];
  const internshipSource = Array.isArray(source.internshipHistory) ? source.internshipHistory : [];
  const workSource = hasWorkHistory ? source.workHistory as unknown[] : [];
  const projectSource = Array.isArray(source.projectHistory) ? source.projectHistory : [];

  const educationHistory = educationSource.map(normalizeEducation);
  if (!hasEducationHistory && !educationHistory.length && (scalar.school || scalar.degree || scalar.major || scalar.graduationDate)) {
    educationHistory.push(normalizeEducation({ school: scalar.school, degree: scalar.degree, major: scalar.major, endDate: scalar.graduationDate }, 0));
  }
  const workHistory = workSource.map((entry, index) => normalizeExperience(entry, index, 'work'));
  if (!hasWorkHistory && !workHistory.length && (scalar.company || scalar.jobTitle)) {
    workHistory.push(normalizeExperience({ company: scalar.company, jobTitle: scalar.jobTitle }, 0, 'work'));
  }

  const firstEducation = educationHistory[0];
  const firstWork = workHistory[0];
  return {
    ...scalar,
    school: firstEducation?.school || (hasEducationHistory ? '' : scalar.school),
    degree: firstEducation?.degree || firstEducation?.level || (hasEducationHistory ? '' : scalar.degree),
    major: firstEducation?.major || (hasEducationHistory ? '' : scalar.major),
    graduationDate: firstEducation?.endDate || (hasEducationHistory ? '' : scalar.graduationDate),
    company: firstWork?.company || (hasWorkHistory ? '' : scalar.company),
    jobTitle: firstWork?.jobTitle || (hasWorkHistory ? '' : scalar.jobTitle),
    educationHistory,
    internshipHistory: internshipSource.map((entry, index) => normalizeExperience(entry, index, 'internship')),
    workHistory,
    projectHistory: projectSource.map(normalizeProject),
    customFields: (Array.isArray(source.customFields) ? source.customFields : []).map((entry: unknown, index: number) => {
      const cf = asRecord(entry);
      return { id: stringValue(cf.id) || `custom-${index + 1}`, label: stringValue(cf.label), value: stringValue(cf.value), matchAliases: stringValue(cf.matchAliases) };
    }),
    fieldLabelOverrides: source.fieldLabelOverrides && typeof source.fieldLabelOverrides === 'object' && !Array.isArray(source.fieldLabelOverrides)
      ? Object.fromEntries(Object.entries(source.fieldLabelOverrides as Record<string, unknown>).map(([key, value]) => [key, stringValue(value)]).filter(([, value]) => value))
      : {},
  };
}

export function mergeProfiles(currentValue: ResumeProfile, importedValue: ResumeProfile): ResumeProfile {
  const current = normalizeProfile(currentValue);
  const imported = normalizeProfile(importedValue);
  const merged = { ...current };
  for (const key of SCALAR_KEYS) {
    if (imported[key]) merged[key] = imported[key];
  }
  if (imported.educationHistory.length) merged.educationHistory = imported.educationHistory;
  if (imported.internshipHistory.length) merged.internshipHistory = imported.internshipHistory;
  if (imported.workHistory.length) merged.workHistory = imported.workHistory;
  if (imported.projectHistory.length) merged.projectHistory = imported.projectHistory;
  // 自定义字段和标签覆盖保留原有，导入不覆盖
  merged.customFields = current.customFields;
  merged.fieldLabelOverrides = current.fieldLabelOverrides;
  return normalizeProfile(merged);
}

const ANY_SECTION_HEADING = /^(教育(?:经历|背景)?|实习(?:经历|经验)?|工作(?:经历|经验)?|职业经历|项目(?:经历|经验)?|技能|专业技能|个人简介|自我评价|education|internships?|work experience|employment|experience|projects?|skills|summary|profile)\s*[:：]?$/i;
const DATE_TOKEN = /(?:19|20)\d{2}(?:[-/.年](?:0?[1-9]|1[0-2])(?:月)?)?/g;

function normalizedDate(value: string): string {
  return value.replace(/[/.年]/g, '-').replace(/月/g, '').replace(/-$/, '').replace(/-(\d)(?:$)/, '-0$1');
}

function dateRange(text: string): { startDate: string; endDate: string } {
  const dates = text.match(DATE_TOKEN)?.map(normalizedDate) ?? [];
  return {
    startDate: dates.length > 1 ? dates[0] || '' : '',
    endDate: /至今|现在|present|current/i.test(text) ? '至今' : dates.at(-1) || '',
  };
}

function sectionLines(lines: string[], headings: string[]): string[] {
  const pattern = new RegExp(`^(?:${headings.map(escapeRegExp).join('|')})\\s*[:：]?$`, 'i');
  const start = lines.findIndex((line) => pattern.test(line));
  if (start < 0) return [];
  const result: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line || ANY_SECTION_HEADING.test(line)) break;
    result.push(line);
  }
  return result;
}

function splitBlocks(lines: string[], isAnchor: (line: string) => boolean): string[][] {
  const blocks: string[][] = [];
  for (const line of lines) {
    if (isAnchor(line)) blocks.push([line]);
    else if (blocks.length) blocks.at(-1)?.push(line);
  }
  return blocks.length ? blocks : lines.length ? [lines] : [];
}

function schoolFromLine(line: string): string {
  const labeled = findLabeledValue([line], ['本科院校', '本科学校', '硕士院校', '硕士学校', '研究生院校', '博士院校', '学校', '院校', 'school', 'university', 'college']);
  if (labeled) return labeled;
  return line.match(/[\p{Script=Han}·]{2,}(?:大学|学院)/u)?.[0]
    || line.match(/(?:University|College|Institute) of [A-Za-z&.' -]+/i)?.[0]?.trim()
    || line.match(/[A-Z][A-Za-z&.' -]{1,70}(?:University|College|Institute)/)?.[0]?.trim()
    || '';
}

function extractEducationHistory(lines: string[]): EducationEntry[] {
  const section = sectionLines(lines, ['教育', '教育经历', '教育背景', 'education']);
  const source = section.length ? section : lines;
  const blocks = splitBlocks(source, (line) =>
    /^(?:本科|硕士|研究生|博士)?(?:院校|学校)\s*[:：-]/.test(line)
      || /大学|(?:^|\s)(?:University|College|Institute)(?:\s|$)|(?:University|College|Institute)\s*$/i.test(line),
  );
  const entries: EducationEntry[] = [];

  for (const block of blocks) {
    const context = block.join('\n');
    const school = block.map(schoolFromLine).find(Boolean) || '';
    if (!school) continue;
    const level = findLabeledValue(block, ['教育层次', '学历层次', '学历'])
      || context.match(/博士|硕士|研究生|本科|大专|Ph\.?D\.?|Master(?:'s)?|Bachelor(?:'s)?|Associate/i)?.[0] || '';
    const degree = findLabeledValue(block, ['学位', 'degree'])
      || context.match(/(?:工学|理学|文学|管理学|经济学|法学)?(?:博士|硕士|学士)(?:学位)?|Ph\.?D\.?|Master of [A-Za-z ]+|Bachelor of [A-Za-z ]+/i)?.[0] || '';
    const dates = dateRange(context);
    const ranking = context.match(/(?:成绩|专业|年级)?排名\s*[:：]?\s*([^\n,，;；]+)/i)?.[1]?.trim() || '';
    const gpa = context.match(/GPA\s*[:：]?\s*([\d.]+(?:\s*\/\s*[\d.]+)?)/i)?.[1]?.trim() || '';
    entries.push(createEducationEntry({
      level,
      school,
      college: findLabeledValue(block, ['学院', '院系', 'college', 'department']),
      major: findLabeledValue(block, ['专业', '主修', 'major', 'field of study']),
      degree,
      ...dates,
      gpa,
      gradeRanking: ranking,
    }));
  }
  return entries;
}

function experienceDescription(block: string[]): string {
  const labeled = findLabeledValue(block, ['工作内容', '实习内容', '职责', '描述', 'description', 'responsibilities']);
  if (labeled) return labeled;
  return block.filter((line, index) => index > 0 && !/^(?:职位|岗位|部门|地点|开始时间|结束时间|时间|position|job title|department|location|start date|end date)\s*[:：-]/i.test(line)).join('\n');
}

function extractExperienceHistory(lines: string[], kind: 'internship' | 'work'): ExperienceEntry[] {
  const headings = kind === 'internship'
    ? ['实习经历', '实习经验', '实习', 'internship', 'internships']
    : ['工作经历', '工作经验', '职业经历', 'work experience', 'employment', 'experience'];
  const source = sectionLines(lines, headings);
  if (!source.length) return [];
  const blocks = splitBlocks(source, (line) =>
    /^(?:实习公司|实习单位|工作单位|当前公司|公司|雇主|company|employer)\s*[:：-]/i.test(line)
      || /公司|集团|银行|研究院|事务所|有限公司|\b(?:Inc|Ltd|LLC|Company)\b/i.test(line),
  );

  return blocks.map((block) => {
    const context = block.join('\n');
    const company = findLabeledValue(block, ['实习公司', '实习单位', '工作单位', '当前公司', '公司', '雇主', 'company', 'employer'])
      || block.find((line) => /公司|集团|银行|研究院|事务所|有限公司|\b(?:Inc|Ltd|LLC|Company)\b/i.test(line)) || '';
    const dates = dateRange(context);
    return createExperienceEntry(kind, {
      company,
      department: findLabeledValue(block, ['部门', '事业部', 'department', 'division']),
      jobTitle: findLabeledValue(block, ['职位', '岗位', '职务', 'position', 'job title', 'role'])
        || block.find((line) => /实习生|工程师|经理|顾问|分析师|intern|engineer|manager|consultant|analyst/i.test(line)) || '',
      location: findLabeledValue(block, ['地点', '工作地点', 'location', 'city']),
      ...dates,
      description: experienceDescription(block),
    });
  }).filter((entry) => entry.company || entry.jobTitle || entry.description);
}

function extractProjectHistory(lines: string[]): ProjectEntry[] {
  const source = sectionLines(lines, ['项目经历', '项目经验', '项目', 'project', 'projects']);
  if (!source.length) return [];
  const blocks = splitBlocks(source, (line) => /^(?:项目名称|项目名|project name)\s*[:：-]/i.test(line));
  return blocks.map((block) => {
    const context = block.join('\n');
    const dates = dateRange(context);
    return createProjectEntry({
      name: findLabeledValue(block, ['项目名称', '项目名', 'project name']) || block[0] || '',
      role: findLabeledValue(block, ['项目角色', '担任角色', '职责', 'role']),
      ...dates,
      technologies: findLabeledValue(block, ['技术栈', '项目技术', '使用技术', 'technologies', 'tech stack']),
      link: findLabeledValue(block, ['项目链接', '项目地址', 'project link', 'url']) || firstMatch(context, /https?:\/\/[^\s<>]+/i),
      description: findLabeledValue(block, ['项目描述', '项目内容', 'description'])
        || block.filter((line, index) => index > 0 && !/^(?:项目角色|担任角色|技术栈|项目技术|项目链接|开始时间|结束时间|role|technologies|tech stack)\s*[:：-]/i.test(line)).join('\n'),
    });
  }).filter((entry) => entry.name || entry.description);
}

export function parseResumeText(rawText: string): ResumeProfile {
  const text = rawText.replace(/\r/g, '\n').replace(/[\t ]+/g, ' ').trim();
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const urls = text.match(/(?:https?:\/\/|www\.)[^\s<>]+/gi) ?? [];
  const fullName = findLabeledValue(lines, ['姓名', 'name', 'full name']) || findNameCandidate(lines);
  let firstName = findLabeledValue(lines, ['名', 'first name', 'given name']);
  let lastName = findLabeledValue(lines, ['姓', 'last name', 'family name', 'surname']);
  if (fullName && !firstName && !lastName && /^[A-Za-z]/.test(fullName)) {
    const parts = fullName.split(/\s+/);
    firstName = parts[0] || '';
    lastName = parts.slice(1).join(' ');
  }
  const linkedin = urls.find((url) => /linkedin\.com/i.test(url)) || '';
  const github = urls.find((url) => /github\.com/i.test(url)) || '';
  const website = urls.find((url) => !/linkedin\.com|github\.com/i.test(url)) || '';
  const certificateMatches = text.match(/(?:CET|TEM)[-\s]?[468](?:\s*[:：]?\s*\d{3})?|IELTS\s*[:：]?\s*[\d.]+|TOEFL\s*[:：]?\s*\d{2,3}|雅思\s*[:：]?\s*[\d.]+|托福\s*[:：]?\s*\d{2,3}/gi) ?? [];
  const educationHistory = extractEducationHistory(lines);
  const internshipHistory = extractExperienceHistory(lines, 'internship');
  const workHistory = extractExperienceHistory(lines, 'work');
  const projectHistory = extractProjectHistory(lines);
  const school = educationHistory[0]?.school || findLabeledValue(lines, ['学校', '院校', 'school', 'university']) || '';

  return normalizeProfile({
    fullName, firstName, lastName,
    age: findLabeledValue(lines, ['年龄', '周岁', 'age']) || text.match(/年龄\s*[:：]?\s*(\d{1,3})/)?.[1] || '',
    idNumber: findLabeledValue(lines, ['身份证号', '身份证号码', '证件号码', '居民身份证', 'national id', 'id number'])
      || text.match(/(?<!\d)\d{17}[\dXx](?!\d)/)?.[0] || '',
    householdRegistration: findLabeledValue(lines, ['户籍', '户口所在地', '户籍所在地', '籍贯', 'household registration', 'native place']),
    email: findLabeledValue(lines, ['邮箱', '电子邮箱', 'email', 'e-mail']) || firstMatch(text, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i),
    phone: findLabeledValue(lines, ['电话', '手机', '联系电话', 'phone', 'mobile', 'tel']) || firstMatch(text, /(?:\+?\d[\d ()-]{6,}\d)/),
    location: findLabeledValue(lines, ['所在地', '城市', '地址', 'location', 'city', 'address']),
    website, linkedin, github,
    englishCertificates: findLabeledValue(lines, ['英语等级', '英语证书', '英语水平', '外语水平', 'english certificate', 'english level']) || [...new Set(certificateMatches)].join(', '),
    summary: findSection(lines, ['个人简介', '自我评价', '职业概述', 'summary', 'profile', 'about me']),
    skills: findSection(lines, ['技能', '专业技能', '技术栈', 'skills', 'technical skills']),
    company: findLabeledValue(lines, ['当前公司', '公司', '雇主', 'company', 'employer']),
    jobTitle: findLabeledValue(lines, ['当前职位', '职位', '求职意向', 'job title', 'current title', 'position']),
    school,
    degree: educationHistory[0]?.degree || educationHistory[0]?.level || '',
    major: educationHistory[0]?.major || '',
    graduationDate: educationHistory[0]?.endDate || '',
    educationHistory: educationHistory.length ? educationHistory : undefined,
    internshipHistory,
    workHistory: workHistory.length ? workHistory : undefined,
    projectHistory,
  });
}
