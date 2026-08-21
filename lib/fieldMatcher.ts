import { normalizeProfile, type ResumeProfile } from './resume';

export type AutofillFieldKey =
  | 'fullName' | 'firstName' | 'lastName' | 'age' | 'idNumber' | 'householdRegistration'
  | 'email' | 'phone' | 'location' | 'website' | 'linkedin' | 'github' | 'englishCertificates' | 'summary' | 'skills'
  | 'educationLevel' | 'educationSchool' | 'educationCollege' | 'educationMajor' | 'educationDegree'
  | 'educationStartDate' | 'educationEndDate' | 'educationGpa' | 'educationGradeRanking'
  | 'internshipCompany' | 'internshipDepartment' | 'internshipJobTitle' | 'internshipLocation'
  | 'internshipStartDate' | 'internshipEndDate' | 'internshipDescription'
  | 'workCompany' | 'workDepartment' | 'workJobTitle' | 'workLocation' | 'workStartDate' | 'workEndDate' | 'workDescription'
  | 'projectName' | 'projectRole' | 'projectStartDate' | 'projectEndDate' | 'projectTechnologies' | 'projectLink' | 'projectDescription';

type FieldDomain = 'personal' | 'education' | 'internship' | 'work' | 'project';
type AutofillValueMap = Record<AutofillFieldKey, string[]>;

export interface FieldContext {
  label: string;
  aria: string;
  placeholder: string;
  name: string;
  nearby: string;
  /** 仅用于判断教育/实习/工作/项目章节，不作为字段别名匹配证据。 */
  metadata?: string;
  autocomplete: string;
  inputType: string;
}

export interface FillMatch {
  elementId: string;
  field: AutofillFieldKey;
  fieldLabel: string;
  value: string;
  confidence: number;
  evidence: string;
}

export interface FillInstruction {
  elementId: string;
  field: AutofillFieldKey;
  value: string;
}

export interface ScanResponse {
  ok: boolean;
  matches?: FillMatch[];
  error?: string;
}

export interface ApplyResponse {
  ok: boolean;
  applied?: number;
  error?: string;
}

const FIELD_LABELS: Record<AutofillFieldKey, string> = {
  fullName: '姓名', firstName: '名', lastName: '姓', age: '年龄', idNumber: '身份证号', householdRegistration: '户籍',
  email: '邮箱', phone: '电话', location: '所在地', website: '个人网站', linkedin: 'LinkedIn', github: 'GitHub',
  englishCertificates: '英语等级/证书', summary: '个人简介', skills: '技能',
  educationLevel: '教育层次', educationSchool: '学校', educationCollege: '学院/院系', educationMajor: '专业', educationDegree: '学位',
  educationStartDate: '教育开始时间', educationEndDate: '毕业/结束时间', educationGpa: 'GPA/平均成绩', educationGradeRanking: '成绩排名',
  internshipCompany: '实习单位', internshipDepartment: '实习部门', internshipJobTitle: '实习职位', internshipLocation: '实习地点',
  internshipStartDate: '实习开始时间', internshipEndDate: '实习结束时间', internshipDescription: '实习内容',
  workCompany: '工作单位', workDepartment: '工作部门', workJobTitle: '工作职位', workLocation: '工作地点',
  workStartDate: '工作开始时间', workEndDate: '工作结束时间', workDescription: '工作内容',
  projectName: '项目名称', projectRole: '项目角色', projectStartDate: '项目开始时间', projectEndDate: '项目结束时间',
  projectTechnologies: '项目技术栈', projectLink: '项目链接', projectDescription: '项目描述',
};

