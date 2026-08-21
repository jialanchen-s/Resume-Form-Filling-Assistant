import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE, mergeProfiles, normalizeProfile, parseResumeText } from './resume';

describe('parseResumeText', () => {
  it('解析中文简历中的常用资料', () => {
    const profile = parseResumeText(`
      姓名：张三
      邮箱：zhangsan@example.com
      电话：+86 138 0000 0000
      所在地：上海
      当前职位：前端工程师
      当前公司：示例科技
      学校：示例大学
      学历：本科
      专业：计算机科学
      毕业时间：2024-06
      GitHub: https://github.com/zhangsan
      技能：TypeScript, React, Node.js
    `);

    expect(profile).toMatchObject({
      fullName: '张三',
      email: 'zhangsan@example.com',
      phone: '+86 138 0000 0000',
      location: '上海',
      jobTitle: '前端工程师',
      school: '示例大学',
      degree: '本科',
      major: '计算机科学',
      graduationDate: '2024-06',
      github: 'https://github.com/zhangsan',
      skills: 'TypeScript, React, Node.js',
    });
  });

  it('解析英文简历并拆分英文姓名', () => {
    const profile = parseResumeText(`
      Alex Chen
      alex.chen@example.com | +1 (415) 555-0199
      Location: San Francisco, CA
      LinkedIn: https://linkedin.com/in/alexchen
      University of Example
      Bachelor of Science
      Major: Computer Science
      Skills
      TypeScript, React, Accessibility
    `);

    expect(profile.fullName).toBe('Alex Chen');
    expect(profile.firstName).toBe('Alex');
    expect(profile.lastName).toBe('Chen');
    expect(profile.email).toBe('alex.chen@example.com');
    expect(profile.linkedin).toBe('https://linkedin.com/in/alexchen');
    expect(profile.school).toBe('University of Example');
    expect(profile.major).toBe('Computer Science');
    expect(profile.skills).toBe('TypeScript, React, Accessibility');
  });
});

describe('profile utilities', () => {
  it('只让非空导入值覆盖现有资料', () => {
    const current = { ...EMPTY_PROFILE, email: 'old@example.com', phone: '12345678' };
    const imported = { ...EMPTY_PROFILE, email: 'new@example.com' };
    expect(mergeProfiles(current, imported)).toMatchObject({ email: 'new@example.com', phone: '12345678' });
  });

  it('忽略存储中的未知类型并清理空白', () => {
    expect(normalizeProfile({ fullName: '  张三  ', email: 123, unexpected: 'value' })).toMatchObject({
      fullName: '张三',
      email: '',
    });
  });
});


describe('profile migration', () => {
  it('把旧版教育和工作字段迁移为第一条经历', () => {
    const profile = normalizeProfile({
      school: '旧版大学',
      degree: '本科',
      major: '软件工程',
      graduationDate: '2023-06',
      company: '旧版公司',
      jobTitle: '开发工程师',
    });

    expect(profile.educationHistory[0]).toMatchObject({
      school: '旧版大学', degree: '本科', major: '软件工程', endDate: '2023-06',
    });
    expect(profile.workHistory[0]).toMatchObject({ company: '旧版公司', jobTitle: '开发工程师' });
  });

  it('清洗并保留多条教育、实习、工作和项目记录', () => {
    const profile = normalizeProfile({
      educationHistory: [{ school: ' 本科大学 ', level: '本科' }, { school: '硕士大学', level: '硕士' }],
      internshipHistory: [{ company: '实习公司', position: '实习生' }],
      workHistory: [{ company: '工作公司', jobTitle: '工程师' }],
      projectHistory: [{ name: '项目 A', techStack: 'React' }],
    });

    expect(profile.educationHistory.map((item) => item.school)).toEqual(['本科大学', '硕士大学']);
    expect(profile.internshipHistory[0]?.jobTitle).toBe('实习生');
    expect(profile.workHistory[0]?.company).toBe('工作公司');
    expect(profile.projectHistory[0]?.technologies).toBe('React');
  });
});


describe('expanded resume parsing', () => {
  it('解析身份、英语证书、多条教育以及实习工作项目信息', () => {
    const profile = parseResumeText(`
      姓名：李明
      年龄：26
      身份证号：310101199801011234
      户籍：上海市
      英语等级：CET-6 550
      教育经历
      本科院校：示例本科大学
      学历：本科
      专业：软件工程
      GPA：3.7/4.0
      成绩排名：5/120
      2016-09 - 2020-06
      硕士院校：示例研究生大学
      学历：硕士
      专业：计算机技术
      成绩排名：前10%
      2020-09 - 2023-06
      实习经历
      实习公司：示例科技有限公司
      职位：开发实习生
      部门：研发部
      2022-01 - 2022-06
      实习内容：参与前端功能开发
      工作经历
      公司：正式工作有限公司
      职位：软件工程师
      2023-07 - 至今
      工作内容：负责业务系统开发
      项目经历
      项目名称：智能招聘助手
      项目角色：核心开发
      技术栈：React, TypeScript
      项目描述：实现简历信息自动填写
    `);

    expect(profile).toMatchObject({
      fullName: '李明',
      age: '26',
      idNumber: '310101199801011234',
      householdRegistration: '上海市',
      englishCertificates: 'CET-6 550',
    });
    expect(profile.educationHistory).toHaveLength(2);
    expect(profile.educationHistory[0]).toMatchObject({
      level: '本科', school: '示例本科大学', major: '软件工程', gpa: '3.7/4.0', gradeRanking: '5/120',
    });
    expect(profile.educationHistory[1]).toMatchObject({
      level: '硕士', school: '示例研究生大学', major: '计算机技术', gradeRanking: '前10%',
    });
    expect(profile.internshipHistory[0]).toMatchObject({
      company: '示例科技有限公司', jobTitle: '开发实习生', department: '研发部',
    });
    expect(profile.workHistory[0]).toMatchObject({ company: '正式工作有限公司', jobTitle: '软件工程师', endDate: '至今' });
    expect(profile.projectHistory[0]).toMatchObject({
      name: '智能招聘助手', role: '核心开发', technologies: 'React, TypeScript',
    });
  });
});


describe('explicit history deletion', () => {
  it('保留显式空数组，不用兼容字段重新生成经历', () => {
    const profile = normalizeProfile({
      school: '旧学校', degree: '本科', company: '旧公司', jobTitle: '工程师',
      educationHistory: [], workHistory: [],
    });
    expect(profile.educationHistory).toEqual([]);
    expect(profile.workHistory).toEqual([]);
    expect(profile.school).toBe('');
    expect(profile.company).toBe('');
  });
});
