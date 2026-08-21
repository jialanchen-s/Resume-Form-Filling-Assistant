import { describe, expect, it } from 'vitest';
import { createEducationEntry, createExperienceEntry, EMPTY_PROFILE } from './resume';
import { matchFieldContext, type FieldContext } from './fieldMatcher';

const EMPTY_CONTEXT: FieldContext = {
  label: '', aria: '', placeholder: '', name: '', nearby: '', autocomplete: '', inputType: 'text',
};

describe('matchFieldContext', () => {
  it('通过中文标签识别邮箱并给出高置信度', () => {
    const match = matchFieldContext(
      { ...EMPTY_CONTEXT, label: '电子邮箱' },
      { ...EMPTY_PROFILE, email: 'test@example.com' },
    );
    expect(match).toMatchObject({ field: 'email', value: 'test@example.com', confidence: 0.97 });
  });

  it('优先使用标准 autocomplete 属性', () => {
    const match = matchFieldContext(
      { ...EMPTY_CONTEXT, label: 'Contact', autocomplete: 'section-user tel', inputType: 'tel' },
      { ...EMPTY_PROFILE, phone: '+86 13800000000' },
    );
    expect(match).toMatchObject({ field: 'phone', confidence: 0.99, evidence: 'autocomplete=tel' });
  });

  it('不会把 username 误判成姓名', () => {
    const match = matchFieldContext(
      { ...EMPTY_CONTEXT, name: 'username' },
      { ...EMPTY_PROFILE, fullName: 'Alex Chen' },
    );
    expect(match).toBeNull();
  });

  it('区分个人网站、LinkedIn 和 GitHub', () => {
    const profile = {
      ...EMPTY_PROFILE,
      website: 'https://example.com',
      linkedin: 'https://linkedin.com/in/alex',
      github: 'https://github.com/alex',
    };
    expect(matchFieldContext({ ...EMPTY_CONTEXT, aria: 'LinkedIn Profile URL' }, profile)?.field).toBe('linkedin');
    expect(matchFieldContext({ ...EMPTY_CONTEXT, placeholder: 'GitHub URL' }, profile)?.field).toBe('github');
  });

  it('识别年龄、身份证号、户籍和英语证书字段', () => {
    const profile = {
      ...EMPTY_PROFILE,
      age: '26', idNumber: '310101199801011234', householdRegistration: '上海市', englishCertificates: 'CET-6 550',
    };
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '年龄' }, profile)?.field).toBe('age');
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '身份证号码' }, profile)?.field).toBe('idNumber');
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '户籍所在地' }, profile)?.field).toBe('householdRegistration');
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '英语等级证书' }, profile)?.field).toBe('englishCertificates');
  });

  it('按出现顺序映射多条教育记录', () => {
    const profile = {
      ...EMPTY_PROFILE,
      educationHistory: [
        createEducationEntry({ school: '本科大学', major: '' }),
        createEducationEntry({ school: '硕士大学', major: '人工智能' }),
      ],
    };
    const schoolContext = { ...EMPTY_CONTEXT, label: '学校', nearby: 'education-section 教育经历' };
    expect(matchFieldContext(schoolContext, profile, 0)).toMatchObject({ field: 'educationSchool', value: '本科大学' });
    expect(matchFieldContext(schoolContext, profile, 1)).toMatchObject({ field: 'educationSchool', value: '硕士大学' });

    const majorContext = { ...EMPTY_CONTEXT, label: '专业', nearby: 'education-item 教育经历' };
    expect(matchFieldContext(majorContext, profile, 0)).toMatchObject({ field: 'educationMajor', value: '' });
    expect(matchFieldContext(majorContext, profile, 1)).toMatchObject({ field: 'educationMajor', value: '人工智能' });
  });

  it('根据章节上下文区分实习和工作同名字段', () => {
    const profile = {
      ...EMPTY_PROFILE,
      internshipHistory: [createExperienceEntry('internship', { company: '实习公司' })],
      workHistory: [createExperienceEntry('work', { company: '工作公司' })],
    };
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '公司', nearby: '实习经历 internship-item' }, profile)).toMatchObject({
      field: 'internshipCompany', value: '实习公司',
    });
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '公司', nearby: '工作经历 work-experience' }, profile)).toMatchObject({
      field: 'workCompany', value: '工作公司',
    });
  });

  it('缺少章节上下文时不猜测重复经历的通用时间字段', () => {
    const profile = { ...EMPTY_PROFILE, workHistory: [createExperienceEntry('work', { startDate: '2024-01' })] };
    expect(matchFieldContext({ ...EMPTY_CONTEXT, label: '开始时间' }, profile)).toBeNull();
  });

  it('识别飞书招聘 career_list 中显示为描述的工作内容字段', () => {
    const profile = {
      ...EMPTY_PROFILE,
      workHistory: [createExperienceEntry('work', { description: '负责核心业务系统开发与性能优化' })],
    };
    expect(matchFieldContext({
      ...EMPTY_CONTEXT,
      label: '描述',
      name: 'career_list[0].desc',
      nearby: 'career_list 工作经历',
      inputType: 'textarea',
    }, profile)).toMatchObject({
      field: 'workDescription',
      value: '负责核心业务系统开发与性能优化',
    });
  });
});