const ALIASES: Record<AutofillFieldKey, string[]> = {
  fullName: ['姓名', '真实姓名', '候选人姓名', 'full name', 'legal name', 'candidate name', 'applicant name', 'name'],
  firstName: ['名字', '名', 'first name', 'given name', 'forename'],
  lastName: ['姓氏', '姓', 'last name', 'family name', 'surname'],
  age: ['年龄', '周岁', 'age'],
  idNumber: ['身份证号', '身份证号码', '证件号码', '居民身份证', 'national id', 'identity number', 'id number'],
  householdRegistration: ['户籍', '籍贯', '户口所在地', '户籍所在地', 'household registration', 'native place'],
  email: ['邮箱', '电子邮箱', '邮件地址', 'email', 'e-mail', 'email address'],
  phone: ['电话', '手机', '手机号', '联系电话', 'phone', 'mobile', 'telephone', 'phone number'],
  location: ['所在地', '居住地', '当前城市', '城市', 'location', 'current location', 'city', 'address'],
  website: ['个人网站', '作品集', '主页', 'personal website', 'portfolio', 'website', 'homepage'],
  linkedin: ['领英', 'linkedin', 'linkedin profile', 'linkedin url'],
  github: ['github', 'github profile', 'github url', '代码仓库'],
  englishCertificates: ['英语等级', '英语证书', '外语水平', '英语水平', 'english certificate', 'english level', 'language certificate'],
  summary: ['个人简介', '自我介绍', '自我评价', '职业概述', 'about me', 'professional summary', 'summary', 'profile', 'bio'],
  skills: ['技能', '专业技能', '擅长领域', 'skills', 'technical skills', 'skill set'],
  educationLevel: ['教育层次', '学历层次', '学历', 'education level', 'education type'],
  educationSchool: ['本科院校', '硕士院校', '毕业院校', '学校', '院校', 'school', 'university', 'college', 'institution'],
  educationCollege: ['学院', '院系', '系别', 'faculty', 'college department', 'academic department'],
  educationMajor: ['专业', '主修', '所学专业', 'major', 'field of study', 'discipline'],
  educationDegree: ['学位', 'degree', 'qualification'],
  educationStartDate: ['入学时间', '教育开始时间', '开始日期', 'start date', 'from date'],
  educationEndDate: ['毕业时间', '毕业日期', '教育结束时间', 'completion date', 'graduation date', 'end date'],
  educationGpa: ['gpa', '平均绩点', '平均成绩', 'grade point average'],
  educationGradeRanking: ['成绩排名', '专业排名', '年级排名', '排名', 'class rank', 'academic ranking'],
  internshipCompany: ['实习公司', '实习单位', '公司', '单位', 'company', 'employer', 'organization'],
  internshipDepartment: ['实习部门', '部门', 'department', 'division'],
  internshipJobTitle: ['实习职位', '实习岗位', '职位', '岗位', 'position', 'job title', 'role'],
  internshipLocation: ['实习地点', '工作地点', '地点', 'location', 'city'],
  internshipStartDate: ['实习开始时间', '开始时间', '开始日期', 'start date', 'from date'],
  internshipEndDate: ['实习结束时间', '结束时间', '结束日期', 'end date', 'to date'],
  internshipDescription: ['实习内容', '实习描述', '工作内容', '描述', 'desc', '职责', 'description', 'responsibilities'],
  workCompany: ['工作单位', '当前公司', '公司名称', '公司', '雇主', 'company', 'employer', 'organization'],
  workDepartment: ['工作部门', '部门', '事业部', 'department', 'division'],
  workJobTitle: ['工作职位', '当前职位', '职位名称', '职位', '岗位', 'job title', 'position', 'role'],
  workLocation: ['工作地点', '办公地点', '地点', 'location', 'city'],
  workStartDate: ['工作开始时间', '入职时间', '开始时间', 'start date', 'from date'],
  workEndDate: ['工作结束时间', '离职时间', '结束时间', 'end date', 'to date'],
  workDescription: ['工作内容', '工作描述', '描述', 'desc', '职责', '业绩', 'description', 'responsibilities', 'achievements'],
  projectName: ['项目名称', '项目名', 'project name', 'project title'],
  projectRole: ['项目角色', '担任角色', '项目职责', 'role', 'project role'],
  projectStartDate: ['项目开始时间', '开始时间', 'start date'],
  projectEndDate: ['项目结束时间', '结束时间', 'end date'],
  projectTechnologies: ['项目技术栈', '技术栈', '使用技术', 'technologies', 'tech stack'],
  projectLink: ['项目链接', '项目地址', 'project link', 'project url'],
  projectDescription: ['项目描述', '项目内容', '项目成果', '描述', 'desc', 'description', 'project description'],
};

const AUTOCOMPLETE_FIELDS: Record<string, AutofillFieldKey> = {
  name: 'fullName', 'given-name': 'firstName', 'family-name': 'lastName', email: 'email', tel: 'phone', url: 'website', 'address-level2': 'location',
};

const INPUT_TYPE_FIELDS: Record<string, AutofillFieldKey> = { email: 'email', tel: 'phone', url: 'website' };

export function normalizeMatchText(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, '');
}

function fieldDomain(field: AutofillFieldKey): FieldDomain {
  if (field.startsWith('education')) return 'education';
  if (field.startsWith('internship')) return 'internship';
  if (field.startsWith('work')) return 'work';
  if (field.startsWith('project')) return 'project';
  return 'personal';
}

export function isRepeatableAutofillField(field: AutofillFieldKey): boolean {
  return fieldDomain(field) !== 'personal';
}

function contextDomain(context: FieldContext): FieldDomain | null {
  const text = normalizeMatchText([
    context.label,
    context.aria,
    context.placeholder,
    context.name,
    context.nearby,
    context.metadata ?? '',
  ].join(' '));
  if (/项目|project|技术栈|techstack/.test(text)) return 'project';
  if (/实习|internship|internexperience/.test(text)) return 'internship';
  if (/教育|学校|院校|大学|学历|学位|专业|成绩排名|gpa|education|school|university|degree|major|academic/.test(text)) return 'education';
  if (/工作|任职|公司|职位|雇主|入职|离职|career|workexperience|employment|company|employer|jobtitle/.test(text)) return 'work';
  return null;
}

function aliasMatches(source: string, alias: string): boolean {
  if (source === alias) return true;
  const canUseContains = alias.length >= 5 || /[\p{Script=Han}]/u.test(alias) && alias.length >= 2;
  return canUseContains && source.includes(alias);
}

export function buildAutofillValues(profileValue: ResumeProfile): AutofillValueMap {
  const profile = normalizeProfile(profileValue);
  return {
    fullName: [profile.fullName], firstName: [profile.firstName], lastName: [profile.lastName], age: [profile.age],
    idNumber: [profile.idNumber], householdRegistration: [profile.householdRegistration], email: [profile.email], phone: [profile.phone],
    location: [profile.location], website: [profile.website], linkedin: [profile.linkedin], github: [profile.github],
    englishCertificates: [profile.englishCertificates], summary: [profile.summary], skills: [profile.skills],
    educationLevel: profile.educationHistory.map((entry) => entry.level),
    educationSchool: profile.educationHistory.map((entry) => entry.school),
    educationCollege: profile.educationHistory.map((entry) => entry.college),
    educationMajor: profile.educationHistory.map((entry) => entry.major),
    educationDegree: profile.educationHistory.map((entry) => entry.degree),
    educationStartDate: profile.educationHistory.map((entry) => entry.startDate),
    educationEndDate: profile.educationHistory.map((entry) => entry.endDate),
    educationGpa: profile.educationHistory.map((entry) => entry.gpa),
    educationGradeRanking: profile.educationHistory.map((entry) => entry.gradeRanking),
    internshipCompany: profile.internshipHistory.map((entry) => entry.company),
    internshipDepartment: profile.internshipHistory.map((entry) => entry.department),
    internshipJobTitle: profile.internshipHistory.map((entry) => entry.jobTitle),
    internshipLocation: profile.internshipHistory.map((entry) => entry.location),
    internshipStartDate: profile.internshipHistory.map((entry) => entry.startDate),
    internshipEndDate: profile.internshipHistory.map((entry) => entry.endDate),
    internshipDescription: profile.internshipHistory.map((entry) => entry.description),
    workCompany: profile.workHistory.map((entry) => entry.company),
    workDepartment: profile.workHistory.map((entry) => entry.department),
    workJobTitle: profile.workHistory.map((entry) => entry.jobTitle),
    workLocation: profile.workHistory.map((entry) => entry.location),
    workStartDate: profile.workHistory.map((entry) => entry.startDate),
    workEndDate: profile.workHistory.map((entry) => entry.endDate),
    workDescription: profile.workHistory.map((entry) => entry.description),
    projectName: profile.projectHistory.map((entry) => entry.name),
    projectRole: profile.projectHistory.map((entry) => entry.role),
    projectStartDate: profile.projectHistory.map((entry) => entry.startDate),
    projectEndDate: profile.projectHistory.map((entry) => entry.endDate),
    projectTechnologies: profile.projectHistory.map((entry) => entry.technologies),
    projectLink: profile.projectHistory.map((entry) => entry.link),
    projectDescription: profile.projectHistory.map((entry) => entry.description),
  };
}

export function matchFieldContext(
  context: FieldContext,
  profile: ResumeProfile,
  occurrence = 0,
): { field: AutofillFieldKey; fieldLabel: string; value: string; confidence: number; evidence: string } | null {
  const values = buildAutofillValues(profile);
  const autocomplete = context.autocomplete.toLowerCase().split(/\s+/).at(-1) ?? '';
  const autocompleteField = AUTOCOMPLETE_FIELDS[autocomplete];
  if (autocompleteField && values[autocompleteField][0]) {
    return { field: autocompleteField, fieldLabel: FIELD_LABELS[autocompleteField], value: values[autocompleteField][0] ?? '', confidence: 0.99, evidence: `autocomplete=${autocomplete}` };
  }

  const detectedDomain = contextDomain(context);
  const sources = [
    { label: '标签', value: context.label, weight: 0.97 },
    { label: 'ARIA', value: context.aria, weight: 0.93 },
    { label: '占位符', value: context.placeholder, weight: 0.88 },
    { label: '字段名', value: context.name, weight: 0.84 },
    { label: '邻近文本', value: context.nearby, weight: 0.72 },
    { label: '组合上下文', value: `${context.nearby} ${context.label} ${context.name}`, weight: 0.68 },
  ];
  let best: { field: AutofillFieldKey; confidence: number; evidence: string } | null = null;

  for (const field of Object.keys(ALIASES) as AutofillFieldKey[]) {
    if (!values[field].some(Boolean)) continue;
    const domain = fieldDomain(field);
    if (detectedDomain && domain !== detectedDomain) continue;
    if (!detectedDomain && domain !== 'personal') continue;
    for (const source of sources) {
      const normalizedSource = normalizeMatchText(source.value);
      if (!normalizedSource) continue;
      for (const rawAlias of ALIASES[field]) {
        const alias = normalizeMatchText(rawAlias);
        if (!aliasMatches(normalizedSource, alias)) continue;
        const domainBonus = detectedDomain === domain ? 0.02 : 0;
        const confidence = Math.min(0.99, (normalizedSource === alias ? source.weight : source.weight - 0.08) + domainBonus);
        if (!best || confidence > best.confidence) best = { field, confidence, evidence: `${source.label}“${source.value.trim()}”` };
      }
    }
  }

  const typeField = INPUT_TYPE_FIELDS[context.inputType.toLowerCase()];
  if (!detectedDomain && typeField && values[typeField][0] && (!best || best.confidence < 0.82)) {
    best = { field: typeField, confidence: 0.82, evidence: `输入类型 ${context.inputType}` };
  }

  // Match fieldLabelOverrides as extra aliases for built-in fields
  if (profile.fieldLabelOverrides) {
    for (const [key, overrideLabel] of Object.entries(profile.fieldLabelOverrides)) {
      if (!overrideLabel) continue;
      const builtinField = key as AutofillFieldKey;
      if (!(builtinField in ALIASES)) continue;
      if (!values[builtinField]?.some(Boolean)) continue;
      for (const source of sources) {
        const normalizedSource = normalizeMatchText(source.value);
        if (!normalizedSource) continue;
        const alias = normalizeMatchText(overrideLabel);
        if (!alias || !aliasMatches(normalizedSource, alias)) continue;
        const confidence = normalizedSource === alias ? source.weight : source.weight - 0.06;
        if (!best || confidence > best.confidence) best = { field: builtinField, confidence, evidence: `${source.label}"${source.value.trim()}"(自定义标签)` };
      }
    }
  }

  // Match customFields by label and matchAliases
  const normalizedProfile = normalizeProfile(profile);
  let customMatch: { fieldLabel: string; value: string; confidence: number; evidence: string; customFieldId: string } | null = null;
  for (const cf of normalizedProfile.customFields) {
    if (!cf.value || !cf.label) continue;
    const aliases = [cf.label, ...cf.matchAliases.split(/[,，;；]/).map((item) => item.trim()).filter(Boolean)];
    for (const source of sources) {
      const normalizedSource = normalizeMatchText(source.value);
      if (!normalizedSource) continue;
      for (const rawAlias of aliases) {
        const alias = normalizeMatchText(rawAlias);
        if (!alias || !aliasMatches(normalizedSource, alias)) continue;
        const confidence = normalizedSource === alias ? source.weight : source.weight - 0.06;
        if (!customMatch || confidence > customMatch.confidence) {
          customMatch = { fieldLabel: cf.label, value: cf.value, confidence, evidence: `${source.label}"${source.value.trim()}"(自定义)`, customFieldId: cf.id };
        }
      }
    }
  }

  // Prefer built-in match over custom if higher confidence
  if (customMatch && (!best || customMatch.confidence > best.confidence) && customMatch.confidence >= 0.62) {
    return {
      field: `custom:${customMatch.customFieldId}` as AutofillFieldKey,
      fieldLabel: customMatch.fieldLabel,
      value: customMatch.value,
      confidence: Math.round(customMatch.confidence * 100) / 100,
      evidence: customMatch.evidence,
    };
  }

  if (!best || best.confidence < 0.62) return null;
  const selectedIndex = isRepeatableAutofillField(best.field) ? occurrence : 0;
  return {
    ...best,
    fieldLabel: FIELD_LABELS[best.field] || best.field,
    value: values[best.field]?.[selectedIndex] ?? '',
    confidence: Math.round(best.confidence * 100) / 100,
  };
}
